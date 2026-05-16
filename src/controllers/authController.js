const db = require("../config/db");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { getJwtSecret } = require("../config/jwtSecret");

exports.login = async (req, res) => {
  try {

    const secretKey = getJwtSecret();

    const { kullanici_adi, sifre } = req.body;

    // ====================================
    // Zorunlu alan kontrolü
    // ====================================

    if (!kullanici_adi || !sifre) {

      return res.status(400).json({
        error: "Kullanıcı adı ve şifre zorunludur."
      });

    }

    // ====================================
    // Kullanıcı sorgusu
    // ====================================

    const sql = `
      SELECT 
        k.id,
        k.kullanici_adi,
        k.sifre_hash,
        k.aktif_mi,

        r.rol_adi,

        p.id AS personel_id,
        p.ad AS personel_ad,
        p.soyad AS personel_soyad

      FROM kullanicilar k

      LEFT JOIN roller r
      ON k.rol_id=r.id

      LEFT JOIN personeller p
      ON p.sicil_no=k.kullanici_adi

      WHERE k.kullanici_adi=?

      LIMIT 1
    `;

    const user = await db.getAsync(
      sql,
      [kullanici_adi]
    );

    // ====================================
    // Kullanıcı var mı
    // ====================================

    if (!user) {

      return res.status(401).json({
        error: "Kullanıcı adı veya şifre hatalı."
      });

    }

    // ====================================
    // Hesap aktif mi
    // ====================================

    if (Number(user.aktif_mi) !== 1) {

      return res.status(403).json({
        error: "Bu hesap pasif durumda."
      });

    }

    // ====================================
    // Personel hesabı kontrolü
    // ====================================

    if (
      user.rol_adi === "Personel" &&
      !user.personel_id
    ) {

      return res.status(403).json({
        error:
          "Personel hesabı personel kaydıyla eşleşmiyor."
      });

    }

    // ====================================
    // Şifre doğrulama
    // ====================================

    const sifreDogru =
      await bcrypt.compare(
        sifre,
        user.sifre_hash
      );

    if (!sifreDogru) {

      return res.status(401).json({
        error: "Kullanıcı adı veya şifre hatalı."
      });

    }

    // ====================================
    // Token üret
    // ====================================

    const token = jwt.sign(

      {
        id: user.id,
        rol: user.rol_adi,
        kullanici_adi: user.kullanici_adi,
        personel_id: user.personel_id || null
      },

      secretKey,

      {
        expiresIn:
          process.env.JWT_EXPIRES_IN || "8h"
      }

    );

    // ====================================
    // Başarılı giriş
    // ====================================

    return res.status(200).json({

      message: "Giriş başarılı.",

      token,

      user: {

        id: user.id,
        kullanici_adi: user.kullanici_adi,
        rol: user.rol_adi,

        personel_id:
          user.personel_id || null,

        personel_ad:
          user.personel_ad || null,

        personel_soyad:
          user.personel_soyad || null

      }

    });

  } catch (error) {

    console.error(
      "Login Hatası:",
      error
    );

    return res.status(500).json({

      error: "Login sırasında hata oluştu.",

      detay:
        process.env.NODE_ENV ===
        "development"
          ? error.message
          : undefined

    });

  }
};