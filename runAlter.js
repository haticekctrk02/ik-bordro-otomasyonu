const fs = require("fs");
const path = require("path");
const db = require("./src/config/db");

const sqlPath = path.join(__dirname, "src", "database", "alter_bordrolar_6_2.sql");

if (!fs.existsSync(sqlPath)) {
  console.error("ALTER SQL dosyası bulunamadı:", sqlPath);
  process.exit(1);
}

const sql = fs.readFileSync(sqlPath, "utf-8");

db.exec(sql, (err) => {
  if (err) {
    console.error("ALTER işlemi sırasında hata oluştu:", err.message);
  } else {
    console.log("Bordrolar tablosu başarıyla güncellendi.");
  }

  db.close((closeErr) => {
    if (closeErr) {
      console.error("Veritabanı kapatılırken hata oluştu:", closeErr.message);
    } else {
      console.log("Veritabanı bağlantısı kapatıldı.");
    }
  });
});