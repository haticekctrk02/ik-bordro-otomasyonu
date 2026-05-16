const db = require("../config/db");

// DEPARTMAN EKLE
exports.createDepartman = async (req, res) => {
  try {
    const departman_adi = req.body.departman_adi?.trim();

    if (!departman_adi) {
      return res.status(400).json({
        error: "Departman adı zorunludur."
      });
    }

    const sql = `
      INSERT INTO departmanlar (departman_adi)
      VALUES (?)
    `;

    const result = await db.runAsync(sql, [departman_adi]);

    return res.status(201).json({
      message: "Departman eklendi.",
      departmanId: result.lastID
    });
  } catch (error) {
    return res.status(500).json({
      error: "Departman eklenemedi.",
      detay: error.message
    });
  }
};

// TÜM DEPARTMANLAR
exports.getAllDepartmanlar = async (req, res) => {
  try {
    const sql = `
      SELECT *
      FROM departmanlar
      ORDER BY departman_adi ASC
    `;

    const rows = await db.allAsync(sql);

    return res.status(200).json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Departmanlar alınamadı.",
      detay: error.message
    });
  }
};

// TEK DEPARTMAN
exports.getDepartmanById = async (req, res) => {
  try {
    const { id } = req.params;

    const row = await db.getAsync(
      "SELECT * FROM departmanlar WHERE id = ? LIMIT 1",
      [id]
    );

    if (!row) {
      return res.status(404).json({
        error: "Departman bulunamadı."
      });
    }

    return res.status(200).json(row);
  } catch (error) {
    return res.status(500).json({
      error: "Departman alınamadı.",
      detay: error.message
    });
  }
};

// GÜNCELLE
exports.updateDepartman = async (req, res) => {
  try {
    const { id } = req.params;
    const departman_adi = req.body.departman_adi?.trim();

    if (!departman_adi) {
      return res.status(400).json({
        error: "Departman adı zorunludur."
      });
    }

    const sql = `
      UPDATE departmanlar
      SET departman_adi = ?
      WHERE id = ?
    `;

    const result = await db.runAsync(sql, [departman_adi, id]);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Güncellenecek departman bulunamadı."
      });
    }

    return res.status(200).json({
      message: "Departman güncellendi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Departman güncellenemedi.",
      detay: error.message
    });
  }
};

// SİL
exports.deleteDepartman = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await db.runAsync(
      "DELETE FROM departmanlar WHERE id = ?",
      [id]
    );

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Silinecek departman bulunamadı."
      });
    }

    return res.status(200).json({
      message: "Departman silindi."
    });
  } catch (error) {
    return res.status(500).json({
      error: "Departman silinemedi.",
      detay: error.message
    });
  }
};