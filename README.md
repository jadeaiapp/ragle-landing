# Ragle — konsept landing page

Maltepe Bağlarbaşı’ndaki **Ragle Oto Cam Filmi ve Araç Kaplama uygulama merkezi** için
hazırlanmış, tek sayfalık, dönüşüm odaklı bir **bağımsız konsept çalışmadır.**

> ⚠️ **Bu site Ragle’ın resmî web sitesi değildir.** İşletmeden izin alınmadan, bir tasarım ve
> satış önerisi olarak hazırlanmıştır. Arama motorlarına kapalıdır ve işletme adına yapısal veri
> yayınlamaz.

**Canlı demo:** https://jadeaiapp.github.io/ragle-landing/

---

## Neden bu sayfa var?

Ragle’ın Google İşletme Profili **5,0 puan / 195 değerlendirme** taşıyor ancak profilinde
**web sitesi alanı boş** — panelde bağlantı yerine “Web sitesi ekleyin” görünüyor
(bkz. [RESEARCH.md](./RESEARCH.md)). Google Haritalar’dan veya Instagram’dan gelen bir kullanıcı,
hizmetleri karşılaştırıp araç bilgisini iletebileceği bir sayfa bulamıyor; her talep sıfırdan
telefon konuşmasıyla başlıyor.

Bu sayfa tam olarak o boşluğu hedefler:

```
Google / Instagram → landing page → ihtiyaç seçimi → güven (Google yorumları)
                   → araç bilgileri → hazır WhatsApp fiyat talebi
```

---

## Öne çıkan özellikler

| | |
| --- | --- |
| **İhtiyaç seçici** | “Aracınız için ne istiyorsunuz?” → doğrulanmış uygulamalardan öneri → forma otomatik aktarım |
| **Ragle Çekişi** | İmza etkileşim: ragleyi sürükledikçe hava dışarı itilir, film cama oturur, bitiş çizgisi hizalanır. Fare, dokunma **ve klavye** ile çalışır |
| **Araç bölge şeması** | Uygulanacak bölgeyi araç şeması üzerinden veya onay kutularıyla seçme |
| **Canlı mesaj önizlemesi** | Gönderilecek WhatsApp mesajı, gönderilmeden önce ekranda görünür |
| **Backend yok** | Form hiçbir sunucuya veri göndermez; mesaj tarayıcıda üretilir |
| **Tek içerik kaynağı** | Tüm işletme verisi `src/content/business.ts` içinde, `verified` etiketleriyle |
| **147 otomatik kontrol** | İçerik tutarlılığı, E2E, erişilebilirlik ve responsive testleri |

---

## Teknoloji

- **Astro 5** — statik çıktı, varsayılan olarak sıfır framework JS
- **TypeScript** — `astro check` ile tip denetimi
- **El yazımı CSS** — jeton katmanı (`src/styles/tokens.css`), CSS framework yok
- **Playwright** — E2E, erişilebilirlik ve ekran görüntüsü testleri
- Toplam istemci JS: **~6 KB** (gzip). Harici script, CDN veya analytics **yok**.
- Yazı tipleri yerel barındırılır (**82 KB**, 6 dosya, alt kümelenmiş woff2)

---

## Proje yapısı

```
ragle-landing/
├─ src/
│  ├─ content/business.ts      ← TÜM işletme verisi (tek kaynak, verified etiketli)
│  ├─ components/              ← 14 Astro bileşeni
│  ├─ layouts/Base.astro       ← <head>, noindex, OG, font ön yüklemeleri
│  ├─ scripts/form-bridge.ts   ← kart/öneri → form köprüsü
│  ├─ styles/                  ← tokens.css · base.css
│  ├─ fonts/                   ← yerel woff2 + üretilmiş fonts.css
│  └─ pages/index.astro
├─ tests/
│  ├─ content.test.mjs         ← içerik tutarlılığı & iddia denetimi
│  ├─ e2e.test.mjs             ← kullanıcı akışları
│  ├─ a11y.test.mjs            ← WCAG AA kontrast, etiketler, yer imleri
│  ├─ screenshots.mjs          ← 7 genişlikte ekran görüntüsü + taşma kontrolü
│  └─ run-all.mjs
├─ scripts/fetch-fonts.mjs     ← Google Fonts woff2 indirici (SIL OFL)
├─ public/robots.txt · favicon.svg
├─ .github/workflows/deploy.yml
├─ RESEARCH.md                 ← Google doğrulama raporu
└─ README.md
```

---

## Komutlar

```bash
npm install

npm run dev        # geliştirme sunucusu
npm run build      # astro check + statik derleme
npm run preview    # dist/ önizleme

npm test           # tüm test paketleri (yerel dist üzerinde)
npm run test:content
npm run test:e2e
npm run test:a11y
npm run shots      # screenshots/ klasörüne 7 genişlikte kare

npm run fonts      # yazı tiplerini yeniden indir (alt kümelenmiş)
```

Canlı siteye karşı test:

```bash
node tests/e2e.test.mjs  --url=https://jadeaiapp.github.io/ragle-landing/
node tests/a11y.test.mjs --url=https://jadeaiapp.github.io/ragle-landing/
node tests/screenshots.mjs --url=https://jadeaiapp.github.io/ragle-landing/
```

---

## İçeriği güncellemek

Sitedeki her işletme bilgisi `src/content/business.ts` içinden yönetilir:
işletme adı, puan, yorum sayısı, araştırma tarihi, telefon, WhatsApp, adres, çalışma saatleri,
hizmetler, sosyal medya, Google Maps bağlantısı, müşteri yorumları, form seçenekleri, WhatsApp
mesaj şablonu ve görsel notları.

Doğrulanmamış alanlar `verified: false` ile işaretlenir ve **arayüzde gösterilmez.**

```ts
// Doğrulandı → sitede görünür
phoneDisplay: g('0546 458 15 10')

// Doğrulanamadı → sitede GÖSTERİLMEZ
website: unverified('', 'Google İşletme Profili\'nde web sitesi bağlantısı yok.')
```

`npm run test:content` bu kuralı her derlemede denetler: puan/yorum sayısı çelişkisi, uydurma
fiyat/garanti/yüzde iddiası, izinsiz harici alan adı veya yayına sızmış doğrulanmamış hizmet
varsa derleme başarısız olur.

---

# Yayın modları

## 🟠 Demo modu (şu anki durum)

| | |
| --- | --- |
| Arama motorları | `noindex, nofollow, noarchive, nosnippet, noimageindex` + `robots.txt` ile tam engel |
| Yapısal veri | **Kapalı** — LocalBusiness / AutoRepair JSON-LD yayınlanmaz |
| Başlık | “… — Konsept Site (resmî site değildir)” |
| Open Graph | Bağımsız konsept çalışma olduğunu belirtir |
| Sayfa üstü | Kapatılamaz konsept şeridi |
| Footer | Konsept açıklaması + veri kaynağı künyesi |
| Görseller | Yalnızca bu proje için üretilmiş özgün SVG’ler; konsept etiketi taşır |
| Adres | https://jadeaiapp.github.io/ragle-landing/ |

## 🟢 Resmî yayın modu

Ragle projeyi kabul ederse, sırasıyla:

1. **İşletme adı** yazılı olarak doğrulanır.
2. **Telefon ve WhatsApp** teyit edilir (WhatsApp hattının aktif olduğu dâhil — bkz. RESEARCH §7).
3. **Adres ve çalışma saatleri** teyit edilir.
4. **Logo ve marka renkleri** işletmeden alınır; konsept marka işareti değiştirilir.
5. **Gerçek uygulama fotoğrafları** için yazılı izin alınır; konsept görseller değiştirilir.
6. **Kullanılacak müşteri yorumları** işletmeye gösterilir ve onaylanır.
7. **Domain Ragle adına** satın alınır.
8. **Google profilindeki web sitesi alanı** yeni adresle güncellenir.
9. **Konsept şeridi kaldırılır** (`ConceptRibbon`, `SiteHeader` içindeki `KONSEPT` rozeti,
   footer açıklaması, `demo.*` metinleri).
10. `index, follow` açılır — `src/layouts/Base.astro` içindeki robots meta etiketleri ve
    `public/robots.txt` güncellenir.
11. **Güncel LocalBusiness schema** eklenir (yalnızca teyit edilmiş verilerle).
12. **Analytics ve dönüşüm olayları** kurulur (WhatsApp tıklaması, form gönderimi, telefon).
13. **Search Console** bağlantısı kurulur ve sitemap gönderilir.
14. **KVKK aydınlatma metni ve gizlilik politikası** eklenir.
15. **Gerçek domain üzerinde son test** çalıştırılır:
    `node tests/run-all.mjs --url=https://<gerçek-domain>/`

Kök alan adına taşırken alt dizin yapılandırması kaldırılır:

```bash
BASE_PATH=/ npm run build
```

---

## Yayın (GitHub Pages)

`main` dalına yapılan her push, `.github/workflows/deploy.yml` iş akışını tetikler:
`npm ci` → `npm run build` → `dist/` GitHub Pages’e yüklenir.

Alt dizin (`/ragle-landing`) `astro.config.mjs` içindeki `base` ile yapılandırılır ve
`tests/lib/serve.mjs` testleri de aynı alt dizin altında sunarak yol hatalarını yakalar.

---

## Erişilebilirlik ve performans

- WCAG AA kontrast — 329 metin öğesinin tamamı otomatik olarak denetlenir
- Tüm form alanlarında etiket, açıklayıcı hata mesajı ve `aria-describedby`
- İmza etkileşim gerçek bir `range` girdisiyle klavyeye açık; durumu `role="status"` ile bildirilir
- `prefers-reduced-motion` desteği — azaltılmış harekette hiçbir süregelen animasyon çalışmaz
- Dokunmatik cihazlarda tüm hedefler ≥ 44 px
- 360 / 390 / 430 / 768 / 1024 / 1440 / 1920 px’te yatay taşma yok, ana CTA ilk ekranda
- Production derlemesinde sıfır konsol hatası/uyarısı
- Harici kaynak yok: font, script, görsel ve stiller tamamen yerel

---

## Lisans ve haklar

Kod ve özgün görseller bu konsept çalışma için üretilmiştir.
**“Ragle Oto Cam Filmi ve Araç Kaplama uygulama merkezi”** adı, işletmeye ait Google verileri ve
müşteri yorumları ilgili işletmeye ve yorum sahiplerine aittir; bu depoda yalnızca bir öneri
sunmak amacıyla, kaynağı belirtilerek kullanılmıştır. İşletmenin talebi hâlinde kaldırılır.

Yazı tipleri: Archivo, Onest, Spline Sans Mono — SIL Open Font License 1.1.
