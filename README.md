# İK Bordro Otomasyonu

Personel yönetimi, departman yönetimi, izin süreçleri, puantaj işlemleri ve bordro hesaplamalarını yönetmek amacıyla geliştirilen web tabanlı İnsan Kaynakları ve Bordro otomasyon sistemi.

---

## Proje Özeti

Bu proje kurum içindeki insan kaynakları süreçlerini dijitalleştirmek amacıyla geliştirilmiştir.

Sistem aşağıdaki süreçleri destekler:

- Kullanıcı girişi ve oturum yönetimi
- JWT tabanlı güvenli kimlik doğrulama
- Rol bazlı yetkilendirme
- Personel yönetimi
- Departman yönetimi
- Pozisyon yönetimi
- İzin talebi ve izin onay süreçleri
- Puantaj işlemleri
- Bordro hesaplama
- PDF bordro çıktısı
- SGK ve aylık rapor üretimi

---

## Kullanılan Teknolojiler

### Backend

- Node.js
- Express.js
- SQLite
- JWT
- bcryptjs
- dotenv

### Frontend

- HTML5
- CSS3
- JavaScript

### Güvenlik

- JWT Authentication
- Password Hashing (bcrypt)
- Role Based Access Control (RBAC)
- Session Management
- Protected API Endpoints

---

## Kullanıcı Rolleri

| Rol | Yetki |
|------|--------|
| Yönetici | Tüm işlemler |
| İK Personeli | Personel, departman, izin işlemleri |
| Bordro Uzmanı | Bordro ve puantaj işlemleri |
| Personel | Self servis işlemleri |

---

## Proje Yapısı

```txt
ik-bordro-otomasyonu
│
├── docs
│   ├── postman_collection.json
│   ├── test-checklist.md
│   └── screenshots
│
├── public
│   ├── css
│   ├── js
│   └── index.html
│
├── src
│   │
│   ├── config
│   │   ├── db.js
│   │   └── jwtSecret.js
│   │
│   ├── controllers
│   │
│   ├── middleware
│   │
│   └── routes
│
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── server.js
│
└── database.sqlite
```

---

## Kurulum

### Projeyi klonla

```bash
git clone REPO_LINK
```

Proje klasörüne gir:

```bash
cd ik-bordro-otomasyonu
```

Bağımlılıkları yükle:

```bash
npm install
```

`.env` oluştur:

```env
PORT=3000
JWT_SECRET=guclu_secret_key
JWT_EXPIRES_IN=8h
NODE_ENV=development
```

Projeyi başlat:

```bash
npm start
```

Tarayıcıdan aç:

```txt
http://localhost:3000
```

---

## API Endpointleri

### Authentication

| Method | Endpoint |
|----------|-----------|
| POST | /auth/login |

---

### Personeller

| Method | Endpoint |
|----------|-----------|
| GET | /personeller |
| GET | /personeller/:id |
| POST | /personeller |
| PUT | /personeller/:id |
| DELETE | /personeller/:id |

---

### Departmanlar

| Method | Endpoint |
|----------|-----------|
| GET | /departmanlar |
| POST | /departmanlar |
| PUT | /departmanlar/:id |
| DELETE | /departmanlar/:id |

---

### Pozisyonlar

| Method | Endpoint |
|----------|-----------|
| GET | /pozisyonlar |
| POST | /pozisyonlar |
| PUT | /pozisyonlar/:id |
| DELETE | /pozisyonlar/:id |

---

### İzinler

| Method | Endpoint |
|----------|-----------|
| GET | /izinler |
| POST | /izinler |
| GET | /izinler/bekleyen |
| PUT | /izinler/onayla/:id |
| PUT | /izinler/reddet/:id |

---

### Puantajlar

| Method | Endpoint |
|----------|-----------|
| GET | /puantajlar |
| POST | /puantajlar |
| PUT | /puantajlar/:id |
| DELETE | /puantajlar/:id |

---

### Bordrolar

| Method | Endpoint |
|----------|-----------|
| GET | /bordrolar |
| POST | /bordrolar |
| GET | /bordrolar/:id/pdf |
| POST | /bordrolar/:id/lock |
| POST | /bordrolar/:id/correct |

---

## Güvenlik Özellikleri

- JWT tabanlı oturum sistemi
- bcrypt ile şifre hashleme
- Role-based API koruması
- Session tabanlı oturum yönetimi
- Parametreli SQL sorguları
- Middleware tabanlı erişim kontrolü

---

## Ekran Görüntüleri

### Login

![Login](docs/screenshots/login.png)

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Personeller

![Personeller](docs/screenshots/personeller.png)

### İzinler

![İzinler](docs/screenshots/izinler.png)

### Bordrolar

![Bordrolar](docs/screenshots/bordrolar.png)

---

## Geliştirici

Hatice Kocatürk

LinkedIn:

www.linkedin.com/in/hatice-kocatürk-94b311288

GitHub:

https://github.com/haticekctrk02

Email:

kocaturkhatice690@gmail.com

---

## Sürüm

v1.0.0