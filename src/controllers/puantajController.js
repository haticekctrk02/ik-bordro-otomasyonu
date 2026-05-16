const db = require("../config/db");
const { createPayroll } = require("../services/bordroService");

exports.createPuantaj = async (req, res) => {
  try {
    const {
      personel_id,
      yil,
      ay,
      toplam_calisma_gunu,
      izinli_gun,
      devamsizlik_gunu,
      fazla_mesai_saat,
      hafta_sonu_mesai_saat,
      prim_tutari,
      aciklama
    } = req.body;

    if (!personel_id || !yil || !ay) {
      return res.status(400).json({
        error: "personel_id, yil ve ay zorunludur."
      });
    }

    const sql = `
      INSERT INTO puantajlar (
        personel_id,
        yil,
        ay,
        toplam_calisma_gunu,
        izinli_gun,
        devamsizlik_gunu,
        fazla_mesai_saat,
        hafta_sonu_mesai_saat,
        prim_tutari,
        aciklama
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const result = await db.runAsync(sql, [
      personel_id,
      yil,
      ay,
      toplam_calisma_gunu || 0,
      izinli_gun || 0,
      devamsizlik_gunu || 0,
      fazla_mesai_saat || 0,
      hafta_sonu_mesai_saat || 0,
      prim_tutari || 0,
      aciklama || null
    ]);

    return res.status(201).json({
      message: "Puantaj eklendi.",
      puantajId: result.lastID
    });
  } catch (error) {
    return res.status(500).json({
      error: "Puantaj eklenemedi.",
      detay: error.message
    });
  }
};

exports.getAllPuantaj = async (req, res) => {
  try {
    const sql = `
      SELECT 
        p.*,
        per.ad || ' ' || per.soyad AS personel_adi
      FROM puantajlar p
      LEFT JOIN personeller per ON p.personel_id = per.id
      ORDER BY p.id DESC
    `;

    const rows = await db.allAsync(sql);

    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Puantajlar alinamadi.",
      detay: error.message
    });
  }
};

exports.getPuantajById = async (req, res) => {
  try {
    const { id } = req.params;

    const row = await db.getAsync(
      "SELECT * FROM puantajlar WHERE id = ? LIMIT 1",
      [id]
    );

    if (!row) {
      return res.status(404).json({
        error: "Puantaj bulunamadi."
      });
    }

    return res.status(200).json(row);
  } catch (error) {
    return res.status(500).json({
      error: "Puantaj alinamadi.",
      detay: error.message
    });
  }
};

exports.updatePuantaj = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      toplam_calisma_gunu,
      izinli_gun,
      devamsizlik_gunu,
      fazla_mesai_saat,
      hafta_sonu_mesai_saat,
      prim_tutari
    } = req.body;

    const sql = `
      UPDATE puantajlar
      SET
        toplam_calisma_gunu = ?,
        izinli_gun = ?,
        devamsizlik_gunu = ?,
        fazla_mesai_saat = ?,
        hafta_sonu_mesai_saat = ?,
        prim_tutari = ?
      WHERE id = ?
    `;

    const result = await db.runAsync(sql, [
      toplam_calisma_gunu || 0,
      izinli_gun || 0,
      devamsizlik_gunu || 0,
      fazla_mesai_saat || 0,
      hafta_sonu_mesai_saat || 0,
      prim_tutari || 0,
      id
    ]);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Guncellenecek puantaj bulunamadi."
      });
    }

    const updated = await db.getAsync(
      `SELECT * FROM puantajlar WHERE id = ? LIMIT 1`,
      [id]
    );

    const existingBordro = await db.getAsync(
      `SELECT id FROM bordrolar WHERE personel_id = ? AND yil = ? AND ay = ? LIMIT 1`,
      [updated.personel_id, updated.yil, updated.ay]
    );

    if (!existingBordro) {
      return res.status(200).json({
        message: "Puantaj guncellendi. Bordro henuz olusturulmadigi icin yeniden hesaplama yapilmadi."
      });
    }

    const payroll = await createPayroll({
      personelId: Number(updated.personel_id),
      yil: Number(updated.yil),
      ay: Number(updated.ay),
      actor: req.user,
      reason: "Puantaj guncellemesi sonrasi otomatik yeniden hesaplama",
      correctionType: "PUANTAJ_UPDATE",
      forceIfLocked: req.user?.rol === "Yönetici"
    });

    if (!payroll.ok) {
      return res.status(payroll.status).json({
        error: payroll.error
      });
    }

    return res.status(200).json({
      message: "Puantaj guncellendi ve bordro yeniden hesaplandi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Puantaj guncellenemedi.",
      detay: error.message
    });
  }
};

exports.deletePuantaj = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.runAsync(
      "DELETE FROM puantajlar WHERE id = ?",
      [id]
    );

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Silinecek puantaj bulunamadi."
      });
    }

    return res.status(200).json({
      message: "Puantaj silindi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Puantaj silinemedi.",
      detay: error.message
    });
  }
};




