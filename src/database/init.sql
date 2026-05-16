PRAGMA foreign_keys = ON;

-- =========================================================
-- ROLLER
-- =========================================================
CREATE TABLE IF NOT EXISTS roller (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rol_adi TEXT NOT NULL UNIQUE
);

-- =========================================================
-- KULLANICILAR
-- =========================================================
CREATE TABLE IF NOT EXISTS kullanicilar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kullanici_adi TEXT NOT NULL UNIQUE,
    sifre_hash TEXT NOT NULL,
    rol_id INTEGER NOT NULL,
    aktif_mi INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (rol_id) REFERENCES roller(id)
);

-- =========================================================
-- DEPARTMANLAR
-- =========================================================
CREATE TABLE IF NOT EXISTS departmanlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    departman_adi TEXT NOT NULL UNIQUE
);

-- =========================================================
-- POZISYONLAR
-- =========================================================
CREATE TABLE IF NOT EXISTS pozisyonlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pozisyon_adi TEXT NOT NULL UNIQUE
);

-- =========================================================
-- PERSONELLER
-- =========================================================
CREATE TABLE IF NOT EXISTS personeller (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sicil_no TEXT NOT NULL UNIQUE,
    tc_kimlik_no TEXT NOT NULL UNIQUE,
    ad TEXT NOT NULL,
    soyad TEXT NOT NULL,
    telefon TEXT,
    eposta TEXT,
    adres TEXT,
    departman_id INTEGER NOT NULL,
    pozisyon_id INTEGER NOT NULL,
    ise_giris_tarihi TEXT NOT NULL,
    brut_maas REAL NOT NULL DEFAULT 0,
    aktif_mi INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (departman_id) REFERENCES departmanlar(id),
    FOREIGN KEY (pozisyon_id) REFERENCES pozisyonlar(id)
);

-- =========================================================
-- PERSONEL GOREV GECMISI
-- =========================================================
CREATE TABLE IF NOT EXISTS personel_gorev_gecmisi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personel_id INTEGER NOT NULL,
    departman_id INTEGER NOT NULL,
    pozisyon_id INTEGER NOT NULL,
    baslangic_tarihi TEXT NOT NULL,
    bitis_tarihi TEXT,
    kayit_tarihi TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (personel_id) REFERENCES personeller(id),
    FOREIGN KEY (departman_id) REFERENCES departmanlar(id),
    FOREIGN KEY (pozisyon_id) REFERENCES pozisyonlar(id)
);

-- =========================================================
-- IZIN TURleri
-- =========================================================
CREATE TABLE IF NOT EXISTS izin_turleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    izin_turu_adi TEXT NOT NULL UNIQUE
);

-- =========================================================
-- IZIN TALEPLERI
-- =========================================================
CREATE TABLE IF NOT EXISTS izin_talepleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personel_id INTEGER NOT NULL,
    izin_turu_id INTEGER NOT NULL,
    baslangic_tarihi TEXT NOT NULL,
    bitis_tarihi TEXT NOT NULL,
    gun_sayisi INTEGER NOT NULL,
    aciklama TEXT,
    durum TEXT NOT NULL DEFAULT 'Bekliyor',
    red_nedeni TEXT,
    onay_tarihi TEXT,
    FOREIGN KEY (personel_id) REFERENCES personeller(id),
    FOREIGN KEY (izin_turu_id) REFERENCES izin_turleri(id)
);

-- =========================================================
-- IZIN BAKIYELERI
-- =========================================================
CREATE TABLE IF NOT EXISTS izin_bakiyeleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personel_id INTEGER NOT NULL,
    yil INTEGER NOT NULL,
    hak_edilen_gun REAL NOT NULL DEFAULT 0,
    kullanilan_gun REAL NOT NULL DEFAULT 0,
    devreden_gun REAL NOT NULL DEFAULT 0,
    UNIQUE(personel_id, yil),
    FOREIGN KEY (personel_id) REFERENCES personeller(id)
);

-- =========================================================
-- IZIN ONAY HIERARSISI
-- =========================================================
CREATE TABLE IF NOT EXISTS izin_onay_adimlari (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sira_no INTEGER NOT NULL UNIQUE,
    rol_adi TEXT NOT NULL UNIQUE,
    aktif_mi INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS izin_onay_kayitlari (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    izin_talep_id INTEGER NOT NULL,
    adim_id INTEGER NOT NULL,
    onaylayan_kullanici TEXT NOT NULL,
    durum TEXT NOT NULL,
    aciklama TEXT,
    tarih TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(izin_talep_id, adim_id),
    FOREIGN KEY (izin_talep_id) REFERENCES izin_talepleri(id),
    FOREIGN KEY (adim_id) REFERENCES izin_onay_adimlari(id)
);

-- =========================================================
-- PUANTAJLAR
-- =========================================================
CREATE TABLE IF NOT EXISTS puantajlar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personel_id INTEGER NOT NULL,
    yil INTEGER NOT NULL,
    ay INTEGER NOT NULL,
    toplam_calisma_gunu INTEGER DEFAULT 0,
    izinli_gun INTEGER DEFAULT 0,
    devamsizlik_gunu INTEGER DEFAULT 0,
    fazla_mesai_saat REAL DEFAULT 0,
    hafta_sonu_mesai_saat REAL DEFAULT 0,
    prim_tutari REAL DEFAULT 0,
    aciklama TEXT,
    FOREIGN KEY (personel_id) REFERENCES personeller(id),
    UNIQUE(personel_id, yil, ay)
);

-- =========================================================
-- SGK PARAMETRELERI
-- =========================================================
CREATE TABLE IF NOT EXISTS sgk_parametreleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sgk_isci_orani REAL NOT NULL,
    sgk_tavan_matrah REAL NOT NULL,
    gecerlilik_baslangic TEXT NOT NULL,
    gecerlilik_bitis TEXT,
    aktif_mi INTEGER NOT NULL DEFAULT 1
);

-- =========================================================
-- DAMGA VERGISI PARAMETRELERI
-- =========================================================
CREATE TABLE IF NOT EXISTS damga_vergisi_parametreleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    damga_vergisi_orani REAL NOT NULL,
    gecerlilik_baslangic TEXT NOT NULL,
    gecerlilik_bitis TEXT,
    aktif_mi INTEGER NOT NULL DEFAULT 1
);

-- =========================================================
-- VERGI DILIMLERI
-- =========================================================
CREATE TABLE IF NOT EXISTS vergi_dilimleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gecerlilik_yili INTEGER NOT NULL,
    alt_sinir REAL NOT NULL,
    ust_sinir REAL,
    vergi_orani REAL NOT NULL,
    aktif_mi INTEGER NOT NULL DEFAULT 1
);

-- =========================================================
-- ICRA TAKIPLERI
-- =========================================================
CREATE TABLE IF NOT EXISTS icra_takipleri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personel_id INTEGER NOT NULL,
    dosya_no TEXT,
    kalan_borc REAL NOT NULL DEFAULT 0,
    aylik_kesinti_orani REAL NOT NULL DEFAULT 25,
    aktif_mi INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (personel_id) REFERENCES personeller(id)
);

-- =========================================================
-- BORDROLAR
-- =========================================================
CREATE TABLE IF NOT EXISTS bordrolar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personel_id INTEGER NOT NULL,
    puantaj_id INTEGER NOT NULL,
    yil INTEGER NOT NULL,
    ay INTEGER NOT NULL,
    versiyon_no INTEGER NOT NULL DEFAULT 1,

    brut_maas REAL NOT NULL DEFAULT 0,
    fazla_mesai_tutari REAL NOT NULL DEFAULT 0,
    hafta_sonu_mesai_tutari REAL NOT NULL DEFAULT 0,
    prim_tutari REAL NOT NULL DEFAULT 0,
    toplam_brut_kazanc REAL NOT NULL DEFAULT 0,

    sgk_kesintisi REAL NOT NULL DEFAULT 0,
    vergi_matrahi REAL NOT NULL DEFAULT 0,
    onceki_kumulatif_matrah REAL NOT NULL DEFAULT 0,
    yeni_kumulatif_matrah REAL NOT NULL DEFAULT 0,
    gelir_vergisi_orani REAL NOT NULL DEFAULT 0,
    gelir_vergisi REAL NOT NULL DEFAULT 0,
    damga_vergisi REAL NOT NULL DEFAULT 0,
    icra_kesintisi REAL NOT NULL DEFAULT 0,
    devreden_icra_tutari REAL NOT NULL DEFAULT 0,
    toplam_kesinti REAL NOT NULL DEFAULT 0,

    net_maas REAL NOT NULL DEFAULT 0,
    bordro_durumu TEXT NOT NULL DEFAULT 'Taslak',

    FOREIGN KEY (personel_id) REFERENCES personeller(id),
    FOREIGN KEY (puantaj_id) REFERENCES puantajlar(id),
    UNIQUE(personel_id, yil, ay, versiyon_no)
);

-- =========================================================
-- DEVREDEN KESINTILER
-- =========================================================
CREATE TABLE IF NOT EXISTS bordro_devreden_kesintiler (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personel_id INTEGER NOT NULL,
    kaynak_bordro_id INTEGER,
    donem_yil INTEGER NOT NULL,
    donem_ay INTEGER NOT NULL,
    tutar REAL NOT NULL,
    sebep TEXT NOT NULL,
    durum TEXT NOT NULL DEFAULT 'Acik',
    olusturma_tarihi TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (personel_id) REFERENCES personeller(id),
    FOREIGN KEY (kaynak_bordro_id) REFERENCES bordrolar(id)
);

-- =========================================================
-- BORDRO DUZELTME LOGLARI
-- =========================================================
CREATE TABLE IF NOT EXISTS bordro_duzeltme_loglari (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    personel_id INTEGER NOT NULL,
    yil INTEGER NOT NULL,
    ay INTEGER NOT NULL,
    onceki_bordro_id INTEGER,
    yeni_bordro_id INTEGER NOT NULL,
    duzeltme_nedeni TEXT NOT NULL,
    duzeltme_tipi TEXT NOT NULL,
    duzelten_kullanici TEXT NOT NULL,
    log_tarihi TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (personel_id) REFERENCES personeller(id),
    FOREIGN KEY (onceki_bordro_id) REFERENCES bordrolar(id),
    FOREIGN KEY (yeni_bordro_id) REFERENCES bordrolar(id)
);

-- =========================================================
-- INDEXLER
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_personeller_departman_id ON personeller(departman_id);
CREATE INDEX IF NOT EXISTS idx_personeller_pozisyon_id ON personeller(pozisyon_id);
CREATE INDEX IF NOT EXISTS idx_izin_talepleri_personel_id ON izin_talepleri(personel_id);
CREATE INDEX IF NOT EXISTS idx_puantajlar_personel_yil_ay ON puantajlar(personel_id, yil, ay);
CREATE INDEX IF NOT EXISTS idx_bordrolar_personel_yil_ay ON bordrolar(personel_id, yil, ay);
CREATE INDEX IF NOT EXISTS idx_personel_gorev_gecmisi_personel_id ON personel_gorev_gecmisi(personel_id);
CREATE INDEX IF NOT EXISTS idx_izin_bakiyeleri_personel_yil ON izin_bakiyeleri(personel_id, yil);
CREATE INDEX IF NOT EXISTS idx_izin_onay_kayitlari_talep ON izin_onay_kayitlari(izin_talep_id);
CREATE INDEX IF NOT EXISTS idx_bordro_devreden_kesintiler_personel ON bordro_devreden_kesintiler(personel_id, durum);
CREATE INDEX IF NOT EXISTS idx_bordro_duzeltme_loglari_personel ON bordro_duzeltme_loglari(personel_id, yil, ay);

-- =========================================================
-- SEED: ROLLER
-- =========================================================
INSERT OR IGNORE INTO roller (id, rol_adi) VALUES
(1, 'Yönetici'),
(2, 'İK Personeli'),
(3, 'Bordro Uzmanı'),
(4, 'Personel');

-- =========================================================
-- SEED: DEPARTMANLAR
-- =========================================================
INSERT OR IGNORE INTO departmanlar (id, departman_adi) VALUES
(1, 'İnsan Kaynakları'),
(2, 'Muhasebe'),
(3, 'Bilgi İşlem'),
(4, 'Operasyon');

-- =========================================================
-- SEED: POZISYONLAR
-- =========================================================
INSERT OR IGNORE INTO pozisyonlar (id, pozisyon_adi) VALUES
(1, 'Uzman'),
(2, 'Kıdemli Uzman'),
(3, 'Müdür'),
(4, 'Memur');

-- =========================================================
-- SEED: IZIN TURleri
-- =========================================================
INSERT OR IGNORE INTO izin_turleri (id, izin_turu_adi) VALUES
(1, 'Yıllık İzin'),
(2, 'Mazeret'),
(3, 'Rapor'),
(4, 'Ücretsiz');

-- =========================================================
-- SEED: IZIN ONAY ADIMLARI
-- =========================================================
INSERT OR IGNORE INTO izin_onay_adimlari (id, sira_no, rol_adi, aktif_mi) VALUES
(1, 1, 'İK Personeli', 1),
(2, 2, 'Yönetici', 1);

-- =========================================================
-- SEED: SGK PARAMETRELERI
-- =========================================================
INSERT OR IGNORE INTO sgk_parametreleri (
    id,
    sgk_isci_orani,
    sgk_tavan_matrah,
    gecerlilik_baslangic,
    gecerlilik_bitis,
    aktif_mi
) VALUES
(1, 14, 150000, '2026-01-01', NULL, 1);

-- =========================================================
-- SEED: DAMGA VERGISI PARAMETRELERI
-- =========================================================
INSERT OR IGNORE INTO damga_vergisi_parametreleri (
    id,
    damga_vergisi_orani,
    gecerlilik_baslangic,
    gecerlilik_bitis,
    aktif_mi
) VALUES
(1, 0.759, '2026-01-01', NULL, 1);

-- =========================================================
-- SEED: VERGI DILIMLERI
-- Not: Oranlar örnek/proje amaçlıdır.
-- =========================================================
INSERT OR IGNORE INTO vergi_dilimleri (
    id,
    gecerlilik_yili,
    alt_sinir,
    ust_sinir,
    vergi_orani,
    aktif_mi
) VALUES
(1, 2026, 0,        110000,   15, 1),
(2, 2026, 110000.01,230000,   20, 1),
(3, 2026, 230000.01,870000,   27, 1),
(4, 2026, 870000.01,3000000,  35, 1),
(5, 2026, 3000000.01,NULL,    40, 1);

-- =========================================================
-- SEED: ORNEK ADMIN KULLANICI
-- Şifre: 123456
-- =========================================================
INSERT OR IGNORE INTO kullanicilar (
    id,
    kullanici_adi,
    sifre_hash,
    rol_id,
    aktif_mi
) VALUES
(1, 'admin', '$2b$10$rkq46mwbzpEyqAfGCczYgOXB62IQXy9oJKSwBNddsIfTEBj3TQgXi', 1, 1);