const express = require("express");
const router = express.Router();
const personelController = require("../controllers/personelController");
const { verifyToken, checkRole } = require("../middleware/authMiddleware");

router.post(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  personelController.createPersonel
);

router.get(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Bordro Uzmanı"]),
  personelController.getAllPersonel
);

router.get(
  "/:id/gorev-gecmisi",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Bordro Uzmanı", "Personel"]),
  personelController.getPersonelGorevGecmisi
);

router.get(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Bordro Uzmanı", "Personel"]),
  personelController.getPersonelById
);

router.put(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  personelController.updatePersonel
);

router.delete(
  "/:id",
  verifyToken,
  checkRole(["Yönetici"]),
  personelController.deletePersonel
);

module.exports = router;
