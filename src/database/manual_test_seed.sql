PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

-- 1) 6 kullanici
INSERT OR IGNORE INTO kullanicilar (kullanici_adi, sifre_hash, rol_id, aktif_mi)
VALUES ('yonetici.test', '$2b$10$rkq46mwbzpEyqAfGCczYgOXB62IQXy9oJKSwBNddsIfTEBj3TQgXi', 1, 1);

INSERT OR IGNORE INTO kullanicilar (kullanici_adi, sifre_hash, rol_id, aktif_mi)
VALUES ('ik.test', '$2b$10$rkq46mwbzpEyqAfGCczYgOXB62IQXy9oJKSwBNddsIfTEBj3TQgXi', 2, 1);

INSERT OR IGNORE INTO kullanicilar (kullanici_adi, sifre_hash, rol_id, aktif_mi)
VALUES ('bordro.test', '$2b$10$rkq46mwbzpEyqAfGCczYgOXB62IQXy9oJKSwBNddsIfTEBj3TQgXi', 3, 1);

INSERT OR IGNORE INTO kullanicilar (kullanici_adi, sifre_hash, rol_id, aktif_mi)
VALUES ('P1001', '$2b$10$rkq46mwbzpEyqAfGCczYgOXB62IQXy9oJKSwBNddsIfTEBj3TQgXi', 4, 1);

INSERT OR IGNORE INTO kullanicilar (kullanici_adi, sifre_hash, rol_id, aktif_mi)
VALUES ('P1002', '$2b$10$rkq46mwbzpEyqAfGCczYgOXB62IQXy9oJKSwBNddsIfTEBj3TQgXi', 4, 1);

INSERT OR IGNORE INTO kullanicilar (kullanici_adi, sifre_hash, rol_id, aktif_mi)
VALUES ('P1003', '$2b$10$rkq46mwbzpEyqAfGCczYgOXB62IQXy9oJKSwBNddsIfTEBj3TQgXi', 4, 1);

-- 2) 6 personel
INSERT OR IGNORE INTO personeller (
  sicil_no, tc_kimlik_no, ad, soyad, telefon, eposta, adres,
  departman_id, pozisyon_id, ise_giris_tarihi, brut_maas, aktif_mi
)
VALUES (
  'P1001', '10000000001', 'Ayse', 'Demir', '5550001001', 'p1001@test.local', 'Ankara',
  1, 1, '2024-01-10', 42000, 1
);

INSERT OR IGNORE INTO personeller (
  sicil_no, tc_kimlik_no, ad, soyad, telefon, eposta, adres,
  departman_id, pozisyon_id, ise_giris_tarihi, brut_maas, aktif_mi
)
VALUES (
  'P1002', '10000000002', 'Mehmet', 'Kaya', '5550001002', 'p1002@test.local', 'Istanbul',
  2, 4, '2023-06-15', 39000, 1
);

INSERT OR IGNORE INTO personeller (
  sicil_no, tc_kimlik_no, ad, soyad, telefon, eposta, adres,
  departman_id, pozisyon_id, ise_giris_tarihi, brut_maas, aktif_mi
)
VALUES (
  'P1003', '10000000003', 'Elif', 'Yildiz', '5550001003', 'p1003@test.local', 'Izmir',
  3, 2, '2022-03-20', 48000, 1
);

INSERT OR IGNORE INTO personeller (
  sicil_no, tc_kimlik_no, ad, soyad, telefon, eposta, adres,
  departman_id, pozisyon_id, ise_giris_tarihi, brut_maas, aktif_mi
)
VALUES (
  'P1004', '10000000004', 'Can', 'Arslan', '5550001004', 'p1004@test.local', 'Bursa',
  4, 1, '2021-09-01', 45000, 1
);

INSERT OR IGNORE INTO personeller (
  sicil_no, tc_kimlik_no, ad, soyad, telefon, eposta, adres,
  departman_id, pozisyon_id, ise_giris_tarihi, brut_maas, aktif_mi
)
VALUES (
  'P1005', '10000000005', 'Zeynep', 'Acar', '5550001005', 'p1005@test.local', 'Antalya',
  1, 3, '2020-11-11', 52000, 1
);

INSERT OR IGNORE INTO personeller (
  sicil_no, tc_kimlik_no, ad, soyad, telefon, eposta, adres,
  departman_id, pozisyon_id, ise_giris_tarihi, brut_maas, aktif_mi
)
VALUES (
  'P1006', '10000000006', 'Emre', 'Sahin', '5550001006', 'p1006@test.local', 'Konya',
  2, 2, '2019-04-05', 56000, 1
);

-- 3) 4 puantaj
INSERT OR IGNORE INTO puantajlar (
  personel_id, yil, ay, toplam_calisma_gunu, izinli_gun, devamsizlik_gunu,
  fazla_mesai_saat, hafta_sonu_mesai_saat, prim_tutari, aciklama
)
SELECT p.id, 2026, 4, 22, 0, 0, 8, 2, 1500, 'Manuel test puantaj 1'
FROM personeller p
WHERE p.sicil_no = 'P1001';

INSERT OR IGNORE INTO puantajlar (
  personel_id, yil, ay, toplam_calisma_gunu, izinli_gun, devamsizlik_gunu,
  fazla_mesai_saat, hafta_sonu_mesai_saat, prim_tutari, aciklama
)
SELECT p.id, 2026, 4, 21, 1, 0, 4, 0, 1000, 'Manuel test puantaj 2'
FROM personeller p
WHERE p.sicil_no = 'P1002';

INSERT OR IGNORE INTO puantajlar (
  personel_id, yil, ay, toplam_calisma_gunu, izinli_gun, devamsizlik_gunu,
  fazla_mesai_saat, hafta_sonu_mesai_saat, prim_tutari, aciklama
)
SELECT p.id, 2026, 4, 20, 2, 0, 6, 1, 2200, 'Manuel test puantaj 3'
FROM personeller p
WHERE p.sicil_no = 'P1003';

INSERT OR IGNORE INTO puantajlar (
  personel_id, yil, ay, toplam_calisma_gunu, izinli_gun, devamsizlik_gunu,
  fazla_mesai_saat, hafta_sonu_mesai_saat, prim_tutari, aciklama
)
SELECT p.id, 2026, 4, 23, 0, 0, 10, 3, 1800, 'Manuel test puantaj 4'
FROM personeller p
WHERE p.sicil_no = 'P1004';

-- 4) 2 izin talebi
INSERT INTO izin_talepleri (
  personel_id, izin_turu_id, baslangic_tarihi, bitis_tarihi, gun_sayisi, aciklama, durum
)
SELECT p.id, 1, '2026-05-12', '2026-05-14', 3, 'Manuel test yillik izin', 'Bekliyor'
FROM personeller p
WHERE p.sicil_no = 'P1001'
  AND NOT EXISTS (
    SELECT 1
    FROM izin_talepleri i
    WHERE i.personel_id = p.id
      AND i.baslangic_tarihi = '2026-05-12'
      AND i.bitis_tarihi = '2026-05-14'
  );

INSERT INTO izin_talepleri (
  personel_id, izin_turu_id, baslangic_tarihi, bitis_tarihi, gun_sayisi, aciklama, durum
)
SELECT p.id, 2, '2026-05-20', '2026-05-20', 1, 'Manuel test mazeret izin', 'Bekliyor'
FROM personeller p
WHERE p.sicil_no = 'P1002'
  AND NOT EXISTS (
    SELECT 1
    FROM izin_talepleri i
    WHERE i.personel_id = p.id
      AND i.baslangic_tarihi = '2026-05-20'
      AND i.bitis_tarihi = '2026-05-20'
  );

-- 5) 1 icra takibi
INSERT INTO icra_takipleri (personel_id, dosya_no, kalan_borc, aylik_kesinti_orani, aktif_mi)
SELECT p.id, 'ICRA-2026-0001', 85000, 25, 1
FROM personeller p
WHERE p.sicil_no = 'P1004'
  AND NOT EXISTS (
    SELECT 1 FROM icra_takipleri it WHERE it.personel_id = p.id AND it.aktif_mi = 1
  );

-- 6) 1 devreden kesinti kaydi
INSERT INTO bordro_devreden_kesintiler (
  personel_id, kaynak_bordro_id, donem_yil, donem_ay, tutar, sebep, durum
)
SELECT p.id, NULL, 2026, 3, 1250, 'Manuel test devreden kesinti', 'Acik'
FROM personeller p
WHERE p.sicil_no = 'P1004'
  AND NOT EXISTS (
    SELECT 1
    FROM bordro_devreden_kesintiler b
    WHERE b.personel_id = p.id
      AND b.donem_yil = 2026
      AND b.donem_ay = 3
      AND b.sebep = 'Manuel test devreden kesinti'
  );

COMMIT;
