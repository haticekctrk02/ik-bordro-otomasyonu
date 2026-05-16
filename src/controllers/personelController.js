const db = require("../config/db");

exports.createPersonel = async (req, res) => {
  try {
    const {
      sicil_no,
      tc_kimlik_no,
      ad,
      soyad,
      telefon,
      eposta,
      adres,
      departman_id,
      pozisyon_id,
      ise_giris_tarihi,
      brut_maas
    } = req.body;

    if (
      !sicil_no ||
      !tc_kimlik_no ||
      !ad ||
      !soyad ||
      !departman_id ||
      !pozisyon_id ||
      !ise_giris_tarihi ||
      brut_maas === undefined
    ) {
      return res.status(400).json({
        error: "Zorunlu alanlar eksik."
      });
    }

    const sql = `
      INSERT INTO personeller (
        sicil_no,
        tc_kimlik_no,
        ad,
        soyad,
        telefon,
        eposta,
        adres,
        departman_id,
        pozisyon_id,
        ise_giris_tarihi,
        brut_maas,
        aktif_mi
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `;

    const result = await db.runAsync(sql, [
      sicil_no,
      tc_kimlik_no,
      ad,
      soyad,
      telefon || null,
      eposta || null,
      adres || null,
      departman_id,
      pozisyon_id,
      ise_giris_tarihi,
      brut_maas
    ]);

    await db.runAsync(
      `INSERT INTO personel_gorev_gecmisi (
        personel_id, departman_id, pozisyon_id, baslangic_tarihi
      ) VALUES (?, ?, ?, ?)`,
      [result.lastID, departman_id, pozisyon_id, ise_giris_tarihi]
    );

    return res.status(201).json({
      message: "Personel basariyla eklendi.",
      personelId: result.lastID
    });
  } catch (error) {
    return res.status(500).json({
      error: "Personel eklenirken hata olustu.",
      detay: error.message
    });
  }
};

exports.getAllPersonel = async (req, res) => {
  try {
    const sql = `
      SELECT
        p.id,
        p.sicil_no,
        p.tc_kimlik_no,
        p.ad,
        p.soyad,
        p.telefon,
        p.eposta,
        p.adres,
        p.ise_giris_tarihi,
        p.brut_maas,
        p.aktif_mi,
        d.departman_adi,
        poz.pozisyon_adi
      FROM personeller p
      LEFT JOIN departmanlar d ON p.departman_id = d.id
      LEFT JOIN pozisyonlar poz ON p.pozisyon_id = poz.id
      ORDER BY p.id DESC
    `;

    const rows = await db.allAsync(sql);

    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Personeller listelenirken hata olustu.",
      detay: error.message
    });
  }
};

exports.getPersonelById = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user?.rol === "Personel" && String(req.user.personel_id) !== String(id)) {
      return res.status(403).json({
        error: "Sadece kendi personel kaydınızı görüntüleyebilirsiniz."
      });
    }

    const sql = `
      SELECT
        p.*,
        d.departman_adi,
        poz.pozisyon_adi
      FROM personeller p
      LEFT JOIN departmanlar d ON p.departman_id = d.id
      LEFT JOIN pozisyonlar poz ON p.pozisyon_id = poz.id
      WHERE p.id = ?
      LIMIT 1
    `;

    const row = await db.getAsync(sql, [id]);

    if (!row) {
      return res.status(404).json({
        error: "Personel bulunamadi."
      });
    }

    return res.status(200).json(row);
  } catch (error) {
    return res.status(500).json({
      error: "Personel getirilirken hata olustu.",
      detay: error.message
    });
  }
};

exports.updatePersonel = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      ad,
      soyad,
      telefon,
      eposta,
      adres,
      departman_id,
      pozisyon_id,
      brut_maas
    } = req.body;

    const old = await db.getAsync(
      `SELECT * FROM personeller WHERE id = ? LIMIT 1`,
      [id]
    );

    if (!old) {
      return res.status(404).json({
        error: "Guncellenecek personel bulunamadi."
      });
    }

    const sql = `
      UPDATE personeller
      SET
        ad = ?,
        soyad = ?,
        telefon = ?,
        eposta = ?,
        adres = ?,
        departman_id = ?,
        pozisyon_id = ?,
        brut_maas = ?
      WHERE id = ?
    `;

    const result = await db.runAsync(sql, [
      ad,
      soyad,
      telefon || null,
      eposta || null,
      adres || null,
      departman_id,
      pozisyon_id,
      brut_maas,
      id
    ]);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Guncellenecek personel bulunamadi."
      });
    }

    if (
      Number(old.departman_id) !== Number(departman_id) ||
      Number(old.pozisyon_id) !== Number(pozisyon_id)
    ) {
      await db.runAsync(
        `UPDATE personel_gorev_gecmisi
         SET bitis_tarihi = date('now')
         WHERE personel_id = ? AND bitis_tarihi IS NULL`,
        [id]
      );

      await db.runAsync(
        `INSERT INTO personel_gorev_gecmisi (
          personel_id, departman_id, pozisyon_id, baslangic_tarihi
        ) VALUES (?, ?, ?, date('now'))`,
        [id, departman_id, pozisyon_id]
      );
    }

    return res.status(200).json({
      message: "Personel basariyla guncellendi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Personel guncellenirken hata olustu.",
      detay: error.message
    });
  }
};

exports.getPersonelGorevGecmisi = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user?.rol === "Personel" && String(req.user.personel_id) !== String(id)) {
      return res.status(403).json({
        error: "Sadece kendi görev geçmişinizi görüntüleyebilirsiniz."
      });
    }

    const rows = await db.allAsync(
      `SELECT
         g.id,
         g.baslangic_tarihi,
         g.bitis_tarihi,
         g.kayit_tarihi,
         d.departman_adi,
         p.pozisyon_adi
       FROM personel_gorev_gecmisi g
       LEFT JOIN departmanlar d ON d.id = g.departman_id
       LEFT JOIN pozisyonlar p ON p.id = g.pozisyon_id
       WHERE g.personel_id = ?
       ORDER BY g.baslangic_tarihi DESC, g.id DESC`,
      [id]
    );

    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Gorev gecmisi alinamadi.",
      detay: error.message
    });
  }
};
exports.deletePersonel = async (req, res) => {
  try {
    const { id } = req.params;

    const sql = `
      UPDATE personeller
      SET aktif_mi = 0
      WHERE id = ?
    `;

    const result = await db.runAsync(sql, [id]);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Pasif yapilacak personel bulunamadi."
      });
    }

    return res.status(200).json({
      message: "Personel basariyla pasif yapildi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Personel pasif yapilirken hata olustu.",
      detay: error.message
    });
  }
};

