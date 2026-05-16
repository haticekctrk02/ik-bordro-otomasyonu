const db = require("../config/db");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const { createPayroll, round } = require("../services/bordroService");

function getPdfFontPath() {
  const candidates = [
    path.join(__dirname, "..", "..", "public", "fonts", "Roboto.ttf"),
    process.env.WINDIR ? path.join(process.env.WINDIR, "Fonts", "arial.ttf") : null,
    process.env.WINDIR ? path.join(process.env.WINDIR, "Fonts", "tahoma.ttf") : null,
    process.env.WINDIR ? path.join(process.env.WINDIR, "Fonts", "segoeui.ttf") : null,
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
    "/Library/Fonts/Arial Unicode.ttf",
    "/Library/Fonts/Arial.ttf"
  ].filter(Boolean);

  for (const fontPath of candidates) {
    if (fs.existsSync(fontPath)) {
      return fontPath;
    }
  }

  return null;
}

function applyPdfFont(doc) {
  const fontPath = getPdfFontPath();
  if (fontPath) {
    doc.font(fontPath);
  }
}

// =========================================================
// BORDRO HESAPLA
// =========================================================
exports.createBordro = async (req, res) => {
  try {
    const { personel_id, yil, ay } = req.body;
    const result = await createPayroll({
      personelId: Number(personel_id),
      yil: Number(yil),
      ay: Number(ay),
      actor: req.user,
      reason: "Manuel bordro hesaplama",
      correctionType: "MANUAL",
      forceIfLocked: false
    });

    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    return res.json({
      message: "Bordro oluşturuldu",
      net_maas: result.bordro.net_maas,
      bordro_id: result.bordro.id,
      versiyon: result.bordro.versiyon_no
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// =========================================================
// LİSTE
// =========================================================
exports.getAllBordrolar = async (req, res) => {
  try {
    const rows = await db.allAsync(
      `SELECT b.*, p.ad||' '||p.soyad as personel_adi
       FROM bordrolar b
       LEFT JOIN personeller p ON b.personel_id=p.id
       ORDER BY b.id DESC`
    );

    return res.json(rows);
  } catch (error) {
    return res.status(500).json({
      error: "Bordrolar listelenemedi.",
      detay: error.message
    });
  }
};

// =========================================================
// TEK
// =========================================================
exports.getBordroById = async (req, res) => {
  try {
    const row = await db.getAsync(
      `SELECT * FROM bordrolar WHERE id=?`,
      [req.params.id]
    );

    if (!row) return res.status(404).json({ error: "Bulunamadi" });

    return res.json(row);
  } catch (error) {
    return res.status(500).json({
      error: "Bordro alinmadi.",
      detay: error.message
    });
  }
};

exports.lockBordro = async (req, res) => {
  try {
    const row = await db.getAsync(`SELECT * FROM bordrolar WHERE id = ?`, [
      req.params.id
    ]);
    if (!row) {
      return res.status(404).json({ error: "Bulunamadı" });
    }

    await db.runAsync(
      `UPDATE bordrolar SET bordro_durumu = 'Kilitli' WHERE id = ?`,
      [req.params.id]
    );

    return res.json({ message: "Bordro kilitlendi." });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

exports.correctBordro = async (req, res) => {
  try {
    const { id } = req.params;
    const { duzeltme_nedeni } = req.body;

    const oldBordro = await db.getAsync(`SELECT * FROM bordrolar WHERE id = ?`, [id]);
    if (!oldBordro) {
      return res.status(404).json({ error: "Bulunamadı" });
    }

    const result = await createPayroll({
      personelId: oldBordro.personel_id,
      yil: oldBordro.yil,
      ay: oldBordro.ay,
      actor: req.user,
      reason: duzeltme_nedeni || "Yönetici düzeltmesi",
      correctionType: "MANAGER_CORRECTION",
      forceIfLocked: true
    });

    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    return res.json({
      message: "Bordro düzeltildi ve yeni versiyon oluşturuldu.",
      onceki_bordro_id: oldBordro.id,
      yeni_bordro_id: result.bordro.id,
      yeni_versiyon: result.bordro.versiyon_no
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

exports.getAylikBordroOzetPDF = async (req, res) => {
  try {
    const yil = Number(req.query.yil);
    const ay = Number(req.query.ay);

    if (!yil || !ay) {
      return res.status(400).json({ error: "yil ve ay zorunludur" });
    }

    const rows = await db.allAsync(
      `SELECT b.*, p.ad || ' ' || p.soyad AS personel_adi
       FROM bordrolar b
       LEFT JOIN personeller p ON p.id = b.personel_id
       INNER JOIN (
         SELECT personel_id, yil, ay, MAX(versiyon_no) AS max_v
         FROM bordrolar
         WHERE yil = ? AND ay = ?
         GROUP BY personel_id, yil, ay
       ) lv
       ON lv.personel_id = b.personel_id
      AND lv.yil = b.yil
      AND lv.ay = b.ay
      AND lv.max_v = b.versiyon_no
       ORDER BY personel_adi ASC`,
      [yil, ay]
    );

    const doc = new PDFDocument({ size: "A4", margin: 40 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=aylik_bordro_ozet_${yil}_${ay}.pdf`
    );
    doc.pipe(res);
    applyPdfFont(doc);

    doc.fontSize(16).text(`Aylık Bordro Özeti (${yil}/${ay})`, {
      align: "center"
    });
    doc.moveDown();

    let y = 100;
    doc.fontSize(10).text("Personel", 40, y);
    doc.text("Brüt", 240, y);
    doc.text("Kesinti", 330, y);
    doc.text("Net", 420, y);
    y += 16;

    rows.forEach((r) => {
      if (y > 760) {
        doc.addPage();
        y = 60;
      }
      doc.text(r.personel_adi || "-", 40, y);
      doc.text(`${round(r.toplam_brut_kazanc)} TL`, 240, y);
      doc.text(`${round(r.toplam_kesinti)} TL`, 330, y);
      doc.text(`${round(r.net_maas)} TL`, 420, y);
      y += 15;
    });

    doc.end();
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

exports.getYillikSgkOzetPDF = async (req, res) => {
  try {
    const yil = Number(req.query.yil);
    if (!yil) {
      return res.status(400).json({ error: "yil zorunludur" });
    }

    const rows = await db.allAsync(
      `SELECT
         p.id AS personel_id,
         p.ad || ' ' || p.soyad AS personel_adi,
         COALESCE(SUM(b.toplam_brut_kazanc), 0) AS toplam_brut,
         COALESCE(SUM(b.sgk_kesintisi), 0) AS toplam_sgk_isci
       FROM personeller p
       LEFT JOIN (
         SELECT b.*
         FROM bordrolar b
         INNER JOIN (
           SELECT personel_id, yil, ay, MAX(versiyon_no) AS max_v
           FROM bordrolar
           WHERE yil = ?
           GROUP BY personel_id, yil, ay
         ) lv
           ON lv.personel_id = b.personel_id
          AND lv.yil = b.yil
          AND lv.ay = b.ay
          AND lv.max_v = b.versiyon_no
       ) b ON b.personel_id = p.id
       GROUP BY p.id
       ORDER BY p.ad, p.soyad`,
      [yil]
    );

    const doc = new PDFDocument({ size: "A4", margin: 40 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=sgk_yillik_ozet_${yil}.pdf`
    );
    doc.pipe(res);
    applyPdfFont(doc);

    doc.fontSize(16).text(`Yıllık SGK Bildirgesi Özeti (${yil})`, {
      align: "center"
    });
    doc.moveDown();

    let y = 100;
    doc.fontSize(10).text("Personel", 40, y);
    doc.text("Toplam Brüt", 260, y);
    doc.text("Toplam SGK İşçi", 390, y);
    y += 16;

    rows.forEach((r) => {
      if (y > 760) {
        doc.addPage();
        y = 60;
      }
      doc.text(r.personel_adi || "-", 40, y);
      doc.text(`${round(r.toplam_brut)} TL`, 260, y);
      doc.text(`${round(r.toplam_sgk_isci)} TL`, 390, y);
      y += 15;
    });

    doc.end();
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// =========================================================
// PDF
// =========================================================
exports.getBordroPDF = async (req, res) => {
  try {
    const bordro = await db.getAsync(
      `SELECT b.*, p.ad, p.soyad
       FROM bordrolar b
       LEFT JOIN personeller p ON b.personel_id=p.id
       WHERE b.id=?`,
      [req.params.id]
    );

    if (!bordro) return res.status(404).json({ error: "Bulunamadi" });

    const doc = new PDFDocument();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=bordro_${bordro.id}.pdf`
    );

    doc.pipe(res);
    applyPdfFont(doc);

    doc.fontSize(20).text("BORDRO", { align: "center" });
    doc.moveDown();

    doc.text(`Personel: ${bordro.ad} ${bordro.soyad}`);
    doc.text(`Dönem: ${bordro.yil}/${bordro.ay}`);
    doc.moveDown(0.5);
    doc.fontSize(12).text("Kazançlar");
    doc.fontSize(10).text(`Brüt Maaş: ${round(bordro.brut_maas)} TL`);
    doc.text(`Fazla Mesai: ${round(bordro.fazla_mesai_tutari)} TL`);
    doc.text(`Hafta Sonu Mesai: ${round(bordro.hafta_sonu_mesai_tutari)} TL`);
    doc.text(`Prim: ${round(bordro.prim_tutari)} TL`);
    doc.text(`Toplam Brüt: ${round(bordro.toplam_brut_kazanc)} TL`);

    doc.moveDown(0.5);
    doc.fontSize(12).text("Kesintiler");
    doc.fontSize(10).text(`SGK: ${round(bordro.sgk_kesintisi)} TL`);
    doc.text(`Gelir Vergisi: ${round(bordro.gelir_vergisi)} TL`);
    doc.text(`Damga Vergisi: ${round(bordro.damga_vergisi)} TL`);
    doc.text(`İcra Kesintisi: ${round(bordro.icra_kesintisi)} TL`);
    doc.text(`Toplam Kesinti: ${round(bordro.toplam_kesinti)} TL`);

    doc.moveDown(0.5);
    doc.fontSize(12).text(`Net Maaş: ${round(bordro.net_maas)} TL`);

    doc.end();
  } catch (error) {
    return res.status(500).json({
      error: "Bordro PDF olusturulamadi.",
      detay: error.message
    });
  }
};