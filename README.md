# Usta Berber — Berber Salonu Yönetim Sistemi

Kadıköy'deki bir berber salonu için tam kapsamlı, **çok platformlu** (Web + PWA olarak Android/iOS/Windows) randevu ve işletme yönetim sistemi.

> Bu proje, GitHub'daki açık kaynak randevu/berber sistemlerinin (NexCal, barberos-os, SanoHairCut, salon-booking projeleri) ortak mimari desenlerinden esinlenilerek sıfırdan kodlanmıştır. Aşağıdaki [Kaynak Projeler](#kaynak-projeler) bölümüne bakın.

---

## Özellikler

### Müşteri Tarafı (Public Site)
- **Ana sayfa** — hero, hizmet önizleme, ekip tanıtımı, portföy galerisi, müşteri yorumları
- **Hizmetler & fiyat listesi** — hizmet × berber matrisi ile kim ne yapıyor
- **Portföy** — masonry galeri, berber bazlı etiketler
- **Konum** — OpenStreetMap gömülü harita, yol tarifi, çalışma saatleri, WhatsApp/Instagram/telefon
- **Online randevu** — 4 adımlı sihirbaz: hizmet → berber → tarih/saat → onay
  - Müsait slotlar, berberin haftalık programı + **izin günleri** + hizmet süresi + mevcut randevulara göre **dinamik hesaplanır**
  - Çakışma (race condition) koruması: slot, kayıt anında yeniden doğrulanır
  - Geçmiş tarihe ve kapalı güne randevu alınamaz
- **Müşteri hesabı** — yaklaşan/geçmiş randevular, tek tıkla iptal, harcama istatistikleri
- **Yeniden al** — geçmiş randevu, aynı hizmet ve berber seçili olarak tekrar alınır
- **Bekleme listesi** — dolu gün için sıraya girilir; iptal olunca veya izin kalkınca uygulama içi bildirim gelir (yer ayrılmaz, ilk alan kazanır)
- **Sadakat kartı** — sahibin ayarladığı kadar ziyarette bir, sonraki randevuda yüzde indirim (varsayılan kapalı)
- **Puan & yorum** — tamamlanan randevulardan sonra 1–5 yıldız + yazılı değerlendirme
  (randevu başına bir kez, DB seviyesinde `@unique` güvencesi)
- **Bildirimler** — müşteri kendi bildirimlerini (durum değişikliği vb.) hesabında görür

### İşletme Sahibi Paneli (`/panel`, yalnızca OWNER)
- **Dashboard** — bugünkü program, aylık ciro, randevu/müşteri/berber sayıları, ayın popüler hizmetleri (grafik)
- **Bildirim merkezi** — zil ikonu + okunmamış sayacı; yeni randevu, iptal ve yeni yorumlar anında düşer
- **Randevu yönetimi** — tarih bazlı gruplama, berber/durum/arama filtreleri, durum değiştirme (Tamamlandı/İptal/Gelmedi), müşteri notu
- **Hizmet yönetimi** — CRUD + fiyat/süre (slot uzunluğunu otomatik etkiler), geçmiş randevusu olan hizmetler geçmişi korumak için pasifleştirilir
- **Çalışan yönetimi** — berber ekleme (otomatik kullanıcı hesabı), unvan, fotoğraf, **hizmet yetkileri**, **haftalık çalışma programı** (gün bazlı saat aralıkları), **izin günleri** (tam gün veya saat aralığı; izinli sürede online randevu kapanır)
- **Müşteri takibi (CRM)** — müşteri listesi ziyaret/harcama istatistikleriyle, detay: tüm randevu geçmişi + **çalışan notları** (örn. "saç derisi hassas")
- **Yorum moderasyonu** — tüm değerlendirmeler, berber bazlı ortalama puanlar, uygunsuz yorumu gizle/yayınla/sil
- **Portföy yönetimi** — hazır görsel seçici veya URL ile CRUD
- **Mağaza ayarları** — isim, slogan, adres, harita koordinatı, telefon, sosyal medya, çalışma saatleri

### Berber (Çalışan) Paneli
- Kendi dashboard'u (sadece kendi randevuları)
- Randevu durumlarını güncelleme, müşteri takip notları ekleme
- OWNER-only sayfalara erişim engellenir

### Teknik Özellikler
- **Rol bazlı auth** — `OWNER` / `EMPLOYEE` / `CUSTOMER`; bcrypt şifre hash'i + JWT (jose) httpOnly cookie oturumu
- **Müşteri takibi** — `CustomerNote` modeli ile çalışanlar arası bilgi paylaşımı
- **Uygulama içi bildirimler** — yeni randevu / iptal / durum değişikliği / yeni yorum olaylarında ilgili rollere otomatik düşer (60 sn'de bir tazelenen zil ikonu)
- **Açık/koyu tema** — tek tuşla geçiş, tercih localStorage'da saklanır, ilk yüklemede yanıp sönme yok
- **Çift rezervasyon koruması** — DB seviyesinde `@@unique([barberId, date, startTime])`
- **PWA** — manifest, service worker (offline önbellek), kurulabilir (Android/iOS/Windows)
- **Responsive** — mobil çekmece menü, masaüstü sidebar
- **Zod** ile tüm API girdi doğrulaması

---

## Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| Framework | **Next.js 16** (App Router, Turbopack) + React 19 |
| Dil | TypeScript (strict) |
| Stil | Tailwind CSS 4 + Radix UI tabanlı özel bileşenler |
| Veritabanı | **Prisma ORM** + SQLite (üretimde PostgreSQL'e tek satırla geçilebilir) |
| Auth | bcryptjs + jose (JWT), httpOnly cookie |
| Doğrulama | Zod |
| İkonlar | lucide-react |
| Bildirimler | sonner (toast) |
| Harita | OpenStreetMap embed (API anahtarı gerektirmez) |

## Proje Yapısı

```
usta-berber/
├── prisma/
│   ├── schema.prisma        # 11 tablolu şema
│   └── seed.ts              # gerçekçi demo verisi
├── public/
│   ├── img/                 # portföy/hero fotoğrafları
│   ├── icons/               # PWA ikonları
│   ├── manifest.json        # PWA manifest
│   └── sw.js                # service worker
├── scripts/
│   ├── smoke-test.sh        # 53 testlik uçtan uca otomatik test
│   ├── make-icons.py        # PWA ikon üreteci
│   └── download-images.js   # görsel indirme yardımcısı
└── src/
    ├── app/
    │   ├── page.tsx                # ana sayfa
    │   ├── hizmetler/ portfolyo/ konum/
    │   ├── randevu/                # rezervasyon sihirbazı
    │   ├── giris/ kayit/           # auth sayfaları
    │   ├── hesabim/                # müşteri paneli (randevular + değerlendirme + bildirim)
    │   ├── panel/                  # yönetim paneli (8 sayfa)
    │   └── api/                    # 19 REST endpoint
    ├── components/                 # UI + özellik bileşenleri
    └── lib/
        ├── auth.ts                 # oturum, rol koruması
        ├── slots.ts                # müsaitlik hesaplama motoru (izin günleri dahil)
        ├── notifications.ts        # bildirim üretimi
        ├── prisma.ts               # Prisma singleton
        └── utils.ts                # TR tarih/para formatlayıcıları
```

## Kurulum

```bash
npm install
npm run db:push     # şemayı SQLite'a uygula
npm run db:seed     # demo verisini yükle
npm run dev         # http://localhost:3000
```

### Demo Hesaplar (şifre: `123456`)

| Rol | E-posta |
|---|---|
| İşletme Sahibi | `sahip@ustaberber.com` |
| Berber | `mehmet@ustaberber.com` |
| Berber | `emre@ustaberber.com` |
| Berber | `serkan@ustaberber.com` |
| Müşteri | `burak@mail.com`, `ayse@mail.com`, ... |

### Otomatik Test

```bash
bash scripts/smoke-test.sh   # 53 kontrol: sayfalar, auth, yetki, randevu akışı, çift rezervasyon,
                              # yorum kuralları, izin günü × slot, bildirimler
```

---

## Çoklu Platform (Android / iOS / Windows / Web)

Uygulama **tek kod tabanı** ile 4 platformda çalışır:

### 1. Web (varsayılan)
Next.js sunucusu her yerde çalışır.

### 2. PWA — Android, iOS ve Windows (kod yazmadan)
`manifest.json` + `sw.js` hazır. Kullanıcılar:
- **Android (Chrome):** "Uygulamayı yükle" → ana ekranda ikon, tam ekran çalışır
- **iOS (Safari):** Paylaş → "Ana Ekrana Ekle"
- **Windows (Edge/Chrome):** Adres çubuğu → yükle ikonu → Başlat menüsünde çalışır

PWA kısayolları da tanımlı: ana ekrandan "Randevu Al" / "Randevularım"a tek dokunuş.

### 3. Capacitor — Google Play / App Store'a mağaza uygulaması

```bash
npm install @capacitor/core @capacitor/cli
npx cap init "Usta Berber" com.ustaberber.app --web-dir=out
# Next.js'i statik dışa aktar (veya sunucunuzu barındırıp url olarak verin)
npm run build        # server tabanlı çalıştırma için Capacitor'a sunucu URL'si verilir
npx cap add android
npx cap add ios
npx cap sync
npx cap open android   # Android Studio
npx cap open ios       # Xcode
```

> Not: Randevu sistemi sunucu tarafı (API + DB) içerdiğinden Capacitor'da `server.url` ile
> dağıtılmış Next.js adresinizi gösterin ya da statik dışa aktarma yerine
> sunuculu kurulum kullanın. Ayrıntılar: https://capacitorjs.com/docs/guides/nextjs

### 4. Tauri / Electron — Windows masaüstü uygulaması

```bash
# Tauri (Rust tabanlı, küçük boyutlu)
npm install -D @tauri-apps/cli
npx tauri init    # frontendDist: ../out, devUrl: http://localhost:3000
npx tauri build   # .exe / .msi üretir
```

Yaygın yaklaşım: masaüstü kabuğu (Tauri/Electron) web uygulamasını yükler;
sunucu tarafı Vercel/Docker'da çalışır.

---

## Veri Modeli (Özet)

```
User (OWNER|EMPLOYEE|CUSTOMER) ──1:1── Barber ──m:n── Service (BarberService)
                                    │
                                    ├── WorkingDay (gün bazlı program)
                                    ├── TimeOff (tarih bazlı izin: tam gün / saat aralığı)
                                    ├── Appointment (müşteri×berber×hizmet×tarih/slot)
                                    │     └── Review (1:1, randevu başına tek değerlendirme)
                                    ├── PortfolioItem
                                    └── Review (1-5 yıldız)
CustomerNote (müşteri takibi: yazar + müşteri + not)
Notification (kullanıcı bazlı uygulama içi bildirimler)
ShopSettings (tekil: adres, telefon, koordinat, saatler...)
```

## API Uçları

| Metot | Yol | Yetki | Açıklama |
|---|---|---|---|
| POST | `/api/auth/register` | — | Müşteri kaydı (oturum açar) |
| POST | `/api/auth/login` / `logout` | — | Giriş / çıkış |
| GET | `/api/auth/me` | — | Oturum sahibi |
| GET | `/api/services` | public/owner | Aktif/tüm hizmetler |
| POST/PATCH/DELETE | `/api/services[/:id]` | OWNER | Hizmet CRUD |
| GET | `/api/barbers` | public | Aktif berberler + program + puan |
| POST | `/api/barbers` | OWNER | Çalışan + hesap oluştur |
| PATCH/DELETE | `/api/barbers/:id` | OWNER | Güncelle / pasifleştir |
| GET | `/api/availability?barberId&serviceId&date` | public | Müsait slotlar |
| GET/POST | `/api/appointments` | oturum | Rol bazlı randevu listesi / randevu oluştur (çift rezervasyon korumalı, bildirim üretir) |
| PATCH | `/api/appointments/:id` | rol bazlı | Durum/not güncelle (durum değişince ilgili tarafa bildirim gider) |
| GET/POST | `/api/reviews` | public POST: oturum | Yorum listesi / tamamlanan randevuya değerlendirme (tek seferlik) |
| PATCH/DELETE | `/api/reviews/:id` | OWNER | Yorum gizle-yayınla / sil |
| GET/POST | `/api/timeoffs[?]` | OWNER | İzin günleri listesi / ekle (upsert) |
| DELETE | `/api/timeoffs/:id` | OWNER | İzin kaldır |
| GET | `/api/notifications` | oturum | Bildirimler + okunmamış sayısı |
| POST | `/api/notifications/read` | oturum | Bildirimi(leri) okundu işaretle |
| GET/POST | `/api/customers/:id/notes` | OWNER+EMPLOYEE | Müşteri takip notları |
| GET/POST/PATCH/DELETE | `/api/portfolio[/:id]` | public(GET)/OWNER | Portföy CRUD |
| GET/PATCH | `/api/settings` | public(GET)/OWNER | Mağaza ayarları |

## Üretime Geçiş Notları

1. **Veritabanı:** `schema.prisma` içindeki `provider` değerini `postgresql` yapıp `DATABASE_URL` verin — şema değişmez.
2. **Gizli anahtar:** `AUTH_SECRET` ortam değişkenini güçlü bir değerle belirleyin.
3. **HTTPS:** Oturum çerezleri üretimde otomatik `secure` olur.
4. Demo hesapların şifrelerini değiştirin veya silin.

## Kaynak Projeler

Bu sistemin mimarisinde incelenen GitHub projeleri:

| Proje | Teknoloji | Esinlenilen nokta |
|---|---|---|
| [ribato22/nexcal](https://github.com/ribato22/nexcal) | Next.js 16 + PostgreSQL | Randevu slot mimarisi, Next.js App Router yapısı |
| [dacq7/barberos-os](https://github.com/dacq7/barberos-os) | React + FastAPI | Berber SaaS özellik seti: komisyon, çalışan programı |
| [reuven-itzhakov/SanoHairCut](https://github.com/reuven-itzhakov/SanoHairCut) | Node/Express + React/Firebase | Kullanıcı → randevu → profil akışı |
| [migueltomazini/barbershop_scheduler](https://github.com/migueltomazini/barbershop_scheduler) | — | Müşteri/berber/admin üçlü rol modeli |
| [Capacitor](https://github.com/ionic-team/capacitor) | — | Web → iOS/Android/Electron paketleme stratejisi |

## Lisans

MIT
