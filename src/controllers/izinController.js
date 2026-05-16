const db = require("../config/db");

const round = (v) => Number(Number(v || 0).toFixed(2));

function parseDate(value) {
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function daysBetweenInclusive(start, end) {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.floor((end.getTime() - start.getTime()) / msPerDay) + 1;
}

function getTenureEntitlementYears(tenureYear) {
  if (tenureYear < 5) return 14;
  if (tenureYear < 15) return 20;
  return 26;
}

function monthRangeFromDate(d) {
  return { yil: d.getUTCFullYear(), ay: d.getUTCMonth() + 1 };
}

async function upsertLeaveBalance(personel, yil) {
  const entry = parseDate(personel.ise_giris_tarihi);
  if (!entry) return null;

  const yearStart = new Date(Date.UTC(yil, 0, 1));
  const yearEnd = new Date(Date.UTC(yil, 11, 31));

  if (entry > yearEnd) {
    await db.runAsync(
      `INSERT OR IGNORE INTO izin_bakiyeleri (
        personel_id, yil, hak_edilen_gun, kullanilan_gun, devreden_gun
      ) VALUES (?, ?, 0, 0, 0)`,
      [personel.id, yil]
    );
    return db.getAsync(
      `SELECT * FROM izin_bakiyeleri WHERE personel_id = ? AND yil = ?`,
      [personel.id, yil]
    );
  }

  const tenureStartYear = entry.getUTCFullYear();
  const tenureYear = Math.max(0, yil - tenureStartYear);
  const annualRight = getTenureEntitlementYears(tenureYear);

  let earned = annualRight;
  if (entry > yearStart && entry <= yearEnd) {
    const totalDays = 365;
    const activeDays = daysBetweenInclusive(entry, yearEnd);
    earned = round((annualRight * activeDays) / totalDays);
  }

  const prev = await db.getAsync(
    `SELECT * FROM izin_bakiyeleri WHERE personel_id = ? AND yil = ?`,
    [personel.id, yil - 1]
  );
  const carry = prev ? Math.max(0, round(prev.hak_edilen_gun + prev.devreden_gun - prev.kullanilan_gun)) : 0;

  await db.runAsync(
    `INSERT INTO izin_bakiyeleri (
      personel_id, yil, hak_edilen_gun, kullanilan_gun, devreden_gun
    ) VALUES (?, ?, ?, 0, ?)
    ON CONFLICT(personel_id, yil)
    DO UPDATE SET hak_edilen_gun = excluded.hak_edilen_gun, devreden_gun = excluded.devreden_gun`,
    [personel.id, yil, earned, carry]
  );

  return db.getAsync(
    `SELECT * FROM izin_bakiyeleri WHERE personel_id = ? AND yil = ?`,
    [personel.id, yil]
  );
}

async function syncApprovedLeaveToPuantaj(izinTalep) {
  const start = parseDate(izinTalep.baslangic_tarihi);
  const end = parseDate(izinTalep.bitis_tarihi);
  if (!start || !end || end < start) return;

  const counts = new Map();
  const cursor = new Date(start.getTime());

  while (cursor <= end) {
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth() + 1;
    const key = `${y}-${m}`;
    counts.set(key, (counts.get(key) || 0) + 1);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  for (const [key, dayCount] of counts.entries()) {
    const [y, m] = key.split("-").map(Number);
    const existing = await db.getAsync(
      `SELECT * FROM puantajlar WHERE personel_id = ? AND yil = ? AND ay = ? LIMIT 1`,
      [izinTalep.personel_id, y, m]
    );

    if (!existing) {
      await db.runAsync(
        `INSERT INTO puantajlar (
          personel_id, yil, ay, toplam_calisma_gunu,
          izinli_gun, devamsizlik_gunu,
          fazla_mesai_saat, hafta_sonu_mesai_saat, prim_tutari, aciklama
        ) VALUES (?, ?, ?, 0, ?, 0, 0, 0, 0, ?)`,
        [izinTalep.personel_id, y, m, dayCount, "Onayli izin senkronu"]
      );
    } else {
      await db.runAsync(
        `UPDATE puantajlar
         SET izinli_gun = ?,
             aciklama = COALESCE(aciklama, '') || ' | Onayli izin senkronu'
         WHERE id = ?`,
        [Number(existing.izinli_gun || 0) + dayCount, existing.id]
      );
    }
  }
}

async function getNextApprovalStep(izinTalepId) {
  const approvedCountRow = await db.getAsync(
    `SELECT COUNT(*) AS c
     FROM izin_onay_kayitlari
     WHERE izin_talep_id = ? AND durum = 'Onaylandi'`,
    [izinTalepId]
  );
  const approvedCount = Number(approvedCountRow?.c || 0);

  const step = await db.getAsync(
    `SELECT * FROM izin_onay_adimlari
     WHERE aktif_mi = 1 AND sira_no = ?
     LIMIT 1`,
    [approvedCount + 1]
  );

  const totalStepsRow = await db.getAsync(
    `SELECT COUNT(*) AS c FROM izin_onay_adimlari WHERE aktif_mi = 1`
  );

  return {
    step,
    approvedCount,
    totalSteps: Number(totalStepsRow?.c || 0)
  };
}

exports.createIzin = async (req, res) => {
  try {
    const {
      personel_id,
      izin_turu_id,
      baslangic_tarihi,
      bitis_tarihi,
      gun_sayisi,
      aciklama
    } = req.body;

    if (
      !personel_id ||
      !izin_turu_id ||
      !baslangic_tarihi ||
      !bitis_tarihi ||
      !gun_sayisi
    ) {
      return res.status(400).json({
        error: "Zorunlu alanlar eksik."
      });
    }

    if (req.user?.rol === "Personel" && String(req.user.personel_id) !== String(personel_id)) {
      return res.status(403).json({
        error: "Sadece kendi izin talebinizi oluşturabilirsiniz."
      });
    }

    const personel = await db.getAsync(
      `SELECT * FROM personeller WHERE id = ? AND aktif_mi = 1 LIMIT 1`,
      [personel_id]
    );

    if (!personel) {
      return res.status(404).json({ error: "Personel bulunamadi." });
    }

    const start = parseDate(baslangic_tarihi);
    const end = parseDate(bitis_tarihi);
    if (!start || !end || end < start) {
      return res.status(400).json({ error: "Tarih araligi gecersiz." });
    }

    const { yil: targetYear } = monthRangeFromDate(start);
    const izinTuru = await db.getAsync(
      `SELECT * FROM izin_turleri WHERE id = ? LIMIT 1`,
      [izin_turu_id]
    );

    if (!izinTuru) {
      return res.status(404).json({ error: "Izin turu bulunamadi." });
    }

    if (izinTuru.izin_turu_adi === "Yıllık İzin") {
      const bakiye = await upsertLeaveBalance(personel, targetYear);
      const usable = round(
        Number(bakiye?.hak_edilen_gun || 0) +
          Number(bakiye?.devreden_gun || 0) -
          Number(bakiye?.kullanilan_gun || 0)
      );

      if (usable < Number(gun_sayisi)) {
        return res.status(400).json({
          error: `Yillik izin bakiyesi yetersiz. Kalan: ${usable} gun`
        });
      }
    }

    const sql = `
      INSERT INTO izin_talepleri (
        personel_id,
        izin_turu_id,
        baslangic_tarihi,
        bitis_tarihi,
        gun_sayisi,
        aciklama,
        durum
      )
      VALUES (?, ?, ?, ?, ?, ?, 'Bekliyor')
    `;

    const result = await db.runAsync(sql, [
      personel_id,
      izin_turu_id,
      baslangic_tarihi,
      bitis_tarihi,
      gun_sayisi,
      aciklama || null
    ]);

    return res.status(201).json({
      message: "Izin talebi olusturuldu.",
      izinId: result.lastID
    });
  } catch (error) {
    return res.status(500).json({
      error: "Izin olusturulurken hata olustu.",
      detay: error.message
    });
  }
};

exports.getAllIzinler = async (req, res) => {
  try {
    const sql = `
      SELECT 
        i.*,
        p.ad || ' ' || p.soyad AS personel_adi,
        t.izin_turu_adi
      FROM izin_talepleri i
      LEFT JOIN personeller p ON i.personel_id = p.id
      LEFT JOIN izin_turleri t ON i.izin_turu_id = t.id
      ORDER BY i.id DESC
    `;

    const rows = await db.allAsync(sql);

    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Izinler listelenirken hata olustu.",
      detay: error.message
    });
  }
};

exports.getBekleyenIzinler = async (req, res) => {
  try {
    const sql = `
      SELECT 
        i.*,
        p.ad || ' ' || p.soyad AS personel_adi,
        t.izin_turu_adi
      FROM izin_talepleri i
      LEFT JOIN personeller p ON i.personel_id = p.id
      LEFT JOIN izin_turleri t ON i.izin_turu_id = t.id
      WHERE i.durum = 'Bekliyor'
      ORDER BY i.id DESC
    `;

    const rows = await db.allAsync(sql);

    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Bekleyen izinler alinamadi.",
      detay: error.message
    });
  }
};

exports.approveIzin = async (req, res) => {
  try {
    const { id } = req.params;

    const izin = await db.getAsync(
      `SELECT * FROM izin_talepleri WHERE id = ? LIMIT 1`,
      [id]
    );

    if (!izin) {
      return res.status(404).json({ error: "Onaylanacak izin bulunamadi." });
    }

    if (izin.durum !== "Bekliyor") {
      return res.status(409).json({ error: "Bu izin bekleyen durumda degil." });
    }

    const next = await getNextApprovalStep(id);

    if (!next.step) {
      return res.status(409).json({ error: "Onay akisi tamamlanmis." });
    }

    if (req.user.rol !== next.step.rol_adi && req.user.rol !== "Yönetici") {
      return res.status(403).json({
        error: `Siradaki onay rolu ${next.step.rol_adi} olmalidir.`
      });
    }

    await db.runAsync(
      `INSERT INTO izin_onay_kayitlari (
        izin_talep_id, adim_id, onaylayan_kullanici, durum, aciklama
      ) VALUES (?, ?, ?, 'Onaylandi', ?)`,
      [
        id,
        next.step.id,
        req.user.kullanici_adi,
        `${req.user.rol} onayi`
      ]
    );

    const isFinalStep = next.approvedCount + 1 >= next.totalSteps;

    if (!isFinalStep) {
      const followingStep = await db.getAsync(
        `SELECT rol_adi FROM izin_onay_adimlari WHERE aktif_mi = 1 AND sira_no = ? LIMIT 1`,
        [next.approvedCount + 2]
      );

      return res.status(200).json({
        message: `Onay adimi tamamlandi. Siradaki rol: ${followingStep?.rol_adi || "Belirsiz"}`
      });
    }

    await db.runAsync(
      `UPDATE izin_talepleri
       SET durum = 'Onaylandi', onay_tarihi = datetime('now')
       WHERE id = ?`,
      [id]
    );

    const izinTuru = await db.getAsync(
      `SELECT * FROM izin_turleri WHERE id = ? LIMIT 1`,
      [izin.izin_turu_id]
    );

    if (izinTuru && izinTuru.izin_turu_adi === "Yıllık İzin") {
      const personel = await db.getAsync(
        `SELECT * FROM personeller WHERE id = ? LIMIT 1`,
        [izin.personel_id]
      );
      const year = Number(izin.baslangic_tarihi.slice(0, 4));
      await upsertLeaveBalance(personel, year);

      await db.runAsync(
        `UPDATE izin_bakiyeleri
         SET kullanilan_gun = kullanilan_gun + ?
         WHERE personel_id = ? AND yil = ?`,
        [Number(izin.gun_sayisi), izin.personel_id, year]
      );
    }

    await syncApprovedLeaveToPuantaj(izin);

    return res.status(200).json({
      message: "Izin hiyerarsik akis sonunda onaylandi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Izin onaylanamadi.",
      detay: error.message
    });
  }
};

exports.rejectIzin = async (req, res) => {
  try {
    const { id } = req.params;
    const red_nedeni = req.body.red_nedeni ?? req.body.sebep;

    const izin = await db.getAsync(
      `SELECT * FROM izin_talepleri WHERE id = ? LIMIT 1`,
      [id]
    );

    if (!izin) {
      return res.status(404).json({ error: "Reddedilecek izin bulunamadi." });
    }

    if (izin.durum !== "Bekliyor") {
      return res.status(409).json({ error: "Bu izin bekleyen durumda degil." });
    }

    const next = await getNextApprovalStep(id);
    if (!next.step || (req.user.rol !== next.step.rol_adi && req.user.rol !== "Yönetici")) {
      return res.status(403).json({
        error: "Bu adimda reddetme yetkiniz bulunmuyor."
      });
    }

    await db.runAsync(
      `INSERT INTO izin_onay_kayitlari (
        izin_talep_id, adim_id, onaylayan_kullanici, durum, aciklama
      ) VALUES (?, ?, ?, 'Reddedildi', ?)`,
      [id, next.step.id, req.user.kullanici_adi, red_nedeni || "Sebep belirtilmedi."]
    );

    const sql = `
      UPDATE izin_talepleri
      SET 
        durum = 'Reddedildi',
        red_nedeni = ?
      WHERE id = ?
    `;

    const result = await db.runAsync(sql, [
      red_nedeni || "Sebep belirtilmedi.",
      id
    ]);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Reddedilecek izin bulunamadi."
      });
    }

    return res.status(200).json({
      message: "Izin reddedildi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Izin reddedilemedi.",
      detay: error.message
    });
  }
};

exports.getIzinOnayGecmisi = async (req, res) => {
  try {
    const { id } = req.params;
    const rows = await db.allAsync(
      `SELECT
         k.id,
         a.sira_no,
         a.rol_adi,
         k.onaylayan_kullanici,
         k.durum,
         k.aciklama,
         k.tarih
       FROM izin_onay_kayitlari k
       LEFT JOIN izin_onay_adimlari a ON a.id = k.adim_id
       WHERE k.izin_talep_id = ?
       ORDER BY a.sira_no ASC, k.id ASC`,
      [id]
    );

    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Onay gecmisi alinamadi.",
      detay: error.message
    });
  }
};

exports.getIzinBakiye = async (req, res) => {
  try {
    const personelId = Number(req.params.personel_id);
    const yil = Number(req.params.yil);

    if (req.user?.rol === "Personel" && Number(req.user.personel_id) !== personelId) {
      return res.status(403).json({
        error: "Sadece kendi izin bakiyenizi görüntüleyebilirsiniz."
      });
    }

    const personel = await db.getAsync(
      `SELECT * FROM personeller WHERE id = ? LIMIT 1`,
      [personelId]
    );

    if (!personel) {
      return res.status(404).json({ error: "Personel bulunamadi." });
    }

    const bakiye = await upsertLeaveBalance(personel, yil);
    const kalan = round(
      Number(bakiye.hak_edilen_gun || 0) +
        Number(bakiye.devreden_gun || 0) -
        Number(bakiye.kullanilan_gun || 0)
    );

    return res.status(200).json({
      ...bakiye,
      kalan_gun: kalan
    });
  } catch (error) {
    return res.status(500).json({
      error: "Izin bakiyesi alinamadi.",
      detay: error.message
    });
  }
};


