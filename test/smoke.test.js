const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const jwt = require("jsonwebtoken");

test("shared JWT secret helper prefers environment secret", () => {
  process.env.JWT_SECRET = "test-secret-value";

  const { getJwtSecret } = require("../src/config/jwtSecret");

  assert.equal(getJwtSecret(), "test-secret-value");
});

test("core auth and payroll modules export handlers", () => {
  const authController = require("../src/controllers/authController");
  const authMiddleware = require("../src/middleware/authMiddleware");
  const bordroService = require("../src/services/bordroService");

  assert.equal(typeof authController.login, "function");
  assert.equal(typeof authMiddleware.verifyToken, "function");
  assert.equal(typeof authMiddleware.checkRole, "function");
  assert.equal(typeof bordroService.createPayroll, "function");
});

test("login token payload includes personel_id for self-service authorization", async () => {
  process.env.JWT_SECRET = "token-payload-test-secret";

  const db = require("../src/config/db");
  const authController = require("../src/controllers/authController");
  const bcrypt = require("bcryptjs");

  const originalGetAsync = db.getAsync;

  db.getAsync = async () => ({
    id: 10,
    kullanici_adi: "P1001",
    sifre_hash: bcrypt.hashSync("secret123", 10),
    aktif_mi: 1,
    rol_adi: "Personel",
    personel_id: 77,
    personel_ad: "Ada",
    personel_soyad: "Yilmaz"
  });

  const req = {
    body: {
      kullanici_adi: "P1001",
      sifre: "secret123"
    }
  };

  const result = { statusCode: 0, body: null };
  const res = {
    status(code) {
      result.statusCode = code;
      return this;
    },
    json(payload) {
      result.body = payload;
      return this;
    }
  };

  try {
    await authController.login(req, res);
  } finally {
    db.getAsync = originalGetAsync;
  }

  assert.equal(result.statusCode, 200);
  assert.ok(result.body?.token);

  const decoded = jwt.verify(result.body.token, process.env.JWT_SECRET);
  assert.equal(decoded.personel_id, 77);
});

test("leave balance route allows Personel role", () => {
  const routeText = fs.readFileSync(
    path.join(__dirname, "..", "src", "routes", "izinRoutes.js"),
    "utf8"
  );

  assert.match(
    routeText,
    /\/bakiye\/:personel_id\/:yil[\s\S]*checkRole\(\["Yönetici", "İK Personeli", "Personel"\]\)/
  );
});

test("approved leave sync accumulates izinli_gun", () => {
  const controllerText = fs.readFileSync(
    path.join(__dirname, "..", "src", "controllers", "izinController.js"),
    "utf8"
  );

  assert.match(controllerText, /Number\(existing\.izinli_gun \|\| 0\) \+ dayCount/);
  assert.doesNotMatch(controllerText, /Math\.max\(Number\(existing\.izinli_gun \|\| 0\), dayCount\)/);
});

test("manual payroll creation does not bypass lock", () => {
  const controllerText = fs.readFileSync(
    path.join(__dirname, "..", "src", "controllers", "bordroController.js"),
    "utf8"
  );

  assert.match(
    controllerText,
    /reason: "Manuel bordro hesaplama",[\s\S]*correctionType: "MANUAL",[\s\S]*forceIfLocked: false/
  );
});

test("unauthorized UI flow no longer targets missing login section", () => {
  const appText = fs.readFileSync(
    path.join(__dirname, "..", "public", "app.js"),
    "utf8"
  );

  assert.match(appText, /function handleUnauthorized\(status\)/);
  assert.doesNotMatch(appText, /showSection\("login"\)/);
});