const express = require("express");
const router = express.Router();
const puantajController = require("../controllers/puantajController");
const { verifyToken, checkRole } = require("../middleware/authMiddleware");

router.post(
  "/",
  verifyToken,
  checkRole(["Yönetici", "Bordro Uzmanı"]),
  puantajController.createPuantaj
);

router.get(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Bordro Uzmanı"]),
  puantajController.getAllPuantaj
);

router.get(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli", "Bordro Uzmanı"]),
  puantajController.getPuantajById
);

router.put(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "Bordro Uzmanı"]),
  puantajController.updatePuantaj
);

router.delete(
  "/:id",
  verifyToken,
  checkRole(["Yönetici"]),
  puantajController.deletePuantaj
);

module.exports = router;