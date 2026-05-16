const express = require("express");
const router = express.Router();
const departmanController = require("../controllers/departmanController");
const { verifyToken, checkRole } = require("../middleware/authMiddleware");

router.post(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  departmanController.createDepartman
);

router.get(
  "/",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  departmanController.getAllDepartmanlar
);

router.get(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  departmanController.getDepartmanById
);

router.put(
  "/:id",
  verifyToken,
  checkRole(["Yönetici", "İK Personeli"]),
  departmanController.updateDepartman
);

router.delete(
  "/:id",
  verifyToken,
  checkRole(["Yönetici"]),
  departmanController.deleteDepartman
);

module.exports = router;