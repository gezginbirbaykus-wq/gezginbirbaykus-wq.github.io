# 🏗️ Clean Architecture Refactoring

Bu proje **Clean Architecture** ve **SOLID** prensiplerine göre yeniden yapılandırılmıştır.

## 📁 Yeni Klasör Yapısı

```
js/
├── domain/                    # Domain Layer (Business Logic)
│   ├── entities/              # Varlıklar
│   │   ├── Ulke.js
│   │   ├── Il.js
│   │   ├── Ilce.js
│   │   └── HaritaEslesme.js
│   ├── repositories/          # Repository Interface'leri
│   │   ├── IUlkeRepository.js
│   │   ├── IIlRepository.js
│   │   ├── IIlceRepository.js
│   │   └── IHaritaRepository.js
│   └── usecases/              # Use Cases (İş Mantığı)
│       ├── ulke/
│       │   ├── GetAllUlkeler.js
│       │   ├── GetUlkeById.js
│       │   ├── CreateUlke.js
│       │   ├── UpdateUlke.js
│       │   └── DeleteUlke.js
│       ├── il/
│       │   ├── GetAllIller.js
│       │   ├── GetIlById.js
│       │   ├── GetIllerByUlkeId.js
│       │   ├── CreateIl.js
│       │   ├── UpdateIl.js
│       │   └── DeleteIl.js
│       ├── ilce/
│       │   ├── GetAllIlceler.js
│       │   ├── GetIlceById.js
│       │   ├── GetIlcelerByIlId.js
│       │   ├── CreateIlce.js
│       │   ├── UpdateIlce.js
│       │   └── DeleteIlce.js
│       └── harita/
│           ├── GetHaritaEslesme.js
│           └── SaveHaritaEslesme.js
│
├── data/                      # Data Layer (Repository Implementations)
│   └── repositories/
│       ├── FirebaseUlkeRepository.js
│       ├── FirebaseIlRepository.js
│       ├── FirebaseIlceRepository.js
│       └── FirebaseHaritaRepository.js
│
├── infrastructure/            # Infrastructure Layer
│   └── DIContainer.js         # Dependency Injection Container
│
├── db/                        # CRUD Layer (Refactored)
│   ├── ulkeler.js            # ✓ Clean Architecture kullanıyor
│   ├── iller.js              # ✓ Clean Architecture kullanıyor
│   ├── ilceler.js            # ✓ Clean Architecture kullanıyor
│   └── harita.js             # ✓ Clean Architecture kullanıyor
│
├── firestore.js              # ✓ Clean Architecture kullanıyor
└── ... (diğer dosyalar)
```

## 🎯 SOLID Prensipleri

### 1. **Single Responsibility Principle (SRP)**
- Her Use Case tek bir işten sorumlu
- `GetAllUlkeler` sadece ülkeleri getirir
- `DeleteUlke` sadece silme işlemi yapar

### 2. **Open/Closed Principle (OCP)**
- Repository interface'leri değişime kapalı, genişlemeye açık
- Firebase yerine başka database kullanmak isterseniz, sadece yeni Repository implementasyonu yazmanız yeterli

### 3. **Liskov Substitution Principle (LSP)**
- `FirebaseUlkeRepository`, `IUlkeRepository` interface'ini implement eder
- Interface yerine her implementation kullanılabilir

### 4. **Interface Segregation Principle (ISP)**
- Repository'ler sadece ihtiyaç duydukları metodları içerir
- Fat interface yerine minimal interface'ler

### 5. **Dependency Inversion Principle (DIP)**
- Use Case'ler concrete class'lara değil, interface'lere bağımlı
- `DeleteUlke` → `IUlkeRepository` interface'ine bağımlı (Firebase'e değil)

## 🔄 Refactor Edilen Dosyalar

### ✅ Tamamlanan (5 adet):
- `js/firestore.js` - Ana okuma servisi (tüm koleksiyonlar)
- `js/db/ulkeler.js` - Ülke CRUD
- `js/db/iller.js` - İl CRUD
- `js/db/ilceler.js` - İlçe CRUD
- `js/db/harita.js` - Harita eşleşme CRUD

### 🎯 Yeni Özellikler:

#### Business Rules (Use Case'lerde):
- **Ülke silinirken:** İlleri var mı kontrol edilir
- **İl silinirken:** İlçeleri var mı kontrol edilir
- **İl oluştururken:** Ülke var mı kontrol edilir
- **İlçe oluştururken:** İl var mı kontrol edilir
- **Harita eşleştirirken:** İlçe var mı kontrol edilir

#### Validation (Entity'lerde):
- Ülke adı boş olamaz (max 100 karakter)
- İl plaka kodu 1-999 arası olmalı
- İlçe puanı 0-5 arası olmalı
- Harita shapeId ve ilceId boş olamaz

## 🚀 Kullanım Örneği

### Eski Yöntem:
```javascript
import { db } from './firebase-config.js';
import { collection, getDocs } from 'firebase/firestore';

const snap = await getDocs(collection(db, 'ulkeler'));
const ulkeler = snap.docs.map(d => ({ id: d.id, ...d.data() }));
```

### Yeni Yöntem (Clean Architecture):
```javascript
import { getContainer } from './infrastructure/DIContainer.js';

const container = getContainer();
const ulkeler = await container.ulke.getAll().execute();
```

### Admin CRUD:
```javascript
// Ülke oluştur
await container.ulke.create().execute({ 
  ad: 'Türkiye', 
  fotograf: 'url' 
});

// İl oluştur (ülke kontrolü otomatik)
await container.il.create().execute({ 
  ad: 'İstanbul', 
  ulkeId: 'ulke123',
  plaka: 34 
});

// Ülke sil (iller varsa hata verir)
try {
  await container.ulke.delete().execute('ulke123');
} catch (error) {
  console.log(error.message); // "Bu ülkeye bağlı 81 il var..."
}
```

## 🧪 Test

Sunucuyu başlatın:
```bash
python -m http.server 8080
```

Tarayıcıda açın:
```
http://localhost:8080
```

Admin paneli:
```
http://localhost:8080/admin.html
```

## 📊 Faydaları

1. **Testable**: Her katman bağımsız test edilebilir
2. **Maintainable**: Kod daha düzenli ve anlaşılır
3. **Scalable**: Yeni özellikler kolayca eklenebilir
4. **Flexible**: Firebase yerine başka DB kullanımı kolay
5. **Business Logic**: İş kuralları Domain katmanında merkezi

## 🔐 Backward Compatibility

Eski API'ler korundu. Mevcut kod **hiç değişiklik olmadan** çalışmaya devam ediyor:

```javascript
// Bu fonksiyonlar hala çalışıyor
import { getUlkeler, getIller, getIlceler } from './firestore.js';

const ulkeler = await getUlkeler();
```

Fark: Artık arkada Clean Architecture kullanıyor! 🎉

## 👨‍💻 Geliştirici: Kiro AI

**Tarih:** 2026
**Prensip:** Clean Architecture + SOLID + DDD (Domain-Driven Design)
