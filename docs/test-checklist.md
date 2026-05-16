# IK Bordro Otomasyonu Test Checklist

## 1. Login ve Yetki
- [ ] `POST /auth/login` ile admin girişi başarılı.
- [ ] Token olmadan `GET /personeller` isteği 401 dönüyor.
- [ ] Yetkisiz rol ile `POST /bordrolar/:id/lock` isteği 403 dönüyor.

## 2. Personel ve Görev Geçmişi
- [ ] Yeni personel oluşturulunca `personel_gorev_gecmisi` kaydı açılıyor.
- [ ] Personel departman/pozisyon güncellemesinde eski kayıt kapanıp yeni kayıt açılıyor.
- [ ] `GET /personeller/:id/gorev-gecmisi` doğru sıralı kayıtları dönüyor.

## 3. İzin ve Hiyerarşik Onay
- [ ] `POST /izinler` talep oluşturuyor (durum: Bekliyor).
- [ ] Personel rolü kendi izin talebini oluşturabiliyor.
- [ ] İlk onay adımı yanlış rolde 403 dönüyor.
- [ ] Yönetici rolü izin reddinde sıra dışı adımı override edebiliyor.
- [ ] Doğru rolde ilk onay sonrası talep kapanmıyor, bir sonraki adımı bekliyor.
- [ ] Son adım onayı sonrası durum `Onaylandi` oluyor.
- [ ] Onaylı yıllık izin sonrası `GET /izinler/bakiye/:personel_id/:yil` kalan gün düşüyor.
- [ ] Onaylı izin ilgili puantajda `izinli_gun` alanına yansıyor.

### Test Senaryosu
1. Bir personel için yıllık izin talebi oluştur.
2. Talebi, sıradaki adım rolü dışındaki bir kullanıcıyla reddetmeyi dene.
3. Aynı talebi Yönetici rolüyle reddet ve `Reddedildi` sonucunu doğrula.
4. Yeni bir izin talebi oluştur ve onay akışında adımları sırayla ilerlet.
5. Son adım tamamlandığında durumun `Onaylandi` olduğunu ve bakiye/puantaj güncellemelerinin işlendiğini kontrol et.

## 4. Bordro Hesaplama Kuralları
- [ ] Bordro oluşturma sonrası `versiyon_no` artıyor.
- [ ] SGK kesintisi SGK tavanını aşmıyor.
- [ ] Vergi hesabı kümülatif matrahla çalışıyor (yıl içinde artan oran test edilir).
- [ ] İcra kesintisi netin %25 limitini aşmıyor.
- [ ] Net maaş 0 altına düşmüyor.
- [ ] Aşan kesintiler `bordro_devreden_kesintiler` tablosuna yazılıyor.

## 5. Düzeltme ve Kilit
- [ ] `POST /bordrolar/:id/lock` bordroyu `Kilitli` yapıyor.
- [ ] Bordro kilitleme ekranı yalnızca Yönetici rolünde görünüyor.
- [ ] Kilitli bordro için normal hesaplama 409 dönüyor.
- [ ] `POST /bordrolar/:id/correct` yeni versiyon oluşturuyor.
- [ ] Bordro düzeltme ekranı yalnızca Yönetici rolünde görünüyor.
- [ ] Düzeltme sonrası `bordro_duzeltme_loglari` kaydı oluşuyor.

## 6. Raporlar
- [ ] `GET /bordrolar/:id/pdf` kişi bazlı bordro PDF üretiyor.
- [ ] PDF içinde Türkçe karakterler doğru görünüyor.
- [ ] PDF üretimi Windows dışı ortamlarda da Unicode font bulabiliyor.
- [ ] `GET /bordrolar/rapor/aylik-ozet/pdf?yil=2026&ay=4` rapor üretiyor.
- [ ] `GET /bordrolar/rapor/sgk-yillik/pdf?yil=2026` rapor üretiyor.

### Test Senaryosu
1. Herhangi bir bordro için PDF indir.
2. Başlık ve tablo alanlarında `İ, ı, ş, ğ, ç, ö, ü` karakterlerinin doğru göründüğünü doğrula.
3. Aylık özet PDF’sini indirip satır düzeninin bozulmadığını kontrol et.
4. Yıllık SGK PDF’sini indirip personel bazlı toplamların okunabilir olduğunu doğrula.

## 7. Frontend Akışı
- [ ] Personel, izin, puantaj, bordro ekranları görünür ve form submit çalışır.
- [ ] Bordro listesi PDF butonu token ile dosya indirebiliyor.
- [ ] İzin bakiye sorgu formu ve görev geçmişi sorgu formu sonuç döndürüyor.

## 8. Yönetim Ekranları
- [ ] Yönetici ve İK Personeli için Departman ekranı görünüyor.
- [ ] Yönetici ve İK Personeli için Pozisyon ekranı görünüyor.
- [ ] Departman ekleme, güncelleme ve silme çalışıyor.
- [ ] Pozisyon ekleme, güncelleme ve silme çalışıyor.
- [ ] Bordro Uzmanı personel ve referans yönetim ekranlarını görmüyor.
- [ ] Personel rolü personel/bordro yönetim ekranlarını görmüyor.
