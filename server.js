require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

require("./src/config/db");

const authRoutes = require("./src/routes/authRoutes");
const personelRoutes = require("./src/routes/personelRoutes");
const departmanRoutes = require("./src/routes/departmanRoutes");
const pozisyonRoutes = require("./src/routes/pozisyonRoutes");
const izinRoutes = require("./src/routes/izinRoutes");
const puantajRoutes = require("./src/routes/puantajRoutes");
const bordroRoutes = require("./src/routes/bordroRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use("/auth", authRoutes);
app.use("/personeller", personelRoutes);
app.use("/departmanlar", departmanRoutes);
app.use("/pozisyonlar", pozisyonRoutes);
app.use("/izinler", izinRoutes);
app.use("/puantajlar", puantajRoutes);
app.use("/bordrolar", bordroRoutes);

app.get("/", (req, res) => {
  res.json({
    project: "İK Bordro Otomasyonu",
    version: "1.0.0",
    status: "Running",
    author: "Hatice Kocatürk"
  });
});

app.get("/api", (req, res) => {
  res.json({
    project: "İK Bordro Otomasyonu API",
    version: "1.0.0",
    status: "OK",
    endpoints: {
      auth: "/auth",
      personeller: "/personeller",
      departmanlar: "/departmanlar",
      pozisyonlar: "/pozisyonlar",
      izinler: "/izinler",
      puantajlar: "/puantajlar",
      bordrolar: "/bordrolar"
    }
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: "Endpoint bulunamadı",
    path: req.originalUrl
  });
});

app.use((err, req, res, next) => {
  console.error("Sunucu hatası:", err);

  res.status(500).json({
    error: "Sunucu hatası oluştu",
    detay: process.env.NODE_ENV === "development" ? err.message : undefined
  });
});

app.listen(PORT, () => {
  console.log(`Server çalışıyor: http://localhost:${PORT}`);
});