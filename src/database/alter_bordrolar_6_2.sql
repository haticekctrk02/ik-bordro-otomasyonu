
ALTER TABLE bordrolar ADD COLUMN fazla_mesai_tutari REAL;
ALTER TABLE bordrolar ADD COLUMN hafta_sonu_mesai_tutari REAL;
ALTER TABLE bordrolar ADD COLUMN prim_tutari REAL;
ALTER TABLE bordrolar ADD COLUMN toplam_brut_kazanc REAL;

ALTER TABLE bordrolar ADD COLUMN sgk_kesintisi REAL;
ALTER TABLE bordrolar ADD COLUMN gelir_vergisi REAL;
ALTER TABLE bordrolar ADD COLUMN damga_vergisi REAL;
ALTER TABLE bordrolar ADD COLUMN icra_kesintisi REAL;
ALTER TABLE bordrolar ADD COLUMN toplam_kesinti REAL;
ALTER TABLE bordrolar ADD COLUMN net_maas REAL;
ALTER TABLE bordrolar ADD COLUMN bordro_durumu TEXT;