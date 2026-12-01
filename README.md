# Gezginbirbaykus

Dünyanın her ilçesini gezmek isteyen bir baykuş. Türkiye ve Sırbistan ilçelerini interaktif haritayla gösteren kişisel gezi sitesi.

**Canlı site:** https://gezginbirbaykus-wq.github.io/

---

## Teknoloji

- **Frontend:** Vanilla JS (ES modules), HTML, CSS
- **Harita:** Leaflet.js + GeoJSON
- **Veritabanı:** Firebase Firestore
- **Fotoğraf:** Cloudinary
- **Hosting:** GitHub Pages

---

## Yerel Geliştirme

Proje statik dosyalardan oluşuyor, build adımı yok. Basit bir HTTP sunucusu yeterli:

```bash
# Python ile
python -m http.server 8080

# Node ile (npx)
npx serve .
```

Sonra tarayıcıda `http://localhost:8080` aç.

> ⚠️ Dosyayı doğrudan `file://` ile açma — ES module import'ları CORS hatası verir.

---

## Klasör Yapısı

```
├── index.html          Ana sayfa (harita + accordion)
├── il.html             İl detay sayfası
├── ilce.html           İlçe detay sayfası
├── ulke.html           Ülke detay sayfası
├── admin.html          Admin paneli (giriş gerektirir)
├── assets/
│   ├── ilce.geojson    Türkiye ilçe sınırları (GeoJSON)
│   ├── il.geojson      Türkiye il sınırları (GeoJSON)
│   ├── srbija-opstine.geojson   Sırbistan belediye sınırları
│   └── srbija-okruzi.geojson    Sırbistan okrug sınırları
├── css/
│   └── style.css
├── js/
│   ├── firebase-config.js
│   ├── theme.js
│   ├── accordion.js        Ana sayfa accordion + arama
│   ├── harita-tr.js        Türkiye harita render
│   ├── harita-srb.js       Sırbistan harita render
│   ├── domain/             Entity + Use Case katmanı
│   ├── data/               Repository implementasyonları (Firebase)
│   ├── infrastructure/     DI Container
│   ├── pages/              Sayfa bazlı JS (il, ilce, ulke)
│   └── admin/              Admin paneli modülleri
├── tests/                  Unit testler (Node test runner)
├── firestore.rules         Firestore güvenlik kuralları
└── package.json
```

---

## Admin Paneli

`/admin.html` — Firebase Auth ile giriş gerektirir. Sadece yetkili hesap erişebilir.

**Özellikler:**
- Ülke / il / ilçe ekle, düzenle, sil
- Türkiye ve Sırbistan haritasında ilçe boyama
- Fotoğraf yükleme (Cloudinary)

---

## Testler

```bash
npm test
# veya
node --test "tests/**/*.test.js"
```

---

## Deploy

`main` branch'e push yapıldığında GitHub Pages otomatik deploy eder. Özel build adımı yok.

Firestore kurallarını güncellemek için:
1. `firestore.rules` dosyasını düzenle
2. Firebase Console → Firestore → Rules → yapıştır → Publish

---

## Teknik Dokümantasyon

- [`docs/CLEAN_ARCHITECTURE.md`](docs/CLEAN_ARCHITECTURE.md) — Mimari kararlar
- [`docs/KURULUM.md`](docs/KURULUM.md) — Firebase kurulum adımları
