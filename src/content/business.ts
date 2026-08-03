/**
 * MERKEZÎ İŞLETME İÇERİĞİ
 * ------------------------------------------------------------------
 * Bu dosya sitedeki TÜM işletme verisinin tek kaynağıdır.
 *
 * DOĞRULAMA KURALI
 *   verified: true   -> Yalnızca Google İşletme Profili / Google Maps kaydından
 *                       ya da Google CID'i ile kesin eşleşen resmî hesaptan alındı.
 *   verified: false  -> Doğrulanamadı. Bu alanlar kullanıcı arayüzünde GÖSTERİLMEZ.
 *
 * Google dışı dizinler (Yandex, Kaplaa, Armut, sahibinden, firma rehberleri,
 * cekici.biz, Aratsana, Hizmet Dükkanı, SEO dizinleri) veri kaynağı olarak
 * KULLANILMAMIŞTIR. Ayrıntı: RESEARCH.md
 */

export type SourceKind =
  | 'Google İşletme Profili'
  | 'Google Maps'
  | 'Google yorumları'
  | 'İşletmenin doğrulanmış resmî hesabı'
  | 'Konsept / özgün görsel'
  | 'Doğrulanmadı'

export interface Field<T> {
  value: T
  verified: boolean
  source: SourceKind
  note?: string
}

const g = <T,>(value: T, source: SourceKind = 'Google İşletme Profili', note?: string): Field<T> => ({
  value,
  verified: true,
  source,
  note,
})

const unverified = <T,>(value: T, note: string): Field<T> => ({
  value,
  verified: false,
  source: 'Doğrulanmadı',
  note,
})

/* ---------------------------------------------------------------- */
/* Araştırma künyesi                                                 */
/* ---------------------------------------------------------------- */

export const research = {
  /** Google verilerinin doğrudan Google Maps üzerinden çekildiği tarih */
  date: '3 Ağustos 2026',
  dateISO: '2026-08-03',
  /** Google Maps CID — işletmenin benzersiz Google kimliği */
  cid: '11577687314094547224',
  featureId: '0x14cac7587ba7a849:0xa0ac35455d26e118',
} as const

/* ---------------------------------------------------------------- */
/* Kimlik                                                            */
/* ---------------------------------------------------------------- */

export const identity = {
  /** Google İşletme Profili'ndeki tam ad — birebir */
  legalName: g('Ragle Oto Cam Filmi ve Araç Kaplama uygulama merkezi'),
  /** Arayüzde kullanılan kısa ad (tam adın parçası) */
  shortName: g('Ragle'),
  category: g('Araç Aksesuarları Mağazası'),
  /** Google profilinde işletme açıklaması / "Hakkında" metni yok */
  description: unverified('', 'Google profilinde işletme açıklaması bulunmuyor.'),
} as const

/* ---------------------------------------------------------------- */
/* Google puanı ve değerlendirmeler                                  */
/* ---------------------------------------------------------------- */

export const google = {
  rating: g(5.0, 'Google Maps'),
  ratingLabel: g('5,0', 'Google Maps'),
  reviewCount: g(195, 'Google Maps'),
  mapsUrl: g(`https://maps.google.com/?cid=${research.cid}`, 'Google Maps'),
  reviewsUrl: g(
    'https://www.google.com/maps/place/data=!4m7!3m6!1s0x14cac7587ba7a849:0xa0ac35455d26e118!8m2!3d40.92334!4d29.1385146!9m1!1b1',
    'Google Maps',
  ),
  directionsUrl: g(
    'https://www.google.com/maps/dir/?api=1&destination=Ragle+Oto+Cam+Filmi+ve+Ara%C3%A7+Kaplama+uygulama+merkezi&destination_place_id=',
    'Google Maps',
  ),
  /** Google profilinde "Gönderiler / Güncellemeler" bölümü bulunmuyor */
  posts: unverified([], 'Google profilinde işletme gönderisi (Güncellemeler) yayınlanmamış.'),
  /** Google profilinde ayrı bir "Hizmetler" listesi bulunmuyor */
  servicesList: unverified([], 'Google profilinde yapılandırılmış hizmet listesi bulunmuyor.'),
  photoCategories: g(
    ['Tümü', 'İç', 'Videolar', 'Sahibinin seçtikleri', 'Street View ve 360°'],
    'Google İşletme Profili',
    'Fotoğraflar yalnızca tasarım referansı olarak incelendi; hiçbir görsel indirilmedi veya kullanılmadı.',
  ),
  accessibility: g(
    [
      'Tekerlekli sandalyeye uygun giriş',
      'Tekerlekli sandalyeye uygun oturma düzeni',
      'Tekerlekli sandalyeye uygun park yeri',
      'Tekerlekli sandalyeye uygun tuvalet',
    ],
    'Google İşletme Profili',
  ),
} as const

/* ---------------------------------------------------------------- */
/* İletişim                                                          */
/* ---------------------------------------------------------------- */

export const contact = {
  phoneDisplay: g('0546 458 15 10'),
  phoneHref: g('tel:+905464581510'),
  /**
   * WhatsApp numarası = Google İşletme Profili'nde yayınlanan cep numarası.
   * Google profilinde ayrıca bir "WhatsApp" kanalı listelenmiyor; bu yüzden
   * arayüzde numaranın kaynağı açıkça belirtilir ve telefonla arama seçeneği
   * eşit görünürlükte sunulur.
   */
  whatsappNumber: g('905464581510', 'Google İşletme Profili', 'Google profilindeki cep numarası. WhatsApp hattı olduğu Google üzerinde ayrıca teyit edilmedi.'),
  whatsappChannelConfirmed: false,
  addressLine: g('Bağlarbaşı, Sümbül Sk. No:23'),
  addressDistrict: g('34844 Maltepe/İstanbul'),
  addressFull: g('Bağlarbaşı, Sümbül Sk. No:23, 34844 Maltepe/İstanbul'),
  plusCode: g('W4FQ+8C Maltepe, İstanbul'),
  /** Google profilinde web sitesi alanı BOŞ ("Web sitesi ekleyin" görünüyor) */
  website: unverified('', 'Google İşletme Profili\'nde web sitesi bağlantısı yok — alan boş bırakılmış.'),
  /**
   * Instagram: Google profilinde listelenmiyor. Ancak hesabın biyografisindeki
   * g.co/kgs/TmFBzF kısa bağlantısı Ragle'ın Google CID'ine (11577687314094547224)
   * çözülüyor — iki yönlü kesin eşleşme.
   */
  instagram: g(
    { handle: '@ragleotocamfilmi', url: 'https://www.instagram.com/ragleotocamfilmi/' },
    'İşletmenin doğrulanmış resmî hesabı',
    'Google profilinde listelenmiyor; Instagram biyografisindeki g.co/kgs bağlantısının Google CID eşleşmesiyle doğrulandı.',
  ),
} as const

export const hours = {
  verified: true,
  source: 'Google İşletme Profili' as SourceKind,
  rows: [
    { day: 'Pazartesi', short: 'Pzt', open: '10:00', close: '19:00', closed: false },
    { day: 'Salı', short: 'Sal', open: '10:00', close: '19:00', closed: false },
    { day: 'Çarşamba', short: 'Çar', open: '10:00', close: '19:00', closed: false },
    { day: 'Perşembe', short: 'Per', open: '10:00', close: '19:00', closed: false },
    { day: 'Cuma', short: 'Cum', open: '10:00', close: '19:00', closed: false },
    { day: 'Cumartesi', short: 'Cmt', open: '10:00', close: '18:00', closed: false },
    { day: 'Pazar', short: 'Paz', open: null, close: null, closed: true },
  ],
  summary: 'Pazartesi–Cuma 10:00–19:00 · Cumartesi 10:00–18:00 · Pazar kapalı',
} as const

/**
 * Randevu: üç ayrı Google yorumunda önceden randevu alındığı / alınması gerektiği
 * belirtiliyor. Bu nedenle randevu dili kullanılabilir (kaynak: Google yorumları).
 */
export const appointment = {
  verified: true,
  source: 'Google yorumları' as SourceKind,
  note: 'Google yorumlarına göre önceden randevu alınıyor.',
  evidence: [
    'Baha, 9 ay önce: "Gitmeden önce arayıp randevu almanız gerekiyor."',
    'murat s., 2 yıl önce: "Randevulu gittiğim için tam da zamanında bitti."',
    'Ad S., 4 yıl önce: "dükkanın ferahlığı ( randevu sistemi var )"',
  ],
} as const

/* ---------------------------------------------------------------- */
/* Uygulamalar (hizmetler)                                           */
/* ---------------------------------------------------------------- */

export interface Application {
  id: string
  title: string
  /** Sonuç odaklı kısa açıklama */
  outcome: string
  /** Uygulama bölgesi */
  area: string
  icon: 'film' | 'ppf' | 'front' | 'strip' | 'lamp' | 'detail'
  /** Doğrulama kaynağı */
  source: SourceKind
  /** Google'daki kanıt — RESEARCH.md ile birebir eşleşir */
  evidence: string
  /** Form "İstenen hizmet" alanına aktarılan değer */
  formValue: string
  /** Bu uygulamada tipik bölgeler (form ön seçimi) */
  suggestedAreas: string[]
}

export const applications: Application[] = [
  {
    id: 'cam-filmi',
    title: 'Oto cam filmi',
    outcome: 'Yan ve arka camlarda ısı, parlama ve dışarıdan görünürlük kontrol altına alınır.',
    area: 'Yan camlar · Arka cam · Komple cam',
    icon: 'film',
    source: 'Google yorumları',
    evidence: 'Google yorumlarının büyük çoğunluğu cam filmi uygulaması hakkında.',
    formValue: 'Oto cam filmi',
    suggestedAreas: ['yan-camlar', 'arka-cam'],
  },
  {
    id: 'on-cam-termal',
    title: 'Ön cam şeffaf termal film',
    outcome: 'Ön camda görüşü kapatmadan güneş ışınlarına karşı şeffaf katman uygulanır.',
    area: 'Ön cam',
    icon: 'front',
    source: 'Google yorumları',
    evidence:
      'Ozan E. (4 ay önce): "ön cam için de termal, şeffaf ve UV ışınlarını engelleyen cam filmini yine burada tercih ettim."',
    formValue: 'Ön cam şeffaf termal film',
    suggestedAreas: ['on-cam'],
  },
  {
    id: 'ppf',
    title: 'PPF — şeffaf boya koruma',
    outcome: 'Kaput ve çamurluk gibi darbe alan yüzeyler şeffaf koruma filmiyle kaplanır.',
    area: 'Kaput · Ön çamurluklar · Tampon',
    icon: 'ppf',
    source: 'Google yorumları',
    evidence:
      'Zehra G.: "kaput ve ön iki çamurluk ppf koruma yaptırdım." · Utku S.: "Malzeme kalitesi (190 mikron TPU)."',
    formValue: 'PPF — şeffaf boya koruma',
    suggestedAreas: ['kaput', 'camurluk'],
  },
  {
    id: 'sokum-yenileme',
    title: 'Film sökümü ve yenileme',
    outcome: 'Eskiyen cam filmi veya kaput filmi temiz biçimde sökülür, istenirse yenisi uygulanır.',
    area: 'Ön cam · Yan camlar · Kaput',
    icon: 'strip',
    source: 'Google yorumları',
    evidence:
      'Cihan: "On cam filmi cikarttirdim, temiz ve hizliydi." · akif c.: "Kaput filmi sökme işlemi için… işini ustaca yapıyor."',
    formValue: 'Film sökümü ve yenileme',
    suggestedAreas: ['on-cam', 'yan-camlar', 'kaput'],
  },
  {
    id: 'far-stop',
    title: 'Far ve stop uygulamaları',
    outcome: 'Far ve stop yüzeylerine kaplama uygulanarak aracın önü ve arkası yenilenir.',
    area: 'Farlar · Stoplar · Stop çerçevesi',
    icon: 'lamp',
    source: 'Google yorumları',
    evidence:
      'H&M: "arka stop karartma ve film uyguluması yaptı." · devran t.: "Kia Rio aracıma stop çerçevesi yaptırdım." · Hilmi E.: "Motosiklet farımı kaplatmaya gittim."',
    formValue: 'Far ve stop uygulamaları',
    suggestedAreas: ['far', 'stop'],
  },
  {
    id: 'detay-kaplama',
    title: 'Ayna ve iç detay kaplama',
    outcome: 'Ayna kapakları ve multimedya çerçevesi gibi parçalar kaplanarak görünüm yenilenir.',
    area: 'Ayna kapakları · Multimedya çerçevesi · İç trim',
    icon: 'detail',
    source: 'Google yorumları',
    evidence:
      'Emre Ç.: "cam filmi ve piano black ayna uygulaması yapıldı." · Burhan Ö.: "cam filmi ve multimedya çerçevesi kaplaması için gittim."',
    formValue: 'Ayna ve iç detay kaplama',
    suggestedAreas: ['ayna', 'ic-trim'],
  },
]

/**
 * Google'da DOĞRULANAMADIĞI için siteye eklenmeyen hizmetler.
 * (Sadece geliştirici notu — arayüzde gösterilmez.)
 */
export const excludedServices = [
  { name: 'Komple araç kaplama / renk değişimi', reason: 'Google yorumlarında ve profilinde doğrulanamadı.' },
  { name: 'Tavan kaplama', reason: 'Google yorumlarında geçmiyor.' },
  { name: 'Bina / ofis cam filmi', reason: 'Google kaydında doğrulanamadı.' },
  { name: 'Seramik kaplama / detailing', reason: 'Google kaydında doğrulanamadı.' },
] as const

/* ---------------------------------------------------------------- */
/* İhtiyaç seçici                                                    */
/* ---------------------------------------------------------------- */

export interface NeedOption {
  id: string
  label: string
  hint: string
  /** Önerilecek uygulama id'si (applications) */
  recommends: string | null
  /** Öneri gerekçesi */
  why: string
}

export const needs: NeedOption[] = [
  {
    id: 'isi',
    label: 'Kabin daha serin, cam daha az parlasın',
    hint: 'Yaz sıcağı ve güneş parlaması',
    recommends: 'cam-filmi',
    why: 'Yan ve arka camlara cam filmi, ön cama şeffaf termal film birlikte değerlendirilir.',
  },
  {
    id: 'mahremiyet',
    label: 'Dışarıdan içerisi görünmesin',
    hint: 'Mahremiyet ve eşya güvenliği',
    recommends: 'cam-filmi',
    why: 'Ton tercihi araca ve mevzuata göre Ragle ile birlikte belirlenir.',
  },
  {
    id: 'boya',
    label: 'Boyayı taş ve çiziklerden korumak istiyorum',
    hint: 'Kaput, çamurluk, tampon',
    recommends: 'ppf',
    why: 'Darbe alan ön yüzeylere şeffaf boya koruma filmi (PPF) uygulanır.',
  },
  {
    id: 'yenileme',
    label: 'Mevcut filmim eskidi, yenilensin',
    hint: 'Söküm ve yeniden uygulama',
    recommends: 'sokum-yenileme',
    why: 'Önce mevcut film temiz biçimde sökülür, ardından yeni uygulama planlanır.',
  },
  {
    id: 'detay',
    label: 'Far, stop, ayna gibi detaylar yenilensin',
    hint: 'Görünüm değişikliği',
    recommends: 'far-stop',
    why: 'Far ve stop uygulamaları ile ayna/iç detay kaplama birlikte planlanabilir.',
  },
  {
    id: 'emin-degilim',
    label: 'Hangisi bana uygun, emin değilim',
    hint: 'Aracınıza göre birlikte belirleyelim',
    recommends: null,
    why: 'Aracınızın markası, modeli ve beklentinizi yazın; Ragle uygun uygulamayı önersin.',
  },
]

/* ---------------------------------------------------------------- */
/* Google yorumları — yalnızca Google Maps kaydından                  */
/* ---------------------------------------------------------------- */

export interface Review {
  /** Soyadı baş harfe indirilmiş görünen ad */
  author: string
  /** Google'da görünen gerçek yıldız sayısı */
  stars: 1 | 2 | 3 | 4 | 5
  /** Google'ın gösterdiği zaman bilgisi — birebir */
  when: string
  /** Yorumdan alınan kısa bölüm. Kesintiler … ile belirtilir. Metin birebirdir. */
  excerpt: string
  /** Kartın konusu — filtreleme/etiket için */
  topic: string
  /** İşletme sahibinin Google'daki yanıtı (varsa, kısaltılmış) */
  ownerReply?: { text: string; when: string }
}

export const reviews: Review[] = [
  {
    author: 'Fatih B.',
    stars: 5,
    when: 'bir ay önce',
    excerpt:
      '…İşçilik gerçekten çok iyi ve kaliteli kesinlikle kabarcık falan kalmadı ve cam bitiş noktaları neredeyse sıfıra sıfır yapılmış.',
    topic: 'Cam filmi işçiliği',
  },
  {
    author: 'Ozan E.',
    stars: 5,
    when: '4 ay önce',
    excerpt:
      '…ön cam için de termal, şeffaf ve UV ışınlarını engelleyen cam filmini yine burada tercih ettim. Fiyat konusunda yardımcı oldular, işçilikleri çok temiz ve titiz.',
    topic: 'Ön cam termal film',
  },
  {
    author: 'Utku S.',
    stars: 5,
    when: '3 ay önce',
    excerpt:
      '…Bu buraya getirdiğim ikinci aracım, ilkinde olduğu gibi yine tertemiz bir işçilikle teslim aldım. Malzeme kalitesi (190 mikron TPU) zaten kendini belli ediyor…',
    topic: 'PPF ve malzeme',
  },
  {
    author: 'Onur G.',
    stars: 5,
    when: '4 ay önce',
    excerpt:
      'PPF kaplama ve cam filmi uygulamalarında hem teknik bilgi hem de uygulama kalitesi açısından oldukça başarılı bir işletme. Süreç boyunca bilgilendirme ve ilgi de çok iyiydi.',
    topic: 'Bilgilendirme',
  },
  {
    author: 'İrfan K.',
    stars: 5,
    when: '3 ay önce',
    excerpt:
      '2022 de yaptırdığım film kaplama aracımı 2026 satana kadar sıfır sorunsuz kullandım hiç bir deformasyon olmadı, yeni aldığım aracıda kendisine getirdim…',
    topic: 'Tekrar tercih',
  },
  {
    author: 'Mete T.',
    stars: 5,
    when: '2 ay önce',
    excerpt:
      'Skoda Fabia ve Vw Taigo araçlarıma cam filmi ve ppf işlemleri yaptırdım, mükemmel işçilik ve mükemmel esnaf…',
    topic: 'Cam filmi + PPF',
  },
  {
    author: 'Baha',
    stars: 5,
    when: '9 ay önce',
    excerpt: 'Tertemiz bir dükkan, harika bir işçilik. … Gitmeden önce arayıp randevu almanız gerekiyor.',
    topic: 'Randevu',
  },
  {
    author: 'Çağdaş D.',
    stars: 5,
    when: '2 yıl önce',
    excerpt: 'Muazzam simetride ve beklentimin üstünde bir işçilik. … 508 aracıma uygulattım ve çok memnun kaldım.',
    topic: 'Kesim ve simetri',
    ownerReply: {
      text: '…cam filmi kesimlerimizi simetri bir şekilde yapmaktan keyif alıyoruz. camı açtığınız zaman üstteki bitiş çizgisinin sıfır ayarında olması ince çizgimiz…',
      when: '2 yıl önce',
    },
  },
]

/* ---------------------------------------------------------------- */
/* Süreç                                                             */
/* ---------------------------------------------------------------- */

export const process = [
  {
    step: '01',
    title: 'Aracınızı ve uygulamayı seçin',
    body: 'Marka, model, yıl ve uygulanacak bölgeyi formda işaretleyin.',
  },
  {
    step: '02',
    title: 'Bilgileriniz WhatsApp mesajına dönüşsün',
    body: 'Form gönderilmez; girdikleriniz tarayıcınızda düzenli bir mesaja çevrilir ve WhatsApp açılır.',
  },
  {
    step: '03',
    title: "Ragle'dan fiyat ve süre bilgisi alın",
    body: 'Fiyat ve süre araca, uygulamaya ve malzemeye göre Ragle tarafından belirlenir.',
  },
  {
    step: '04',
    title: 'Uygun günü planlayın',
    body: 'Google yorumlarına göre uygulamalar randevuyla yapılıyor; birlikte gün belirleyin.',
  },
] as const

/* ---------------------------------------------------------------- */
/* Form seçenekleri                                                  */
/* ---------------------------------------------------------------- */

export const vehicleBrands = [
  'Alfa Romeo', 'Audi', 'BMW', 'Chery', 'Citroën', 'Cupra', 'Dacia', 'Fiat', 'Ford', 'Honda',
  'Hyundai', 'Jeep', 'Kia', 'Land Rover', 'Mazda', 'Mercedes-Benz', 'MG', 'Mini', 'Mitsubishi',
  'Nissan', 'Opel', 'Peugeot', 'Renault', 'Seat', 'Skoda', 'Suzuki', 'Tesla', 'Togg', 'Toyota',
  'Volkswagen', 'Volvo',
] as const

export interface AreaOption {
  id: string
  label: string
  /** Araç şemasındaki bölge anahtarı */
  zone: string
}

/** Yalnızca Google yorumlarında doğrulanan uygulama bölgeleri listelenir. */
export const areaOptions: AreaOption[] = [
  { id: 'on-cam', label: 'Ön cam', zone: 'windshield' },
  { id: 'yan-camlar', label: 'Yan camlar', zone: 'sideGlass' },
  { id: 'arka-cam', label: 'Arka cam', zone: 'rearGlass' },
  { id: 'kaput', label: 'Kaput', zone: 'hood' },
  { id: 'camurluk', label: 'Ön çamurluklar', zone: 'fender' },
  { id: 'far', label: 'Farlar', zone: 'headlight' },
  { id: 'stop', label: 'Stoplar', zone: 'taillight' },
  { id: 'ayna', label: 'Ayna kapakları', zone: 'mirror' },
  { id: 'ic-trim', label: 'İç trim / multimedya çerçevesi', zone: 'trim' },
]

export const modelYears = Array.from({ length: 31 }, (_, i) => String(2026 - i))

/**
 * WhatsApp mesaj şablonu.
 * Yer tutucular: {yil} {marka} {model} {hizmet} {bolge} {telefon} {not}
 */
export const whatsappTemplate =
  'Merhaba Ragle, {yil} model {marka} {model} aracım için {hizmet} hakkında fiyat ve süre bilgisi almak istiyorum. Uygulama bölgesi: {bolge}. Telefon: {telefon}. Not: {not}'

/* ---------------------------------------------------------------- */
/* SSS — yalnızca genel ve güvenli sorular                           */
/* ---------------------------------------------------------------- */

export const faq = [
  {
    q: 'Cam filmi fiyatı neye göre değişir?',
    a: 'Fiyat; aracın camlarının ölçüsü ve sayısı, seçilen film türü ve uygulanacak bölgelere göre değişir. Bu sayfada fiyat listesi yayınlanmaz — güncel fiyat ve süreyi doğrudan Ragle bildirir.',
  },
  {
    q: 'Hangi film tonu bana uygun?',
    a: 'Ton tercihi; ısı, parlama, mahremiyet beklentiniz ve aracınızın cam yapısıyla birlikte değerlendirilir. Doğru tonu aracınızı görerek Ragle önerir.',
  },
  {
    q: 'Cam filmi ile PPF arasındaki fark nedir?',
    a: 'Cam filmi camlara uygulanır ve ışık/ısı geçişini yönetir. PPF ise boyalı yüzeylere uygulanan şeffaf koruma filmidir; kaput ve çamurluk gibi darbe alan bölgeleri hedefler.',
  },
  {
    q: 'Kaplama aracın boyasına zarar verir mi?',
    a: 'Bu, yüzeyin durumuna, kullanılan ürüne ve uygulama şekline bağlıdır. Aracınızın boyası için kesin bir değerlendirmeyi yalnızca aracı yerinde gören uygulayıcı yapabilir.',
  },
  {
    q: 'İşlem süresi nasıl belirlenir?',
    a: 'Süre; uygulanacak bölge sayısına, araç modeline ve seçilen ürüne göre değişir. Net süreyi talebinize karşılık Ragle bildirir.',
  },
  {
    q: 'Uygulama öncesinde randevu gerekir mi?',
    a: 'Google yorumlarında müşteriler önceden arayıp randevu aldıklarını belirtiyor. Bu nedenle gitmeden önce uygun günü sormanız önerilir.',
  },
  {
    q: 'Cam filmi ilk günlerde neden farklı görünebilir?',
    a: 'Uygulamadan sonra film ile cam arasında bir süre nem kalabilir ve yüzey ilk günlerde farklı görünebilir. Aracınıza özel bekleme süresini uygulama sonrası Ragle bildirir.',
  },
  {
    q: 'Film sökülebilir mi?',
    a: 'Google yorumlarında mevcut cam filminin ve kaput filminin söküldüğü, istenirse yenisinin uygulandığı belirtiliyor. Söküm koşullarını aracınızı gören uygulayıcı değerlendirir.',
  },
] as const

/* ---------------------------------------------------------------- */
/* Demo / konsept metinleri                                          */
/* ---------------------------------------------------------------- */

export const demo = {
  ribbon: 'Bağımsız konsept çalışma — Ragle’ın resmî web sitesi değildir.',
  footer:
    'Bu sayfa Ragle için hazırlanmış bağımsız bir konsept çalışmadır. Ragle’ın resmî web sitesi değildir.',
  imagePlaceholder: 'Konsept görsel — gerçek Ragle uygulamalarıyla değiştirilecektir.',
  formNotice:
    'Bu form hiçbir sunucuya veri göndermez. Girdikleriniz yalnızca tarayıcınızda bir WhatsApp mesajına dönüştürülür.',
  simulatorNotice:
    'Temsilî animasyon — uygulama fikrini anlatır, gerçek bir uygulama sonucunu veya ürün performansını göstermez.',
  dataStamp: `Google verileri: ${research.date}`,
} as const

export const siteMeta = {
  title: 'Ragle Oto Cam Filmi ve Araç Kaplama — Konsept Site (resmî site değildir)',
  description:
    'Maltepe Bağlarbaşı’ndaki Ragle Oto Cam Filmi ve Araç Kaplama uygulama merkezi için hazırlanmış bağımsız konsept landing page. Resmî web sitesi değildir.',
  ogTitle: 'Konsept çalışma — Ragle Oto Cam Filmi ve Araç Kaplama',
  ogDescription:
    'Bağımsız, izinsiz hazırlanmış bir tasarım konseptidir. Ragle’ın resmî web sitesi değildir; işletme tarafından yayınlanmamıştır.',
} as const
