const db = require("../config/db");

const round = (v) => Number(Number(v || 0).toFixed(2));

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toMonthBounds(yil, ay) {
  const first = new Date(Date.UTC(yil, ay - 1, 1));
  const last = new Date(Date.UTC(yil, ay, 0));
  return {
    first,
    last,
    firstStr: first.toISOString().slice(0, 10),
    lastStr: last.toISOString().slice(0, 10)
  };
}

function monthKey(y, m) {
  return y * 100 + m;
}

function parseYMD(value) {
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function getCurrentBracket(brackets, cumulative) {
  return (
    brackets.find((b) => {
      const alt = toNum(b.alt_sinir);
      const ust = b.ust_sinir === null ? null : toNum(b.ust_sinir);
      const inLower = cumulative >= alt;
      const inUpper = ust === null ? true : cumulative <= ust;
      return inLower && inUpper;
    }) || brackets[brackets.length - 1]
  );
}

function calculateProgressiveTax(currentMatrah, previousCumulative, brackets) {
  if (!brackets.length || currentMatrah <= 0) {
    return { tax: 0, effectiveRate: 0 };
  }

  let remaining = toNum(currentMatrah);
  let cursor = toNum(previousCumulative);
  let tax = 0;

  while (remaining > 0) {
    const bracket = getCurrentBracket(brackets, cursor);
    if (!bracket) break;

    const rate = toNum(bracket.vergi_orani) / 100;
    const upper = bracket.ust_sinir === null ? null : toNum(bracket.ust_sinir);

    let taxablePart = remaining;
    if (upper !== null) {
      const room = Math.max(0, upper - cursor);
      taxablePart = Math.min(remaining, room);

      if (taxablePart === 0) {
        cursor = upper + 0.01;
        continue;
      }
    }

    tax += taxablePart * rate;
    remaining -= taxablePart;
    cursor += taxablePart;
  }

  const effectiveRate = currentMatrah > 0 ? (tax / currentMatrah) * 100 : 0;
  return {
    tax: round(tax),
    effectiveRate: round(effectiveRate)
  };
}

async function getOpenCarryovers(personelId) {
  return db.allAsync(
    `SELECT *
     FROM bordro_devreden_kesintiler
     WHERE personel_id = ? AND durum = 'Acik' AND tutar > 0
     ORDER BY donem_yil ASC, donem_ay ASC, id ASC`,
    [personelId]
  );
}

async function closeCarryovers(rows, applyAmount) {
  let remaining = round(applyAmount);

  for (const row of rows) {
    if (remaining <= 0) break;

    const rowAmount = round(row.tutar);
    const used = Math.min(rowAmount, remaining);
    const left = round(rowAmount - used);

    if (left <= 0) {
      await db.runAsync(
        `UPDATE bordro_devreden_kesintiler
         SET tutar = 0, durum = 'Kapali'
         WHERE id = ?`,
        [row.id]
      );
    } else {
      await db.runAsync(
        `UPDATE bordro_devreden_kesintiler
         SET tutar = ?
         WHERE id = ?`,
        [left, row.id]
      );
    }

    remaining = round(remaining - used);
  }
}

async function getLatestBordro(personelId, yil, ay) {
  return db.getAsync(
    `SELECT *
     FROM bordrolar
     WHERE personel_id = ? AND yil = ? AND ay = ?
     ORDER BY versiyon_no DESC
     LIMIT 1`,
    [personelId, yil, ay]
  );
}

async function getPreviousCumulativeMatrah(personelId, yil, ay, iseGirisTarihi) {
  const entryDate = parseYMD(iseGirisTarihi);
  const entryMonth = entryDate ? entryDate.getUTCMonth() + 1 : 1;
  const minMonth = entryDate && entryDate.getUTCFullYear() === yil ? entryMonth : 1;

  if (ay <= minMonth) return 0;

  const row = await db.getAsync(
    `SELECT COALESCE(SUM(latest.vergi_matrahi), 0) AS toplam
     FROM bordrolar latest
     INNER JOIN (
       SELECT ay, MAX(versiyon_no) AS max_v
       FROM bordrolar
       WHERE personel_id = ? AND yil = ? AND ay < ? AND ay >= ?
       GROUP BY ay
     ) m
       ON latest.personel_id = ?
      AND latest.yil = ?
      AND latest.ay = m.ay
      AND latest.versiyon_no = m.max_v`,
    [personelId, yil, ay, minMonth, personelId, yil]
  );

  return round(row?.toplam || 0);
}

async function createPayroll({
  personelId,
  yil,
  ay,
  actor,
  reason = "Manuel hesaplama",
  correctionType = "MANUAL",
  forceIfLocked = false
}) {
  const personel = await db.getAsync(
    `SELECT * FROM personeller WHERE id = ? AND aktif_mi = 1 LIMIT 1`,
    [personelId]
  );

  if (!personel) {
    return { ok: false, status: 404, error: "Personel bulunamadi" };
  }

  const { firstStr, lastStr } = toMonthBounds(yil, ay);
  if (personel.ise_giris_tarihi > lastStr) {
    return {
      ok: false,
      status: 400,
      error: "Personel bu donem icin henuz ise baslamamis."
    };
  }

  const puantaj = await db.getAsync(
    `SELECT * FROM puantajlar WHERE personel_id = ? AND yil = ? AND ay = ? LIMIT 1`,
    [personelId, yil, ay]
  );

  if (!puantaj) {
    return { ok: false, status: 404, error: "Puantaj kaydi bulunamadi" };
  }

  const latest = await getLatestBordro(personelId, yil, ay);
  if (latest && latest.bordro_durumu === "Kilitli" && !forceIfLocked) {
    return {
      ok: false,
      status: 409,
      error: "Bordro kilitli. Duzeltme icin yonetici islemi gerekli."
    };
  }

  await db.runAsync("BEGIN IMMEDIATE TRANSACTION");

  try {
    const brut = round(personel.brut_maas);
    const saatlik = round(brut / 225);

    const fazlaMesaiTutari = round(saatlik * toNum(puantaj.fazla_mesai_saat) * 1.5);
    const haftaSonuMesaiTutari = round(
      saatlik * toNum(puantaj.hafta_sonu_mesai_saat) * 2
    );
    const primTutari = round(toNum(puantaj.prim_tutari));
    const toplamBrutKazanc = round(brut + fazlaMesaiTutari + haftaSonuMesaiTutari + primTutari);

    const sgkParam = await db.getAsync(
      `SELECT * FROM sgk_parametreleri WHERE aktif_mi = 1 LIMIT 1`
    );
    const sgkOran = sgkParam ? toNum(sgkParam.sgk_isci_orani) / 100 : 0.14;
    const sgkTavan = sgkParam ? toNum(sgkParam.sgk_tavan_matrah) : toplamBrutKazanc;
    const sgkMatrah = Math.min(toplamBrutKazanc, sgkTavan);
    const sgkKesintisi = round(sgkMatrah * sgkOran);

    const vergiMatrahi = round(toplamBrutKazanc - sgkKesintisi);
    const oncekiKumulatifMatrah = await getPreviousCumulativeMatrah(
      personelId,
      yil,
      ay,
      personel.ise_giris_tarihi
    );
    const yeniKumulatifMatrah = round(oncekiKumulatifMatrah + vergiMatrahi);

    const vergiDilimleri = await db.allAsync(
      `SELECT *
       FROM vergi_dilimleri
       WHERE gecerlilik_yili = ? AND aktif_mi = 1
       ORDER BY alt_sinir ASC`,
      [yil]
    );

    const taxResult = calculateProgressiveTax(
      vergiMatrahi,
      oncekiKumulatifMatrah,
      vergiDilimleri
    );

    const damgaParam = await db.getAsync(
      `SELECT * FROM damga_vergisi_parametreleri WHERE aktif_mi = 1 LIMIT 1`
    );
    const damgaOrani = damgaParam ? toNum(damgaParam.damga_vergisi_orani) / 100 : 0.00759;
    const damgaVergisi = round(toplamBrutKazanc * damgaOrani);

    const icra = await db.getAsync(
      `SELECT * FROM icra_takipleri
       WHERE personel_id = ? AND aktif_mi = 1 LIMIT 1`,
      [personelId]
    );

    let icraKesintisi = 0;
    let devredenIcraTutari = 0;

    if (icra) {
      const talepOrani = toNum(icra.aylik_kesinti_orani) / 100;
      const talepEdilen = round(vergiMatrahi * talepOrani);
      const kalanBorc = round(toNum(icra.kalan_borc));

      const sabitKesintiler = round(sgkKesintisi + taxResult.tax + damgaVergisi);
      const araNet = Math.max(0, round(toplamBrutKazanc - sabitKesintiler));
      const netYuzdeYirmibesLimit = round(araNet * 0.25);

      icraKesintisi = Math.min(talepEdilen, kalanBorc, netYuzdeYirmibesLimit);
      devredenIcraTutari = round(kalanBorc - icraKesintisi);

      await db.runAsync(
        `UPDATE icra_takipleri SET kalan_borc = ? WHERE id = ?`,
        [devredenIcraTutari, icra.id]
      );
    }

    const zorunluKesintiler = round(sgkKesintisi + taxResult.tax + damgaVergisi + icraKesintisi);

    const acikDevredenler = await getOpenCarryovers(personelId);
    const devredenToplam = round(
      acikDevredenler.reduce((sum, r) => sum + toNum(r.tutar), 0)
    );

    let uygulananDevredenKesinti = 0;
    let netMaas = 0;
    let toplamKesinti = 0;

    if (zorunluKesintiler >= toplamBrutKazanc) {
      netMaas = 0;
      toplamKesinti = toplamBrutKazanc;

      const yeniDevreden = round(zorunluKesintiler - toplamBrutKazanc);
      if (yeniDevreden > 0) {
        await db.runAsync(
          `INSERT INTO bordro_devreden_kesintiler (
            personel_id, donem_yil, donem_ay, tutar, sebep, durum
          ) VALUES (?, ?, ?, ?, ?, 'Acik')`,
          [
            personelId,
            yil,
            ay,
            yeniDevreden,
            "Net maas altina dusen zorunlu kesinti"
          ]
        );
      }
    } else {
      const kalanDagitilabilir = round(toplamBrutKazanc - zorunluKesintiler);
      uygulananDevredenKesinti = Math.min(devredenToplam, kalanDagitilabilir);

      if (uygulananDevredenKesinti > 0) {
        await closeCarryovers(acikDevredenler, uygulananDevredenKesinti);
      }

      toplamKesinti = round(zorunluKesintiler + uygulananDevredenKesinti);
      netMaas = Math.max(0, round(toplamBrutKazanc - toplamKesinti));
    }

    const versiyonRow = await db.getAsync(
      `SELECT COALESCE(MAX(versiyon_no), 0) AS maxv
       FROM bordrolar
       WHERE personel_id = ? AND yil = ? AND ay = ?`,
      [personelId, yil, ay]
    );
    const versiyonNo = toNum(versiyonRow?.maxv) + 1;

    const insert = await db.runAsync(
      `INSERT INTO bordrolar (
        personel_id, puantaj_id, yil, ay, versiyon_no,
        brut_maas, fazla_mesai_tutari, hafta_sonu_mesai_tutari,
        prim_tutari, toplam_brut_kazanc,
        sgk_kesintisi, vergi_matrahi,
        onceki_kumulatif_matrah, yeni_kumulatif_matrah,
        gelir_vergisi_orani, gelir_vergisi,
        damga_vergisi, icra_kesintisi, devreden_icra_tutari,
        toplam_kesinti, net_maas, bordro_durumu
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        personelId,
        puantaj.id,
        yil,
        ay,
        versiyonNo,
        brut,
        fazlaMesaiTutari,
        haftaSonuMesaiTutari,
        primTutari,
        toplamBrutKazanc,
        sgkKesintisi,
        vergiMatrahi,
        oncekiKumulatifMatrah,
        yeniKumulatifMatrah,
        taxResult.effectiveRate,
        taxResult.tax,
        damgaVergisi,
        icraKesintisi,
        devredenIcraTutari,
        toplamKesinti,
        netMaas,
        "Hesaplandi"
      ]
    );

    if (latest) {
      await db.runAsync(
        `UPDATE bordrolar
         SET bordro_durumu = CASE
           WHEN bordro_durumu = 'Kilitli' THEN bordro_durumu
           ELSE 'RevizeEdildi'
         END
         WHERE id = ?`,
        [latest.id]
      );
    }

    if (latest && correctionType !== "MANUAL") {
      await db.runAsync(
        `INSERT INTO bordro_duzeltme_loglari (
          personel_id, yil, ay,
          onceki_bordro_id, yeni_bordro_id,
          duzeltme_nedeni, duzeltme_tipi, duzelten_kullanici
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          personelId,
          yil,
          ay,
          latest.id,
          insert.lastID,
          reason,
          correctionType,
          actor?.kullanici_adi || "system"
        ]
      );
    }

    const created = await db.getAsync(`SELECT * FROM bordrolar WHERE id = ?`, [
      insert.lastID
    ]);

    await db.runAsync("COMMIT");

    return {
      ok: true,
      bordro: created,
      calc: {
        devredenToplam,
        uygulananDevredenKesinti,
        sgkMatrah,
        sgkTavan
      }
    };
  } catch (error) {
    await db.runAsync("ROLLBACK").catch(() => {});
    throw error;
  }
}

module.exports = {
  createPayroll,
  round,
  monthKey,
  toMonthBounds
};



