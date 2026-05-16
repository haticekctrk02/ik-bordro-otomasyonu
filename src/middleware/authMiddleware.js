const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("../config/jwtSecret");

// TOKEN DOĞRULAMA
exports.verifyToken = (req, res, next) => {
  try {
    const secretKey = getJwtSecret();

    const authHeader = req.headers["authorization"];

    if (!authHeader) {
      return res.status(401).json({
        error: "Yetkisiz erişim. Token bulunamadı."
      });
    }

    const parts = authHeader.split(" ");

    if (parts.length !== 2 || parts[0] !== "Bearer") {
      return res.status(401).json({
        error: "Geçersiz authorization formatı. Bearer token bekleniyor."
      });
    }

    const token = parts[1];

    jwt.verify(token, secretKey, (err, decoded) => {
      if (err) {
        return res.status(401).json({
          error: "Geçersiz veya süresi dolmuş token."
        });
      }

      req.user = decoded;
      next();
    });
  } catch (error) {
    return res.status(500).json({
      error: "Token doğrulanırken hata oluştu.",
      detay: error.message
    });
  }
};

// ROL KONTROL
exports.checkRole = (allowedRoles = []) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          error: "Kullanıcı bilgisi bulunamadı."
        });
      }

      if (!allowedRoles.includes(req.user.rol)) {
        return res.status(403).json({
          error: "Bu işlem için yetkiniz yok."
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        error: "Rol kontrolü sırasında hata oluştu.",
        detay: error.message
      });
    }
  };
};