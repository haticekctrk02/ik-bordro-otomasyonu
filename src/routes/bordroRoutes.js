const express = require("express");
const router = express.Router();
const bordroController = require("../controllers/bordroController");
const { verifyToken, checkRole } = require("../middleware/authMiddleware");

router.post(
  "/",
  verifyToken,
  checkRole(["Yönetici", "Bordro Uzmanı"]),
  bordroController.createBordro
);

router.post(
  "/:id/lock",
  verifyToken,
  checkRole(["Yönetici"]),
  bordroController.lockBordro
);

router.post(
  "/:id/correct",
  verifyToken,
  checkRole(["Yönetici"]),
  bordroController.correctBordro
);

router.get(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Bordro Uzmanı"]),
  bordroController.getAllBordrolar
);

router.get(
  "/rapor/aylik-ozet/pdf",
  verifyToken,
  checkRole(["Yönetici", "Bordro Uzmanı", "İK Personeli"]),
  bordroController.getAylikBordroOzetPDF
);

router.get(
  "/rapor/sgk-yillik/pdf",
  verifyToken,
  checkRole(["Yönetici", "Bordro Uzmanı", "İK Personeli"]),
  bordroController.getYillikSgkOzetPDF
);

router.get(
  "/:id/pdf",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Bordro Uzmanı"]),
  bordroController.getBordroPDF
);

router.get(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Bordro Uzmanı"]),
  bordroController.getBordroById
);

module.exports = router;