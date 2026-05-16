const db = require("../config/db");

// POZİSYON EKLE
exports.createPozisyon = async (req, res) => {
  try {
    const pozisyon_adi = req.body.pozisyon_adi?.trim();

    if (!pozisyon_adi) {
      return res.status(400).json({
        error: "Pozisyon adı zorunludur."
      });
    }

    const sql = `
      INSERT INTO pozisyonlar (pozisyon_adi)
      VALUES (?)
    `;

    const result = await db.runAsync(sql, [pozisyon_adi]);

    return res.status(201).json({
      message: "Pozisyon eklendi.",
      pozisyonId: result.lastID
    });
  } catch (error) {
    return res.status(500).json({
      error: "Pozisyon eklenemedi.",
      detay: error.message
    });
  }
};

// TÜM POZİSYONLAR
exports.getAllPozisyonlar = async (req, res) => {
  try {
    const sql = `
      SELECT *
      FROM pozisyonlar
      ORDER BY pozisyon_adi ASC
    `;

    const rows = await db.allAsync(sql);

    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Pozisyonlar alınamadı.",
      detay: error.message
    });
  }
};

// TEK POZİSYON
exports.getPozisyonById = async (req, res) => {
  try {
    const { id } = req.params;

    const row = await db.getAsync(
      "SELECT * FROM pozisyonlar WHERE id = ? LIMIT 1",
      [id]
    );

    if (!row) {
      return res.status(404).json({
        error: "Pozisyon bulunamadı."
      });
    }

    return res.status(200).json(row);
  } catch (error) {
    return res.status(500).json({
      error: "Pozisyon alınamadı.",
      detay: error.message
    });
  }
};

// GÜNCELLE
exports.updatePozisyon = async (req, res) => {
  try {
    const { id } = req.params;
    const pozisyon_adi = req.body.pozisyon_adi?.trim();

    if (!pozisyon_adi) {
      return res.status(400).json({
        error: "Pozisyon adı zorunludur."
      });
    }

    const sql = `
      UPDATE pozisyonlar
      SET pozisyon_adi = ?
      WHERE id = ?
    `;

    const result = await db.runAsync(sql, [pozisyon_adi, id]);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Güncellenecek pozisyon bulunamadı."
      });
    }

    return res.status(200).json({
      message: "Pozisyon güncellendi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Pozisyon güncellenemedi.",
      detay: error.message
    });
  }
};

// SİL
exports.deletePozisyon = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.runAsync(
      "DELETE FROM pozisyonlar WHERE id = ?",
      [id]
    );

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Silinecek pozisyon bulunamadı."
      });
    }

    return res.status(200).json({
      message: "Pozisyon silindi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Pozisyon silinemedi.",
      detay: error.message
    });
  }
};