const express = require("express");
const router = express.Router();
const izinController = require("../controllers/izinController");
const { verifyToken, checkRole } = require("../middleware/authMiddleware");

router.post(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Personel"]),
  izinController.createIzin
);

router.get(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  izinController.getAllIzinler
);

router.get(
  "/bekleyen",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  izinController.getBekleyenIzinler
);

router.get(
  "/bakiye/:personel_id/:yil",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Personel"]),
  izinController.getIzinBakiye
);

router.get(
  "/:id/onay-gecmisi",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  izinController.getIzinOnayGecmisi
);

router.put(
  "/onayla/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  izinController.approveIzin
);

router.put(
  "/reddet/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  izinController.rejectIzin
);

module.exports = router;