const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");

const DEFAULT_ADMIN_HASH = "$2b$10$rkq46mwbzpEyqAfGCczYgOXB62IQXy9oJKSwBNddsIfTEBj3TQgXi";
const PLACEHOLDER_ADMIN_HASH = "$2b$10$REPLACE_WITH_REAL_BCRYPT_HASH_FOR_123456";

const dbPath = path.join(__dirname, "../../database.sqlite");

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("DB bağlantı hatası:", err.message);
  } else {
    console.log("SQLite bağlandı");
    initDB();
  }
});

function initDB() {
  const sqlPath = path.join(__dirname, "../database/init.sql");

  if (!fs.existsSync(sqlPath)) {
    console.warn("init.sql bulunamadı");
    return;
  }

  const sql = fs.readFileSync(sqlPath, "utf-8");

  db.exec(sql, (err) => {
    if (err) {
      console.error("DB init hatası:", err.message);
    } else {
      console.log("Tablolar hazır");
      repairAdminSeedHash();
    }
  });
}

function repairAdminSeedHash() {
  const sql = `
    UPDATE kullanicilar
    SET sifre_hash = ?
    WHERE kullanici_adi = 'admin' AND sifre_hash = ?
  `;

  db.run(sql, [DEFAULT_ADMIN_HASH, PLACEHOLDER_ADMIN_HASH], function (err) {
    if (err) {
      console.error("Admin seed hash güncellenemedi:", err.message);
      return;
    }

    if (this.changes > 0) {
      console.log("Admin seed hash güncellendi.");
    }
  });
}

// async helpers
db.runAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });

db.getAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });

db.allAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });

module.exports = db;