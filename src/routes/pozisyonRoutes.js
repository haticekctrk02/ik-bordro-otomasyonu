const express = require("express");
const router = express.Router();
const pozisyonController = require("../controllers/pozisyonController");
const { verifyToken, checkRole } = require("../middleware/authMiddleware");

router.post(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  pozisyonController.createPozisyon
);

router.get(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  pozisyonController.getAllPozisyonlar
);

router.get(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  pozisyonController.getPozisyonById
);

router.put(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  pozisyonController.updatePozisyon
);

router.delete(
  "/:id",
  verifyToken,
  checkRole(["Yönetici"]),
  pozisyonController.deletePozisyon
);

module.exports = router;