// Imported so Vite emits one hashed asset: the home-page hero. The <link rel="preload">
// in index.html (href "/src/assets/images/hero_...jpg") is rewritten by Vite to that same
// hashed URL, so the preload and the <img> share one request instead of two.
import heroImage from '../assets/images/hero_shift_planning_1797788433401.jpg';

export type PublicPageId =
  | 'home'
  | 'hizli-liste'
  | 'rehber'
  | 'rehber-haftalik-izin'
  | 'rehber-yillik-mesai'
  | 'rehber-liste-hazirlama'
  | 'sss'
  | 'hakkimizda'
  | 'iletisim'
  | 'gizlilik'
  | 'kullanim'
  | 'topic-adalet'
  | 'topic-vardiya'
  | 'topic-gunasiri'
  | 'topic-ekip'
  | 'topic-sektorler'
  | 'topic-takvim'
  | 'blog'
  | 'blog-ebe-hemsire'
  | 'blog-anestezi'
  | 'blog-polis'
  | 'blog-itfaiye'
  | 'blog-petrol'
  | 'blog-acil-triyaj'
  | 'blog-haftalik-saat-mesai'
  | 'blog-devir-kidem-shift'
  | 'blog-degisim-sablon-sozluk'
  | 'blog-liste-duzen-guncelleme'
  | 'blog-fabrika'
  | 'blog-cagri-merkezi'
  | 'blog-fastfood'
  | 'blog-magaza'
  | 'blog-ozel-guvenlik'
  | 'blog-kura-carki'
  | 'araclar'
  | 'araclar-mesai-ozel-durum'
  | 'kullanim-alanlari'
  | 'kullanim-hastane'
  | 'kullanim-cagri-merkezi'
  | 'kullanim-ozel-guvenlik'
  | 'kullanim-fabrika'
  | 'kullanim-perakende';

/** Real URL path of every public page (also used by sitemap.xml). */
export const PUBLIC_PAGE_PATHS: Record<PublicPageId, string> = {
  home: '/',
  'hizli-liste': '/hizli-liste',
  rehber: '/rehber',
  'rehber-haftalik-izin': '/rehber/haftalik-izin-ve-vardiya-kurallari',
  'rehber-yillik-mesai': '/rehber/yillik-izin-ve-fazla-mesai-hesabi',
  'rehber-liste-hazirlama': '/rehber/vardiyali-calisma-listesi-hazirlama',
  sss: '/sss',
  hakkimizda: '/hakkimizda',
  iletisim: '/iletisim',
  gizlilik: '/gizlilik-politikasi',
  kullanim: '/kullanim-kosullari',
  'topic-adalet': '/konu/adil-saat-dengesi',
  'topic-vardiya': '/konu/vardiya-esnekligi',
  'topic-gunasiri': '/konu/gunasiri-ve-izin-kurallari',
  'topic-ekip': '/konu/ekip-sistemi-ve-oturum-kodu',
  'topic-sektorler': '/konu/sektorler',
  'topic-takvim': '/konu/takvim-ve-resmi-tatiller',
  blog: '/blog',
  'blog-ebe-hemsire': '/blog/ebe-hemsire-vardiya-ve-nobet-listesi',
  'blog-anestezi': '/blog/anestezi-ekibi-ameliyathane-shift-planlama',
  'blog-polis': '/blog/polis-merkezi-devriye-vardiya-duzeni',
  'blog-itfaiye': '/blog/itfaiye-istasyonu-vardiya-devri-koordinasyon',
  'blog-petrol': '/blog/petrol-ofisi-calisanlari-vardiya-sistemi',
  'blog-acil-triyaj': '/blog/acil-servis-triyaj-vardiya-sistemi-ve-nobet-listesi',
  'blog-haftalik-saat-mesai': '/blog/vardiya-sisteminde-haftalik-calisma-saati-izin-ve-fazla-mesai-hesabi',
  'blog-devir-kidem-shift': '/blog/vardiya-yonetiminde-devir-teslim-kidem-dengesi-ve-shift-modeli',
  'blog-degisim-sablon-sozluk': '/blog/vardiya-degisim-sablonlari-shift-sozlugu-ve-hizli-liste-rehberi',
  'blog-liste-duzen-guncelleme': '/blog/vardiya-listesi-olusturma-rehberi-duzen-ve-guncelleme',
  'blog-fabrika': '/blog/fabrika-vardiya-sistemi-uclu-shift-ve-liste-duzeni',
  'blog-cagri-merkezi': '/blog/cagri-merkezi-vardiya-duzeni-pik-saat-ve-shift-rotasyonu',
  'blog-fastfood': '/blog/fastfood-vardiya-sistemi-kapanis-shift-ve-liste',
  'blog-magaza': '/blog/giyim-magazacilik-vardiya-plani-hafta-sonu-shift-ve-liste',
  'blog-ozel-guvenlik': '/blog/ozel-guvenlik-vardiya-sistemi-12-24-shift-ve-liste',
  'blog-kura-carki': '/blog/ayni-gune-bosluk-talebi-kura-carki',
  araclar: '/araclar',
  'araclar-mesai-ozel-durum': '/araclar/mesai-ve-ozel-durum',
  'kullanim-alanlari': '/kullanim-alanlari',
  'kullanim-hastane': '/kullanim-alanlari/hastane-servis-nobetleri',
  'kullanim-cagri-merkezi': '/kullanim-alanlari/cagri-merkezi-vardiyalari',
  'kullanim-ozel-guvenlik': '/kullanim-alanlari/ozel-guvenlik-12-24-vardiya',
  'kullanim-fabrika': '/kullanim-alanlari/fabrika-uretim-vardiya-degisimi',
  'kullanim-perakende': '/kullanim-alanlari/perakende-cakisan-bosluk-kurasi',
};

/** One name per page, used by the menu, footer, breadcrumb and browser title. */
export const PUBLIC_PAGE_LABEL: Record<PublicPageId, string> = {
  home: 'Ana Sayfa',
  'hizli-liste': 'Hızlı Liste Oluştur',
  rehber: 'Rehber',
  'rehber-haftalik-izin': 'Haftalık İzin ve Vardiya Kuralları',
  'rehber-yillik-mesai': 'Yıllık İzin ve Fazla Mesai Hesabı',
  'rehber-liste-hazirlama': 'Vardiya Listesi Hazırlama',
  sss: 'Sıkça Sorulan Sorular',
  hakkimizda: 'Hakkımızda',
  iletisim: 'İletişim',
  gizlilik: 'Gizlilik Politikası',
  kullanim: 'Kullanım Koşulları',
  'topic-adalet': 'Adil Saat Dengesi',
  'topic-vardiya': 'Vardiya Esnekliği',
  'topic-gunasiri': 'Günaşırı ve İzin Kuralları',
  'topic-ekip': 'Ekip Sistemi ve Oturum Kodu',
  'topic-sektorler': 'Sektörler',
  'topic-takvim': 'Takvim ve Resmî Tatiller',
  blog: 'Blog',
  'blog-ebe-hemsire': 'Ebe ve Hemşire Vardiya ve Nöbet Listesi',
  'blog-anestezi': 'Anestezi Ekibi Ameliyathane Shift Planlama',
  'blog-polis': 'Polis Merkezi ve Devriye Vardiya Düzeni',
  'blog-itfaiye': 'İtfaiye İstasyonu Vardiya Devri ve Koordinasyon',
  'blog-petrol': 'Petrol Ofisi Çalışanları Vardiya Sistemi',
  'blog-acil-triyaj': 'Acil Servis Triyajında Vardiya Sistemi',
  'blog-haftalik-saat-mesai': 'Haftalık Çalışma Saati, İzin ve Fazla Mesai',
  'blog-devir-kidem-shift': 'Devir Teslim, Kıdem Dengesi ve Shift Modeli',
  'blog-degisim-sablon-sozluk': 'Vardiya Değişim Şablonları ve Shift Sözlüğü',
  'blog-liste-duzen-guncelleme': 'Vardiya Listesi Düzeni ve Güncelleme Rehberi',
  'blog-fabrika': 'Fabrika Vardiya Sistemi ve Üçlü Shift',
  'blog-cagri-merkezi': 'Çağrı Merkezi Vardiya Düzeni',
  'blog-fastfood': 'Fastfood Vardiya Sistemi',
  'blog-magaza': 'Giyim ve Mağazacılıkta Vardiya Planı',
  'blog-ozel-guvenlik': 'Özel Güvenlik Vardiya Sistemi',
  'blog-kura-carki': 'Kura Çarkı ile Adil Boşluk Dağıtımı',
  araclar: 'Araçlar',
  'araclar-mesai-ozel-durum': 'Mesai ve Özel Durum Hesabı',
  'kullanim-alanlari': 'Kullanım Alanları',
  'kullanim-hastane': 'Hastane ve Servis Nöbetleri',
  'kullanim-cagri-merkezi': 'Çağrı Merkezi Vardiyaları',
  'kullanim-ozel-guvenlik': 'Özel Güvenlik 12/24 Vardiya',
  'kullanim-fabrika': 'Fabrika ve Üretim Vardiya Değişimi',
  'kullanim-perakende': 'Perakende ve Çakışan Boşluk Kurası',
};

/** Middle breadcrumb step for grouped pages. */
export const PUBLIC_PAGE_SECTION: Partial<Record<PublicPageId, string>> = {
  'rehber-haftalik-izin': 'Rehber',
  'rehber-yillik-mesai': 'Rehber',
  'rehber-liste-hazirlama': 'Rehber',
  gizlilik: 'Yasal',
  kullanim: 'Yasal',
  'topic-adalet': 'Konular',
  'topic-vardiya': 'Konular',
  'topic-gunasiri': 'Konular',
  'topic-ekip': 'Konular',
  'topic-sektorler': 'Konular',
  'topic-takvim': 'Konular',
  'blog-ebe-hemsire': 'Blog',
  'blog-anestezi': 'Blog',
  'blog-polis': 'Blog',
  'blog-itfaiye': 'Blog',
  'blog-petrol': 'Blog',
  'blog-acil-triyaj': 'Blog',
  'blog-haftalik-saat-mesai': 'Blog',
  'blog-devir-kidem-shift': 'Blog',
  'blog-degisim-sablon-sozluk': 'Blog',
  'blog-liste-duzen-guncelleme': 'Blog',
  'blog-fabrika': 'Blog',
  'blog-cagri-merkezi': 'Blog',
  'blog-fastfood': 'Blog',
  'blog-magaza': 'Blog',
  'blog-ozel-guvenlik': 'Blog',
  'blog-kura-carki': 'Blog',
  'araclar-mesai-ozel-durum': 'Araçlar',
  'kullanim-hastane': 'Kullanım Alanları',
  'kullanim-cagri-merkezi': 'Kullanım Alanları',
  'kullanim-ozel-guvenlik': 'Kullanım Alanları',
  'kullanim-fabrika': 'Kullanım Alanları',
  'kullanim-perakende': 'Kullanım Alanları',
};

/**
 * Parent (hub) page a sub-page belongs to. Drives the clickable middle breadcrumb
 * step and the JSON-LD BreadcrumbList, so grouped pages link back to their hub.
 */
export const PUBLIC_PAGE_PARENT: Partial<Record<PublicPageId, PublicPageId>> = {
  'rehber-haftalik-izin': 'rehber',
  'rehber-yillik-mesai': 'rehber',
  'rehber-liste-hazirlama': 'rehber',
  'blog-ebe-hemsire': 'blog',
  'blog-anestezi': 'blog',
  'blog-polis': 'blog',
  'blog-itfaiye': 'blog',
  'blog-petrol': 'blog',
  'blog-acil-triyaj': 'blog',
  'blog-haftalik-saat-mesai': 'blog',
  'blog-devir-kidem-shift': 'blog',
  'blog-degisim-sablon-sozluk': 'blog',
  'blog-liste-duzen-guncelleme': 'blog',
  'blog-fabrika': 'blog',
  'blog-cagri-merkezi': 'blog',
  'blog-fastfood': 'blog',
  'blog-magaza': 'blog',
  'blog-ozel-guvenlik': 'blog',
  'blog-kura-carki': 'blog',
  'araclar-mesai-ozel-durum': 'araclar',
  'kullanim-hastane': 'kullanim-alanlari',
  'kullanim-cagri-merkezi': 'kullanim-alanlari',
  'kullanim-ozel-guvenlik': 'kullanim-alanlari',
  'kullanim-fabrika': 'kullanim-alanlari',
  'kullanim-perakende': 'kullanim-alanlari',
};

export const PUBLIC_PAGE_META: Record<PublicPageId, { title: string; description: string }> = {
  home: {
    title: 'Otomatik Vardiya — Ücretsiz Vardiya ve Nöbet Planlayıcı',
    description: 'Hesapsız hızlı liste ya da ekip alanı: haftalık, aylık ve 3 aylık vardiya ve nöbet çizelgesini adil, hızlı ve ücretsiz hazırlayın.',
  },
  'hizli-liste': {
    title: 'Hızlı Liste Oluştur · Otomatik Vardiya',
    description: 'Hesap açmadan vardiya listesi: kişileri ve vardiyaları yazın, izin ve raporları işaretleyin, listeyi kopyalayın, yazdırın ya da CSV indirin.',
  },
  rehber: {
    title: 'Rehber · Otomatik Vardiya',
    description: 'Hızlı liste, ekip kurulumu, boş çizelge, elle düzenleme, dönem seçimi ve sonraki gün kurallarının adım adım anlatımı.',
  },
  'rehber-haftalik-izin': {
    title: 'Haftalık İzin ve Vardiya Kuralları · Otomatik Vardiya',
    description: 'Haftalık izin günü sayısı (1 veya 2) ile izin tipi (hafta içi, hafta sonu, rastgele): çalışan bazında haftalık izin düzeni nasıl seçilir, vardiya listesine nasıl yansır?',
  },
  'rehber-yillik-mesai': {
    title: 'Yıllık İzin ve Fazla Mesai Hesabı · Otomatik Vardiya',
    description: 'Yıllık izin hafta sonu ve resmî tatile denk geldiğinde 0 saat sayılır; fazla mesai farkı 8 saatlik merdiven mantığıyla kişiler arasında nasıl dengelenir?',
  },
  'rehber-liste-hazirlama': {
    title: 'Vardiyalı Çalışma Listesi Hazırlama · Otomatik Vardiya',
    description: 'Güvenlik, fabrika, çağrı merkezi, mağaza, lojistik ve sağlık gibi tüm sektörler için adım adım vardiya ve nöbet listesi hazırlama rehberi.',
  },
  sss: {
    title: 'Sıkça Sorulan Sorular · Otomatik Vardiya',
    description: 'Otomatik Vardiya ücretsiz mi, hangi sektörlerde kullanılır, haftalık izin ve fazla mesai nasıl hesaplanır? En çok sorulan soruların kısa yanıtları.',
  },
  hakkimizda: { title: 'Hakkımızda · Otomatik Vardiya', description: 'Otomatik Vardiya’nın amacı, ilkeleri ve kimler için geliştirildiği.' },
  iletisim: { title: 'İletişim · Otomatik Vardiya', description: 'Soru, öneri ve geri bildirimleriniz için iletisim@otomatikvardiya.com adresine yazın.' },
  gizlilik: { title: 'Gizlilik Politikası · Otomatik Vardiya', description: 'Hangi verilerin nasıl saklandığı, çerezler ve reklam tercihleri hakkında bilgi.' },
  kullanim: { title: 'Kullanım Koşulları · Otomatik Vardiya', description: 'Otomatik Vardiya hizmetinin kullanım koşulları ve sorumluluk sınırları.' },
  'topic-adalet': { title: 'Adil Saat Dengesi · Otomatik Vardiya', description: 'Çalışanlar arasında saat farkını sınırlayan adil dağıtım nasıl çalışır?' },
  'topic-vardiya': { title: 'Vardiya Esnekliği · Otomatik Vardiya', description: 'Gündüz, gece, ara ve özel vardiyaları saat ve kişi sayısıyla tanımlama.' },
  'topic-gunasiri': { title: 'Günaşırı ve İzin Kuralları · Otomatik Vardiya', description: 'Nöbet sonrası boş gün, günaşırı sınırı ve izin tamponları.' },
  'topic-ekip': { title: 'Ekip Sistemi ve Oturum Kodu · Otomatik Vardiya', description: 'Oturum koduyla ekip kurma, çalışan katılımı ve talep yönetimi.' },
  'topic-sektorler': { title: 'Sektörler · Otomatik Vardiya', description: 'Sağlıktan güvenliğe, fabrikadan havacılığa vardiyalı çalışan sektörler.' },
  'topic-takvim': { title: 'Takvim ve Resmî Tatiller · Otomatik Vardiya', description: 'Resmî tatiller, arifeler ve dini bayramların çizelgeye etkisi.' },
  blog: {
    title: 'Blog · Vardiya ve Nöbet Rehberleri · Otomatik Vardiya',
    description: 'Sağlık, güvenlik, itfaiye ve enerji sektörlerinde vardiya ve nöbet listesi hazırlama üzerine pratik yazılar: adil çizelge, devir listesi ve fazla mesai dengesi.',
  },
  'blog-ebe-hemsire': {
    title: 'Ebe ve Hemşire Vardiya ve Nöbet Listesi · Otomatik Vardiya',
    description: 'Ebe ve hemşirelerde gece vardiyası, hafta sonu ve izin dengesini bozmayan adil nöbet listesi nasıl hazırlanır? Sahadaki sorunlar ve pratik çözümler.',
  },
  'blog-anestezi': {
    title: 'Anestezi ve Ameliyathane Shift Planlaması · Otomatik Vardiya',
    description: 'Anestezi ekiplerinde icap, gece nöbeti ve vardiya çakışmasını önleyen ameliyathane shift planı ve net devir listesi nasıl kurulur?',
  },
  'blog-polis': {
    title: 'Polis Merkezi ve Devriye Vardiya Düzeni · Otomatik Vardiya',
    description: 'Karakol ve devriye ekiplerinde dönüşümlü vardiya, gece yükü ve vardiya yorgunluğunu dengeleyen adil nöbet listesi nasıl kurulur?',
  },
  'blog-itfaiye': {
    title: 'İtfaiye İstasyonu Vardiya Devri ve Koordinasyon · Otomatik Vardiya',
    description: 'İtfaiye istasyonlarında eksiksiz vardiya devri, yedek listesi ve dinlenme dengesiyle her an hazır ekip çizelgesi nasıl kurulur?',
  },
  'blog-petrol': {
    title: 'Petrol Ofisi Çalışanları Vardiya Sistemi · Otomatik Vardiya',
    description: 'Akaryakıt istasyonlarında pompa, market ve kasa vardiyasını, gece nöbetini ve kasa devrini dengeleyen pratik vardiya listesi nasıl kurulur?',
  },
  'blog-acil-triyaj': {
    title: 'Acil Servis Triyajında Vardiya Sistemi · Otomatik Vardiya',
    description: 'Acil servis triyajında 8/16 ve 24 saatlik vardiya düzeni, kıdem dengesi, devir teslim sorunları ve otomatikvardiya.com ile adil nöbet listesi oluşturma rehberi.',
  },
  'blog-haftalik-saat-mesai': {
    title: 'Haftalık Çalışma Saati, İzin ve Fazla Mesai Hesabı · Otomatik Vardiya',
    description: '40, 45 ve 48 saatlik düzenlerde hafta tatili hesabı, izin günü rotasyonu, +8/+16 fazla mesai dengeleme ve resmi tatil nöbeti kuralları. otomatikvardiya.com rehberi.',
  },
  'blog-devir-kidem-shift': {
    title: 'Vardiya Devir Teslim ve Doğru Shift Modeli · Otomatik Vardiya',
    description: 'WhatsApp gruplarında kaybolan vardiya değişim mesajlarını bitirme, gece vardiyasında kıdem dengesi kurma ve 8 saatlik 3\'lü shift ile 12/24 nöbet karşılaştırması.',
  },
  'blog-degisim-sablon-sozluk': {
    title: 'Vardiya Değişim Şablonları ve Shift Sözlüğü · Otomatik Vardiya',
    description: 'Hazır vardiya değişim mesajı ve dilekçe şablonları, vardiya/shift/nöbet terimleri sözlüğü ve adil liste oluştururken dikkat edilecek 7 madde. otomatikvardiya.com rehberi.',
  },
  'blog-liste-duzen-guncelleme': {
    title: 'Vardiya Listesi Düzeni ve Güncelleme Rehberi · Otomatik Vardiya',
    description: 'Ekipler için vardiya çizelgesini tek merkezde tutma, doğru görsel/tablo düzeniyle okunabilirliği artırma ve liste güncellemelerini sorunsuz yönetme rehberi. otomatikvardiya.com.',
  },
  'blog-fabrika': {
    title: 'Fabrika Vardiya Sistemi: Üçlü Shift ve Liste · Otomatik Vardiya',
    description: 'Fabrikada üçlü vardiya, hat dengesi, gece vardiyası rotasyonu ve fazla mesai takibini bozmadan adil bir üretim vardiya listesi nasıl kurulur?',
  },
  'blog-cagri-merkezi': {
    title: 'Çağrı Merkezi Vardiya Düzeni ve Shift Rotasyonu · Otomatik Vardiya',
    description: 'Çağrı merkezinde pik saatler, mola ve vardiya çakışması, hafta sonu adaleti ve shift rotasyonunu dengeleyen verimli bir nöbet listesi nasıl oluşturulur?',
  },
  'blog-fastfood': {
    title: 'Fastfood Vardiya Sistemi ve Kapanış Shift\'i · Otomatik Vardiya',
    description: 'Fastfood şubelerinde part-time shift, split shift yorgunluğu, kapanış ve açılış devrini dengeleyen esnek bir vardiya çizelgesi nasıl kurulur?',
  },
  'blog-magaza': {
    title: 'Giyim ve Mağazacılıkta Vardiya Planı · Otomatik Vardiya',
    description: 'AVM ve giyim mağazalarında hafta sonu shift\'i, kasa dengesi, depo/mal kabul günleri ve izin sırasını dengeleyen bir mağaza vardiya planı nasıl kurulur?',
  },
  'blog-ozel-guvenlik': {
    title: 'Özel Güvenlik Vardiya Sistemi: 12/24 Shift · Otomatik Vardiya',
    description: 'Özel güvenlikte 12/24 ve 8 saatlik shift, nokta listesi, dinlenme süresi ve fazla mesai dengesini koruyan şeffaf bir nöbet çizelgesi nasıl kurulur?',
  },
  'blog-kura-carki': {
    title: 'Aynı Güne Boşluk Talebi: Kura Çarkı ile Adil Çözüm · Otomatik Vardiya',
    description: 'Aynı gün birden fazla çalışan boşluk/izin istediğinde tartışmadan nasıl karar verilir? Hızlı liste ve ekip yönetici ekranındaki kura çarkı rehberi. otomatikvardiya.com.',
  },
  araclar: {
    title: 'Vardiya Araçları: Hızlı Liste, Ekip Yönetimi ve Kura Çarkı · Otomatik Vardiya',
    description: 'Otomatik Vardiya’nın araçları tek sayfada: hesapsız Hızlı Liste, oturum kodlu Ekip Yönetimi, çakışan boşluk için Kura Çarkı ve fazla mesai hesabı. Hangisini ne zaman seçersiniz?',
  },
  'araclar-mesai-ozel-durum': {
    title: 'Fazla Mesai ve Özel Durum Hesabı: Part-Time, Saatlik, 8 Saat Basamak · Otomatik Vardiya',
    description: 'Part-time ve saat bazlı çalışanların mesaisi, 8 saatlik basamakla fazla mesai eşitleme ve kişiye özel durumlar pratikte nasıl çalışır? Örneklerle anlatım.',
  },
  'kullanim-alanlari': {
    title: 'Kullanım Alanları: Hangi Sektörde Nasıl Vardiya Kurulur · Otomatik Vardiya',
    description: 'Hastane nöbetinden çağrı merkezine, özel güvenlik 12/24’ten fabrika vardiya değişimine ve perakendeye: her iş kolunun kendi sorununa göre liste kurma yolları.',
  },
  'kullanim-hastane': {
    title: 'Hastane ve Servis Nöbetleri İçin Vardiya Listesi · Otomatik Vardiya',
    description: 'Yoğun bakım, acil ve yataklı serviste gece nöbeti, kıdem dengesi ve devir teslim açıklarını bitiren bir nöbet listesi nasıl kurulur? Pratik adımlar.',
  },
  'kullanim-cagri-merkezi': {
    title: 'Çağrı Merkezi Vardiyaları İçin Pik Saat ve Shift Planı · Otomatik Vardiya',
    description: 'Çağrı merkezinde pik saat yoğunluğu, mola çakışması ve hafta sonu adaletini dengeleyen bir vardiya düzeni kurmanın pratik yolu.',
  },
  'kullanim-ozel-guvenlik': {
    title: 'Özel Güvenlik 12/24 Vardiya ve Nokta Listesi · Otomatik Vardiya',
    description: '12/24 ve 8 saatlik güvenlik vardiyalarında dinlenme süresini koruyarak nokta listesi ve fazla mesai dengesini kuran çizelge nasıl hazırlanır?',
  },
  'kullanim-fabrika': {
    title: 'Fabrika ve Üretim Vardiya Değişimi: Üçlü Shift ve Hat Dengesi · Otomatik Vardiya',
    description: 'Üretim hattında üçlü vardiya, rapor/izin açığı ve hat dengesini bozmadan vardiya değişimini yöneten bir liste nasıl kurulur? Saha odaklı anlatım.',
  },
  'kullanim-perakende': {
    title: 'Perakende Vardiya Planı ve Çakışan Boşluk Kurası · Otomatik Vardiya',
    description: 'Mağaza ve perakendede hafta sonu yoğunluğu, kasa dengesi ve aynı güne düşen boşluk taleplerini kura çarkıyla adil çözen vardiya planı.',
  },
};

export interface ArticleTable {
  headers: string[];
  rows: string[][];
}

export interface ArticleSection {
  heading: string;
  /** Heading level: 2 (default) for main sections, 3 for sub-sections. */
  level?: 2 | 3;
  paragraphs: string[];
  bullets?: string[];
  /** Render bullets as an ordered <ol> instead of a bulleted <ul>. */
  ordered?: boolean;
  /** Optional comparison table rendered after the paragraphs and bullets. */
  table?: ArticleTable;
  /** Optional blockquote block (e.g. a copy-paste template); one entry per line, '' = blank line. */
  quote?: string[];
}

export interface TopicArticle {
  id: PublicPageId;
  kicker: string;
  title: string;
  shortDesc: string;
  readTime: string;
  updatedAt: string;
  featuredImage?: string;
  featuredImageAlt?: string;
  intro: string;
  /**
   * Optional "Kısa Cevap" (short answer) box shown right after the hero: a 2-3 sentence
   * direct answer plus optional step bullets. Helps featured snippets / AI overviews.
   */
  summary?: { text: string; steps?: string[] };
  /** Extra lead paragraphs shown under the intro (before the body card). */
  introExtra?: string[];
  /** Second photo shown inside the article body (blog posts). */
  secondaryImage?: string;
  secondaryImageAlt?: string;
  sections: ArticleSection[];
  /** In-content links to related site pages (blog posts link to tools/guides). */
  internalLinks?: PublicPageId[];
}

export const BLOG_IMAGE_BASE = '/src/assets/images/blog';
export const HERO_IMAGE = heroImage;
export const SECTORS_IMAGE = '/src/assets/images/topic_sectors_workplace_1797788434137.jpg';
export const MOBILE_IMAGE = '/src/assets/images/topic_mobile_calendar_1797788433957.jpg';

export const TOPIC_ARTICLES: TopicArticle[] = [
  {
    id: 'topic-sektorler',
    kicker: 'Geniş Kullanım Alanı',
    title: 'Vardiyalı Çalışılan Tüm İşyerleri İçin Tek Platform',
    shortDesc:
      'Sağlık ve güvenlikten sanayi, havacılık, denizcilik, enerji, bilişim ve hizmet sektörüne kadar 50’den fazla meslek grubuna uyarlanabilir yapı.',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    featuredImage: SECTORS_IMAGE,
    featuredImageAlt:
      'Farklı sektörlerdeki vardiya ekiplerinin düzenli çalışma planlamasını temsil eden aydınlık operasyon merkezi',
    intro:
      'Vardiya ve nöbet çizelgesi hazırlamak yalnızca tek bir sektöre özgü bir ihtiyaç değildir. Kesintisiz hizmet üreten kamu kurumları, üretim tesisleri, ulaşım ağları, enerji santralleri ve hizmet işletmelerinin tamamı her ay düzenli ve adil planlamaya ihtiyaç duyar. Otomatik Vardiya, kurumdan kuruma değişen sabit kalıplara bağlı kalmadan her işyerinin kendi çalışma düzenini kurmasına imkân tanır.',
    sections: [
      {
        heading: 'Sağlık ve Acil Yardım Birimleri',
        paragraphs: [
          'Hastanelerin acil servis, yoğun bakım, yataklı servis, ameliyathane ve laboratuvar birimleri kesintisiz çalışır. Hemşire, doktor, paramedik, ATT, ebe, anestezi teknikeri, radyoloji teknikeri, diyaliz teknikeri, perfüzyonist, eczacı, fizyoterapist ve hasta bakıcı ekipleri kendi vardiya ve dinlenme tercihlerine göre dengeli çizelge oluşturabilir.',
        ],
      },
      {
        heading: 'Kamu Güvenliği ve Acil Durum Ekipleri',
        paragraphs: [
          'Polis merkezleri, jandarma birlikleri, itfaiye istasyonları, zabıta ekipleri, özel güvenlik birimleri, sahil güvenlik, gümrük muhafaza, infaz ve koruma memurları, AFAD arama kurtarma ve 112 çağrı merkezi operatörleri düzenli vardiya döngülerine ihtiyaç duyar. Hafta içi, hafta sonu ve resmi tatil günleri için ayrı kişi sayıları belirlenerek kesintisiz güvenlik planlaması yapılabilir.',
        ],
      },
      {
        heading: 'Ulaşım, Havacılık, Denizcilik ve Lojistik',
        paragraphs: [
          'Hava trafik kontrolörleri, pilotlar, kabin memurları, uçak bakım teknisyenleri, yer hizmetleri ekipleri, gemi kaptanları, gemi makinistleri, liman operatörleri, demiryolu makinistleri, metro/otobüs sürücüleri, ambulans şoförleri ve depo-lojistik ekipleri gece ve hafta sonu vardiyalarını tek tablodan adil biçimde yönetebilir.',
        ],
      },
      {
        heading: 'Sanayi, Enerji, Bilişim ve Hizmet Sektörü',
        paragraphs: [
          'Fabrika üretim operatörleri, CNC operatörleri, kalite kontrol uzmanları, enerji santrali operatörleri, elektrik ve makine bakım teknisyenleri, sistem ve ağ yöneticileri (IT), siber güvenlik analistleri (SOC), çağrı merkezi temsilcileri, otel resepsiyonistleri, aşçılar, garsonlar ve fırın ustaları dahil olmak üzere 50’den fazla meslek grubu ve özel (“Diğer”) iş kolları desteklenir.',
        ],
      },
    ],
  },
  {
    id: 'topic-adalet',
    kicker: 'Adalet ve Şeffaflık',
    title: 'Adil Çalışma Saati ve İş Yükü Dengesi',
    shortDesc:
      'Çalışanların aylık yükü dengeli dağıtılır; ekip içi saat farkı yöneticinin belirlediği sınırlar içinde tutulur.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Aylık çizelgelerde en sık tartışma yaratan konu, bazı çalışanların diğerlerinden belirgin şekilde fazla ya da eksik çalışmasıdır. Otomatik Vardiya, kurumunuzun aylık takvimini ve izin kayıtlarını dikkate alarak çalışma saatlerini ekip içinde mümkün olan en dengeli biçimde paylaştırmaya yardımcı olur.',
    sections: [
      {
        heading: 'Yöneticinin Belirlediği Denge Sınırları',
        paragraphs: [
          'Her kurumun yoğunluğu ve personel sayısı farklıdır. Bu nedenle en az çalışanla en çok çalışan arasında ne kadar saat farkına izin verileceği yönetici tarafından kurulumda belirlenir ve ihtiyaç duyulduğunda ayarlardan güncellenir.',
        ],
      },
      {
        heading: 'İzin ve Boşluk Günlerinin Otomatik Dikkate Alınması',
        paragraphs: [
          'Yıllık izin, idari izin ve çalışanların talep ettiği boşluk günleri planlamaya otomatik olarak yansıtılır. Böylece planlanan izinler korunurken kalan vardiyalar ekip içinde hakkaniyetli biçimde dağıtılır.',
        ],
      },
      {
        heading: 'Sade Özetler ve Rol Bazlı Görünüm',
        paragraphs: [
          'Yönetici, ekip genelindeki dengeyi ve saat dağılımını ayrıntılı olarak izleyebilir. Çalışanlar ise paylaşılan çizelgenin sağ tarafında kendi toplam çalışma sürelerini ve aylık durumlarını karmaşadan uzak biçimde görebilir.',
        ],
      },
    ],
  },
  {
    id: 'topic-ekip',
    kicker: 'Ekip İletişimi',
    title: 'Ekip Sistemi, Oturum Kodu ve Taslak Paylaşımı',
    shortDesc:
      'Yönetici tek seferde oturum kodu oluşturur. Çalışanlar takvimden taleplerini gönderir, izin ve boşluklar ekip içinde görünür; liste yalnızca yönetici paylaştığında açılır.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    featuredImage: MOBILE_IMAGE,
    featuredImageAlt:
      'Aydınlık bir masada telefon üzerinden aylık vardiya ve izin takvimini kontrol eden çalışan',
    intro:
      'Kâğıt listeler ve mesajlaşma gruplarında kaybolan izin talepleri planlama süresini uzatır. Otomatik Vardiya’da her ekip için benzersiz bir 6 haneli oturum kodu oluşturulur; yönetici ve çalışanlar kendi rollerine göre sade arayüzlerde çalışır.',
    sections: [
      {
        heading: 'Takvimden Talep Toplama ve Ekip İçi İzin Görünürlüğü',
        paragraphs: [
          'Çalışanlar hesaplarına girdiklerinde açılan takvimden istedikleri günleri seçip izin, boşluk veya vardiya talebinde bulunabilir. Yıllık izin ve boşluk talepleri ekip içinde görünür olduğu için çalışanlar talep göndermeden önce arkadaşlarının planladığı tarihleri görebilir.',
        ],
      },
      {
        heading: 'Taslak ve “Çalışanlarla Paylaş” Kontrolü',
        paragraphs: [
          'Yöneticinin hazırladığı veya otomatik dağıttığı yeni çizelge ilk aşamada taslak olarak kalır ve yalnızca yöneticiye görünür. Yönetici hücreleri elle düzenleyip beğenmezse yeniden dağıtabilir. Çizelge son hâlini aldığında Çalışanlarla Paylaş tuşuna basılarak ekibe açılır; sonraki düzenlemeler tekrar paylaşılana kadar çalışanların ekranındaki onaylı sürüm korunur.',
        ],
      },
      {
        heading: 'Bilgisayarda Web, Telefonda Mobil Görünüm',
        paragraphs: [
          'Yönetici ve çalışan ekranları masaüstü bilgisayarlarda geniş tablo düzeniyle, cep telefonlarında ise dokunmatik yatay kaydırmalı takvim görünümüyle çalışır. Mobil görünümde özet saat sütunları listenin en sağında yer alır ve istendiğinde kaydırılarak incelenir.',
        ],
      },
    ],
  },
  {
    id: 'topic-vardiya',
    kicker: 'Esnek Vardiya Mimarisi',
    title: 'Kurumunuza Göre Uyarlanabilir Vardiya Tanımlama',
    shortDesc:
      'Tekli mesai düzeninden gündüz-gece ikili sisteme ve çoklu özel vardiya yapılarına kadar kurumunuza uygun esnek kurulum.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Her işletmenin günlük çalışma ritmi ve vardiya süresi farklıdır. Kimi ekipler yalnızca gündüz mesaisi yaparken kimileri gece nöbeti, ara vardiya veya çoklu vardiya düzeni kullanır. Otomatik Vardiya’da vardiya sayısını ve isimlerini kurumunuzun işleyişine göre kendiniz belirlersiniz.',
    sections: [
      {
        heading: 'Standart ve Özel Vardiya İsimlendirme',
        paragraphs: [
          'Vardiya sayısını seçtiğiniz anda ilgili saat aralıkları ve kadro kutuları otomatik oluşur. İhtiyacınıza göre gündüz, gece, aracı veya tamamen özel adlandırdığınız vardiyalar tanımlayabilir ve hangilerinin gece nöbeti sayılacağını belirleyebilirsiniz.',
        ],
      },
      {
        heading: 'Hafta İçi, Hafta Sonu ve Özel Gün Kadrosu',
        paragraphs: [
          'Her vardiya için hafta içi çalışacak kişi sayısı ile hafta sonu ve resmi tatillerde çalışacak kişi sayısı ayrı ayrı girilir. Çizelge üzerinde herhangi bir gün başlığına tıklanarak yalnızca o güne özel kişi sayısı veya idari izin durumu da hızlıca güncellenebilir.',
        ],
      },
    ],
  },
  {
    id: 'topic-gunasiri',
    kicker: 'Sağlıklı Çalışma Kuralları',
    title: 'Dinlenme Dengesi ve Esnek Çalışma Kuralları',
    shortDesc:
      'Gece vardiyası sonrası dinlenme, art arda nöbet sınırları ve izin çevresindeki boşluk tercihleri kurumunuzun kurallarına göre ayarlanır.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'İyi bir çizelge yalnızca toplam saat eşitliğine değil, çalışanların sağlıklı dinlenme aralıklarına da dikkat eder. Otomatik Vardiya’da dinlenme ve aralık kuralları katı tek tip bir kalıp yerine yöneticinin tercihlerine göre şekillenir.',
    sections: [
      {
        heading: 'Gece Vardiyası Sonrası Dinlenme',
        paragraphs: [
          'Gece nöbeti olarak tanımlanan vardiyalardan çıkan çalışanların ertesi gün dinlenmesi otomatik olarak gözetilir; böylece yorucu ve kesintisiz çalışma zincirleri önlenir.',
        ],
      },
      {
        heading: 'Art Arda Nöbet ve Boşluk Dengesi',
        paragraphs: [
          'Yönetici, çalışanların art arda ne sıklıkta gece nöbeti tutabileceğini ve üst üste kaç gün boş kalabileceğini kendi biriminin çalışma düzenine göre belirler. Otomatik dağıtım motoru bu sınırları dikkate alarak planlama yapar.',
        ],
      },
      {
        heading: 'Yıllık İzin ve Hafta Sonu Tercihleri',
        paragraphs: [
          'Kurumunuzun uygulamasına göre yıllık izin öncesi ve sonrası hafta sonlarının boş bırakılıp bırakılmayacağı yönetici tarafından her liste öncesinde seçilebilir.',
        ],
      },
    ],
  },
  {
    id: 'topic-takvim',
    kicker: 'Otomasyon ve Çıktı',
    title: 'Otomatik Takvim, İdari İzin, Yazdırma ve CSV Çıktısı',
    shortDesc:
      'Gerçek takvimden günleri ve tatilleri otomatik getirir; güne özel idari izin eklemeye, A4 yatay yazdırmaya ve Excel uyumlu CSV indirmeye olanak tanır.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Her ay yeniden günleri ve resmi tatilleri takvimden tek tek işaretlemek zaman kaybı ve hata kaynağıdır. Otomatik Vardiya seçtiğiniz ay ve yıl için gerçek takvimi anında oluşturur ve kurumunuza özel değişikliklere esneklik tanır.',
    sections: [
      {
        heading: 'Takvim Yönetimi ve İdari İzin Desteği',
        paragraphs: [
          'Hafta sonları ve resmi tatiller takvimde otomatik işaretlenir. Kurumunuzda sonradan duyurulan bir idari izin veya özel gün olduğunda, yönetici ilgili günün başlığına tıklayarak o günü idari izin olarak işaretleyebilir ve kendi kurumunun uygulamasına göre gerekli ayarı hızlıca yapabilir.',
        ],
      },
      {
        heading: 'Yazdırma Önizleme ve Dosya İndirme',
        paragraphs: [
          'Hazırlanan çizelgeyi panoya asmak veya arşivlemek için A4 yatay formatta Yazdırma Önizleme ekranı sunulur. İsterseniz doğrudan yazdırabilir, yazdırılabilir belge olarak kaydedebilir veya Excel’de açılabilir UTF-8 CSV çıktısı alabilirsiniz.',
        ],
      },
    ],
  },
  {
    id: 'rehber-haftalik-izin',
    kicker: 'Rehber · Haftalık İzin',
    title: 'Haftalık İzin ve Vardiya Kuralları',
    shortDesc:
      'Çalışan bazında haftalık izin: günü sayısı (1 veya 2) ve izin tipi (hafta içi, hafta sonu, rastgele) kombinasyonu nasıl çalışır, vardiya listesine nasıl yansır?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Her çalışanın haftalık dinlenme düzeni aynı olmak zorunda değildir. Otomatik Vardiya, her kişi için ayrı bir “Haftalık izin günü sayısı” (1 veya 2) alanı ve bir izin tipi (hafta içi, hafta sonu, rastgele) sunar; böylece listeyi hazırlarken kiminin hafta içi, kiminin hafta sonu dinleneceğini tek tek belirleyebilirsiniz. Bu alanlar hem hesapsız Hızlı Liste ekranında hem de ekip alanında aynı şekilde çalışır.',
    sections: [
      {
        heading: 'İki alan: gün sayısı ve izin tipi',
        paragraphs: [
          'Her çalışanın adının yanında iki alan vardır: “Haftalık izin günü sayısı” (1 veya 2) ve izin tipi. İzin tipini ve gün sayısını birlikte seçersiniz; kombinasyon çizelgeye şöyle yansır:',
        ],
        bullets: [
          'Hafta içi + 1 gün: Kişiye her hafta, hafta içi (Pazartesi–Cuma) günlerden birinde bir izin günü verilir.',
          'Hafta içi + 2 gün: Kişiye her hafta, hafta içi günlerden seçilen iki izin günü verilir.',
          'Hafta sonu + 1 gün: Kişiye her hafta, hafta sonundan (Cumartesi–Pazar) bir gün izin verilir.',
          'Hafta sonu + 2 gün: Kişinin haftalık izni tüm hafta sonuna (Cumartesi ve Pazar) denk getirilir.',
          'Rastgele: Haftalık sabit bir gün zorlanmaz; izin günleri ay boyunca zorunlu, çalışılan ve fazla mesai dengesine göre dağıtılır. Bu tipte gün sayısı etkisizdir ve varsayılan davranış budur.',
        ],
      },
      {
        heading: 'Hangi düzeni kime verelim?',
        paragraphs: [
          'Hafta içi 1 veya 2 gün, dinlenme gününün belirli bir aralığa düşmesi gereken kişiler için uygundur. Hafta sonu tipi (1 ya da 2 gün), idari kadro ya da hafta sonu daha az çalışması beklenen personel için kullanışlıdır. Kurum düzeniniz belirli bir gün zorunluluğu getirmiyorsa Rastgele seçeneği en dengeli sonucu verir: motor izinleri, kimsenin yükü diğerlerinden fazla olmayacak şekilde kendisi yayar.',
          'Seçimi sonradan değiştirip listeyi yeniden oluşturabilirsiniz. “Çizelgeyi Yenile” dediğinizde de bu seçenekler korunur; yalnızca aynı kurallar içinde farklı bir dağıtım denenir.',
        ],
      },
      {
        heading: 'İzin günü puantaja nasıl yansır?',
        paragraphs: [
          'Haftalık izin günü, o kişinin o gün için zorunlu saatinden düşülür; yani dinlenme günü fazla mesai farkını olumsuz etkilemez. Böylece daha çok izin alan biriyle daha az izin alan biri, çalıştıkları saate göre adil biçimde kıyaslanır. Fazla mesai sütunu yine yalnızca çalışılan saat ile zorunlu saat arasındaki farkı gösterir.',
          'Bu düzen, yıllık izin kuralıyla çakışmaz: Yıllık izin hafta sonuna veya resmî tatile denk geldiğinde zaten 0 saat sayılır. Haftalık izin ise kişinin düzenli dinlenme günüdür ve bu kuralın yerine geçmez, onunla birlikte çalışır.',
        ],
      },
    ],
  },
  {
    id: 'rehber-yillik-mesai',
    kicker: 'Rehber · İzin ve Mesai',
    title: 'Yıllık İzin ve Fazla Mesai Hesabı',
    shortDesc:
      'Yıllık izin hafta sonu ve resmî tatilde neden 0 saat sayılır, fazla mesai farkı 8 saatlik merdiven mantığıyla kişiler arasında nasıl dengelenir?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Vardiyalı bir listede en çok tartışılan konu, kimin ne kadar fazla çalıştığıdır. Otomatik Vardiya bunu “çalışılan saat eksi zorunlu saat” olarak tek bir sayıya indirger ve dağıtımı bu farkı kişiler arasında olabildiğince eşitleyecek şekilde yapar.',
    sections: [
      {
        heading: 'Zorunlu saat nasıl bulunur?',
        paragraphs: [
          'Her günün bir zorunlu saati vardır: hafta içi günler 8 saat, arife günleri 5 saat, hafta sonları ve resmî tatiller 0 saat. Bir kişinin dönemdeki zorunlu saati, bu günlerin toplamıdır. İzin, rapor ve not günleri kişinin zorunlu saatinden düşülür; böylece izinli olduğu gün için fazladan çalışması beklenmez.',
        ],
      },
      {
        heading: 'Yıllık izin hafta sonu ve tatilde 0 saattir',
        paragraphs: [
          'Yıllık izin yalnızca normalde çalışılması gereken günlerde saat düşürür. Hafta sonuna veya resmî tatile denk gelen bir yıllık izin günü 0 saat sayılır; çünkü o gün için zaten çalışma yükümlülüğü yoktur. Bu kural, hafta sonu bir çalışan yıllık izne ayrılmış görünse bile onun puantajını haksız yere şişirmeyi önler.',
        ],
      },
      {
        heading: 'Fazla mesai farkı ve 8 saatlik merdiven',
        paragraphs: [
          'Fazla mesai = çalışılan saat − zorunlu saat. Pozitif değer, kişinin zorunludan fazla çalıştığını gösterir. Dağıtım, bu farkı tüm çalışanlar için birbirine yaklaştırmaya çalışır.',
          'Vardiya saatleri çoğu zaman 8’in katı olduğundan (8, 16, 24 saat), fark da doğal olarak 8 saatlik basamaklar hâlinde oluşur. Buna “8 saatlik merdiven” denir: motor, farkı sıfırdan başlayıp 8, 16, 24 … şeklinde en yakın basamakta tutmaya çalışır. Yönetici bir üst sınır belirlerse (örneğin 16 saat), dağıtım farkı o sınırın altında tutmaya uğraşır; tutturamazsa liste yine oluşturulur ve nedeni kişi bazında yazılır.',
          '“En fazla fazla mesai farkı” değeri artık hesap açılışında sorulmaz; yönetici bu ayarı istediği zaman Profil ve Ayarlar ekranından değiştirebilir. Boş ya da 0 bırakmak “otomatik” demektir: motor en esnek dağıtımı seçer.',
        ],
      },
    ],
  },
  {
    id: 'rehber-liste-hazirlama',
    kicker: 'Rehber · Uygulama',
    title: 'Vardiyalı Çalışma Listesi Hazırlama',
    shortDesc:
      'Güvenlik, fabrika, çağrı merkezi, mağaza, lojistik ve sağlık gibi tüm sektörler için adım adım, pratik vardiya listesi hazırlama rehberi.',
    readTime: '5 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'İster özel güvenlikte, ister fabrikada, çağrı merkezinde, mağazada, lojistikte ya da sağlıkta çalışın, iyi bir vardiya listesinin mantığı aynıdır: ihtiyacı doğru belirle, kuralları net koy, yükü adil dağıt. Aşağıdaki adımlar sektör fark etmeksizin işe yarar.',
    sections: [
      {
        heading: '1. İhtiyacı belirleyin',
        paragraphs: [
          'Önce her vardiyada her gün kaç kişinin gerektiğini yazın. Gündüz ve gece ihtiyacı farklıysa ayrı ayrı girin; hafta sonu veya resmî tatillerde kadro değişiyorsa “Hafta sonu kişi” alanını doldurun. Çağrı merkezinde yoğun saatler için ara vardiya, fabrikada üç vardiya düzeni, güvenlikte 12/24 veya 24/48 gibi düzenler bu alanlarla kurulur.',
        ],
      },
      {
        heading: '2. Dönemi ve kuralları seçin',
        paragraphs: [
          'Listenin 1 hafta, 2 hafta, 1 ay ya da 3 ay olacağını belirleyin. Ardından dinlenme kurallarını koyun: gece nöbetinden sonra boş gün, art arda en fazla kaç günaşırı nöbet ve kişiler arasındaki en yüksek fazla mesai farkı. Bu kurallar bir kez ayarlanır, her dönemde aynı kalır.',
        ],
      },
      {
        heading: '3. Haftalık izin düzenini kişi bazında verin',
        paragraphs: [
          'Her çalışan için haftalık izin günü sayısını (1 veya 2) ve izin tipini (hafta içi, hafta sonu ya da rastgele) belirleyin. Örneğin mağazada hafta sonu yoğun olan bir personele hafta içi izin, idari bir çalışana hafta sonu izni verebilirsiniz. Bu alanlar listeyi hazırlarken otomatik uygulanır.',
        ],
      },
      {
        heading: '4. Talepleri ve izinleri işaretleyin',
        paragraphs: [
          'Yıllık izin, rapor ve boşluk günlerini çizelgeye girin. Ekip alanında çalışanlar bu talepleri kendileri gönderebilir; onaylanan talepler çizelgeye kilitli olarak işlenir ve dağıtımda korunur. Elle girdiğiniz her hücre, listeyi yeniden oluştursanız bile değişmez.',
        ],
      },
      {
        heading: '5. Oluşturun, kontrol edin, paylaşın',
        paragraphs: [
          'Listeyi oluşturun ve özet satırını kontrol edin: nöbet, mesai ve fazla mesai farkı kişiler arasında dengeli mi? Beğenmezseniz “Çizelgeyi Yenile” ile aynı kurallar içinde farklı bir dağıtım deneyin. Son hâlini panoya kopyalayabilir, A4 yatay yazdırabilir veya CSV olarak indirebilirsiniz. Ekip alanında “Çalışanlarla Paylaş” dediğinizde liste ekibe açılır.',
        ],
      },
    ],
  },
];

/**
 * Blog posts live on real /blog/<slug> paths and reuse the TopicArticle renderer
 * (with table + ordered-list + inline-bold support). Body text is kept verbatim;
 * **bold** and `brand` markers are rendered inline by PublicSite.
 */
export const BLOG_POSTS: TopicArticle[] = [
  {
    id: 'blog-ebe-hemsire',
    kicker: 'Sağlık',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-ebe-hemsire.jpg`,
    featuredImageAlt: 'Hastane servisinde aylık nöbet listesini inceleyen ebe ve hemşireler',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-ebe-hemsire-2.jpg`,
    secondaryImageAlt: 'Yataklı serviste gece vardiyasında görev yapan hemşire',
    title: 'Ebe ve Hemşirelerde Vardiya ve Nöbet Listesi Nasıl Dengelenir?',
    shortDesc:
      'Ebe ve hemşirelerde gece vardiyası, hafta sonu ve izin dengesini koruyan adil bir nöbet listesi nasıl kurulur?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Hastane koridorunda en çok tartışılan kağıt, çoğu zaman hasta dosyası değil, panoya asılan aylık **nöbet listesi** olur. Özellikle kadın doğum, yeni doğan ve yataklı servislerde çalışan ebeler ile hemşireler için mesele yalnızca ay sonunda kaç saat çalışıldığı değildir; o saatlerin hangi günlere, hangi gecelere ve kaç tane hafta sonuna denk geldiğidir.',
    introExtra: [
      'Kağıt kalemle veya Excel hücresi boyayarak yapılan klasik bir **hemşire vardiya listesi**, ilk hafta sorunsuz görünür. İkinci hafta bir rapor gelir, bir yıllık izin eklenir, biri eğitim için şehir dışına çıkar ve bütün tablo domino taşı gibi devrilir.',
    ],
    sections: [
      {
        heading: 'Sahadaki gerçek sancılar',
        paragraphs: [],
        bullets: [
          '**Üst üste gelen gece vardiyaları:** Bir personele ayda dört gece yazılırken diğerine yedi gece yazıldığında serviste kırgınlık kaçınılmaz olur. Uyku düzeni bozulan ebe veya hemşirenin sabah ilaç hazırlığında hata riski büyür.',
          '**Hafta sonu adaletsizliği:** "Ben geçen ay üç cumartesi çalıştım, bu ay yine ben mi?" cümlesi neredeyse her serviste duyulur.',
          '**Rapor ve yıllık izin karmaşası:** Yıllık iznin hafta sonuna veya resmi tatile denk geldiği durumlarda saat hesabı elle yapıldığında eksikler ya da fazlalıklar karışır.',
          '**WhatsApp üzerinden sürekli değişiklik:** Onaylı liste yerine gruptan atılan ekran görüntüleri kimin hangi shift\'te olduğunu bulanıklaştırır.',
        ],
      },
      {
        heading: 'Adil bir çizelgede nelere dikkat edilmeli?',
        paragraphs: [
          'Sağlıklı bir servis planlamasında önce aylık zorunlu çalışma süresi netleştirilmelidir. Ardından **gündüz vardiyası** ve **gece vardiyası** kişi sayıları servis yoğunluğuna göre sabitlenir. Kişi bazlı haftalık izin günleri (1 gün, 2 gün veya esnek dağılım) baştan tanımlanmadığında, sorumlu hemşire her itirazda listeyi baştan yazmak zorunda kalır.',
        ],
        table: {
          headers: ['Kontrol Kalemi', 'Elle / Excel Yaklaşımı', 'Planlı Sistem Yaklaşımı'],
          rows: [
            ['Gece / gündüz dengesi', 'Göz kararı dağıtım', 'Herkese görünür saat ve mesai sütunu'],
            ['Haftalık izin takibi', 'Sonradan eklenen yamalar', 'Kişi bazlı izin tipi ve gün sayısı kuralı'],
            ['Yıllık izin ve tatil hesabı', 'Karışan manuel toplama', 'Tutarlı zorunlu / çalışılan / fazla mesai özeti'],
            ['Liste paylaşımı', 'Dağınık WhatsApp mesajları', 'Tek ekranda güncel ve onaylı ekip görünümü'],
          ],
        },
      },
      {
        heading: 'otomatikvardiya.com bu yükü nasıl azaltır?',
        paragraphs: [
          '`otomatikvardiya.com`, özellikle sağlık ekiplerinin ay sonunda saatlerce uğraştığı çizelge işini sadeleştirmek için tasarlanmıştır. Hızlı Liste ekranında üye olmadan bile zorunlu çalışma saatini ve izin kurallarını belirleyip saniyeler içinde taslak bir **vardiya listesi** üretebilirsiniz. Çıktıda herkesin **Zorunlu / Çalışılan / Fazla Mesai** sütunlarını yan yana görmek, servisteki "kime fazla yazıldı?" tartışmasını en baştan bitirir.',
          'Ekip yönetimi modunda ise sorumlu hemşire ve çalışanlar aynı çizelgeyi takip eder; devir teslim öncesi kimin nöbette olduğu netleşir. Böylece pazar akşamları saatlerce Excel düzeltmek yerine dinlenmeye zaman kalır.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'kullanim-hastane', 'rehber-haftalik-izin', 'rehber-yillik-mesai', 'sss'],
  },
  {
    id: 'blog-anestezi',
    kicker: 'Sağlık',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-anestezi.jpg`,
    featuredImageAlt: 'Ameliyathanede shift planına göre vakaya hazırlanan anestezi ekibi',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-anestezi-2.jpg`,
    secondaryImageAlt: 'Ameliyathanede monitör ve cihaz kontrolü yapan anestezi teknikeri',
    title: 'Anestezi Ekiplerinde Ameliyathane Shift ve İcap Planlaması',
    shortDesc:
      'Anestezi ekiplerinde icap, gece nöbeti ve vardiya çakışmasını önleyen ameliyathane shift planı nasıl kurulur?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Ameliyathane, hastanenin saat gibi işlemesi gereken en hassas birimlerinden biridir. Sabah ilk vakanın masaya alınacağı saat bellidir; ancak o an odada görevli anestezi teknikeri veya doktoru eksikse, tek bir **vardiya çakışması** bile bütün günün ameliyat programını kaydırabilir.',
    introExtra: [
      'Anestezi ekiplerinin vardiya düzeni diğer servislerden biraz daha karmaşıktır. Çünkü burada yalnızca gündüz mesaisi ve gece nöbeti değil; acil vakalar için icap düzeni, uzayan ameliyatlar nedeniyle oluşan **vardiya-üstü** çalışmalar ve oda bazlı görev dağılımı bir arada yürür.',
    ],
    sections: [
      {
        heading: 'Anestezi listelerinde en sık yapılan hatalar',
        paragraphs: [],
        ordered: true,
        bullets: [
          '**İcap ve aktif nöbetin üst üste binmesi:** Aynı kişinin hem uzayan gündüz ameliyatına hem de gece acil çağrısına yazılması ciddi yorgunluk yaratır.',
          '**Belirsiz devir listesi:** Önceki vardiyadan kalan cihaz kontrolü, ilaç stoku veya yarım kalan vaka bilgisi yeni ekibe net aktarılmadığında sabah brifingi uzar.',
          '**Yedeksiz izin onayı:** İki kıdemli teknikerin aynı haftaya izin yazılması, özellikle kalp-damar veya beyin cerrahisi gibi özellikli vakalarda ekibi kilitler.',
          '**Görünmeyen fazla mesai:** Ameliyatın 17.00\'de değil 19.30\'da bitmesi sık yaşanır; bu ek süreler çizelgeye düzenli işlenmezse ay sonunda hesap tutmaz.',
        ],
      },
      {
        heading: 'Düzenli bir ameliyathane shift planı nasıl kurulur?',
        paragraphs: [
          'İyi bir **shift planı**, önce odaların ihtiyaç duyduğu asgari kişi sayısını sabitler. Hafta içi yoğun elektif vaka günleri ile hafta sonu acil nöbet kadrosu ayrı ayrı tanımlanır. Ardından herkesin aylık zorunlu saati, izin günü ve **shift kuralı** tek bir tabloya işlenir.',
          'Devir saatinde ise kısa ama eksiksiz bir **devir listesi** kullanılır: arızalı monitör var mı, hangi odada ek hazırlık gerekiyor, acil stokta eksik var mı? Bu netlik, anestezi ekibinin sabahki ilk 15 dakikasını çok daha güvenli hale getirir.',
        ],
      },
      {
        heading: 'otomatikvardiya.com ile ameliyathane düzeni',
        paragraphs: [
          '`otomatikvardiya.com` üzerinde ameliyathane ve anestezi ekiplerine uygun zorunlu çalışma süresi (40, 45, 48 saat veya özel saat) kolayca tanımlanabilir. Taslak oluştururken fazla mesai ve eksik çalışma saatleri net biçimde göründüğü için kimsenin sırtına gizli yük binmez. Onaylanan liste ekip ekranında paylaşıldığında herkes kendi gününü, nöbetini ve izinlerini tek bakışta görür.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'rehber-liste-hazirlama', 'topic-vardiya', 'sss'],
  },
  {
    id: 'blog-polis',
    kicker: 'Güvenlik & Acil',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-polis.jpg`,
    featuredImageAlt: 'Polis merkezinde devriye vardiya düzenini planlayan ekip',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-polis-2.jpg`,
    secondaryImageAlt: 'Gece devriyesinde görev yapan polis ekibi',
    title: 'Polis Merkezi ve Devriye Ekiplerinde Adil Vardiya Düzeni',
    shortDesc:
      'Karakol ve devriye ekiplerinde dönüşümlü vardiyayı ve gece yükünü dengeleyen adil bir nöbet listesi nasıl kurulur?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Polislik mesleğinde vardiya, yalnızca bir çalışma saati tablosu değildir; şehrin güvenliği ve ekip personelinin dinlenme dengesi arasındaki ince çizgidir. Karakol hizmeti, devriye araçları, koruma noktaları ve olay yeri müdahale ekipleri kesintisiz çalıştığı için **rotating shift** (dönüşümlü vardiya) kaçınılmazdır.',
    introExtra: [
      'Sahada en çok duyulan şikayetlerin başında, vardiya düzeninin kağıt üstünde adil görünüp pratikte aynı kişileri yorması gelir. Özellikle ani ek görevler, maç/etkinlik tedbirleri ve raporlu personel nedeniyle değişen **nöbet listesi**, iyi yönetilmezse ciddi **vardiya yorgunluğu** doğurur.',
    ],
    sections: [
      {
        heading: 'Karakol ve devriyede öne çıkan planlama sorunları',
        paragraphs: [],
        bullets: [
          '**Devir saatinde araç ve telsiz gecikmesi:** Bir önceki ekip vardiya değişimi sırasında görevi zamanında teslim edemezse yeni ekip sahaya geç çıkar.',
          '**İzin günlerinin parçalanması:** Haftalık izinlerin düzensiz ve habersiz değişmesi, personelin ailesiyle zaman planlamasını imkansız hale getirir.',
          '**Eşit olmayan gece yükü:** Devriye ekiplerinde gece görevi sayısı dengelenmediğinde motivasyon hızla düşer.',
          '**Ek görevlerin hesaba katılmaması:** Hafta içi alınan ekstra görevler aylık toplam saate yansıtılmazsa fazla mesai adaleti bozulur.',
        ],
      },
      {
        heading: 'Daha sürdürülebilir bir polis vardiya listesi',
        paragraphs: [
          'Adil bir **vardiya listesi** kurmanın ilk adımı, her nöbet noktası için gereken minimum kişi sayısını netleştirmektir. Ardından ekipteki personelin zorunlu haftalık süresi ve izin düzeni sabitlenir. Ani bir değişiklik gerektiğinde tüm tabloyu silip baştan yazmak yerine, kimin hangi gün müsait olduğunu ve aylık saat durumunu görebilmek amire büyük hız kazandırır.',
        ],
        table: {
          headers: ['Nöbet Unsuru', 'Riskli Uygulama', 'Daha Sağlıklı Uygulama'],
          rows: [
            ['Vardiya değişimi', 'Son dakika telefonla haber', 'Önceden yayınlanmış net çizelge'],
            ['Gece / gündüz oranı', 'Aynı ekibin sürekli geceye kalması', 'Dönüşümlü ve saat dengeli dağılım'],
            ['Fazla mesai', 'Kayıtsız kalan ek görevler', 'Çalışılan ve fazla mesai sütunuyla net takip'],
          ],
        },
      },
      {
        heading: 'otomatikvardiya.com sahada ne sağlar?',
        paragraphs: [
          '`otomatikvardiya.com`, vardiya amirlerinin ve planlama sorumlularının saatlerce çizelge dengelemekle uğraşmasını önler. Zorunlu çalışma süresi ve izin günü kuralları girildiğinde sistem dengeli bir taslak çıkarır. Böylece hem eksik kalan günler hem de +8 saat gibi fazla mesai dengeleri gözün önünde olur; personel de kendi nöbetini ve izin günlerini şeffaf biçimde takip eder.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'topic-adalet', 'rehber-liste-hazirlama', 'sss'],
  },
  {
    id: 'blog-itfaiye',
    kicker: 'Güvenlik & Acil',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-itfaiye.jpg`,
    featuredImageAlt: 'İtfaiye istasyonunda vardiya devri sırasında araç ve ekipman kontrolü',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-itfaiye-2.jpg`,
    secondaryImageAlt: 'Alarmla birlikte göreve hazırlanan itfaiye ekibi',
    title: 'İtfaiye İstasyonlarında Vardiya Devri ve Ekip Koordinasyonu',
    shortDesc:
      'İtfaiye istasyonlarında eksiksiz vardiya devri, yedek listesi ve dinlenme dengesiyle hazır ekip çizelgesi nasıl kurulur?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'İtfaiye istasyonunda alarm çaldığında saniyelerle yarışılır. Bu hızın arkasında ise neredeyse hiç hata kabul etmeyen bir **vardiya devri** kültürü vardır. Araçların su ve köpük seviyeleri, solunum tüpleri, hortum bağlantıları ve telsizler her değişimde eksiksiz kontrol edilmek zorundadır.',
    introExtra: [
      'Birçok istasyonda 24/48 veya benzeri uzun nöbet düzenleri uygulanır. Bu tür yoğun **night shift** ve gündüz birleşimlerinde asıl kritik konu, personelin tam dinlenmiş olarak göreve gelmesi ve izin/rapor durumlarında istasyonda boşluk oluşmamasıdır.',
    ],
    sections: [
      {
        heading: 'İstasyonda planlamayı zorlaştıran durumlar',
        paragraphs: [],
        ordered: true,
        bullets: [
          '**Şoför veya kurtarma uzmanı eksiği:** Sayı olarak kadro tam görünse bile, o vardiyada ağır vasıta ehliyetli şoför yoksa ekip eksik sayılır.',
          '**Yetersiz yedek listesi:** Ani hastalık veya mazeret izni çıktığında kimin çağrılacağı önceden belli değilse vardiya amiri telefon trafiğine gömülür.',
          '**Eksik devir listesi:** Araçtaki küçük bir arıza ya da eksik ekipman devirde söylenmezse, bir sonraki ekip olay yerinde zor durumda kalır.',
          '**Düzensiz izin planlaması:** Yıllık izinlerin aynı döneme yığılması yaz aylarında (yangın sezonunda) istasyonları zorlar.',
        ],
      },
      {
        heading: 'Sağlam bir itfaiye çizelgesi nasıl oluşturulur?',
        paragraphs: [
          'İyi bir istasyon çizelgesi, sadece toplam kişi sayısını değil, görev dengesini ve saat adaletini de korur. Haftalık/aylık zorunlu süreler önceden tanımlanır, resmi tatiller ve yıllık izinler tabloya temizce işlenir. Ayrıca her vardiyanın başında kısa bir **devir listesi** ile ekipman ve araç kontrolü standartlaştırılır.',
        ],
      },
      {
        heading: 'otomatikvardiya.com ile hızlı ve şeffaf planlama',
        paragraphs: [
          '`otomatikvardiya.com` üzerinde istasyon kadronuza göre kişi sayısını ve çalışma süresini girip hızlıca taslak **vardiya listesi** oluşturabilirsiniz. Hangi personelin kaç saat çalıştığı, kimin izinli olduğu ve kimin fazla mesaiye girdiği tek ekranda görülür. Böylece acil durumlara her zaman hazır ve dinç bir ekiple çıkmak kolaylaşır.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'rehber-liste-hazirlama', 'topic-gunasiri', 'sss'],
  },
  {
    id: 'blog-petrol',
    kicker: 'Lojistik & Enerji',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-petrol.jpg`,
    featuredImageAlt: 'Akaryakıt istasyonunda pompa ve market vardiyasında çalışan personel',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-petrol-2.jpg`,
    secondaryImageAlt: 'Gece vardiyasında akaryakıt istasyonu görevlisi',
    title: 'Petrol Ofisi Çalışanlarında Pompa, Market ve Kasa Vardiyası',
    shortDesc:
      'Akaryakıt istasyonlarında pompa, market ve kasa vardiyasını dengeleyen pratik bir vardiya sistemi nasıl kurulur?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Akaryakıt istasyonları, şehrin 7/24 yaşayan noktalarından biridir. Gece yarısı yakıt almaya gelen uzun yol şoföründen sabah işe yetişirken kahve alan müşteriye kadar tempo hiç düşmez. Bu yüzden bir **petrol ofisi vardiya sistemi** yalnızca kimin kaçta geleceğini değil, pompa sahası ile market kasasının aynı anda nasıl dengeleneceğini de çözmek zorundadır.',
    introExtra: [
      'İstasyonlarda en sık yaşanan problem, **shift değişimi** sırasında kasa ve pompa sayaçlarının birbirine girmesidir. Yoğun saatte hem yakıt verilip hem devir yapılmaya çalışıldığında ufak bir dikkatsizlik kasa açığına veya müşteri kuyruğuna yol açar.',
    ],
    sections: [
      {
        heading: 'İstasyonlarda sık görülen vardiya sorunları',
        paragraphs: [],
        bullets: [
          '**Pompa ve market kopukluğu:** İki tarafın izin günleri çakışınca sahada ya da kasada tek kişi kalır, iş yükü katlanır.',
          '**Gece vardiyası yorgunluğu:** Gece tek veya eksik personelle çalışmak hem güvenlik riskini hem de dikkat dağınıklığını artırır.',
          '**Kasa devri telaşı:** Değişim saatine 15–20 dakikalık net bir geçiş payı bırakılmadığında sayaç okuma ve Z raporu işleri aksar.',
          '**Adaletsiz hafta sonu dağılımı:** Hafta sonu yoğunluğu sürekli aynı çalışanlara yazıldığında istasyonda personel sirkülasyonu hızlanır.',
        ],
      },
      {
        heading: 'Petrol ofisi için pratik vardiya listesi ipuçları',
        paragraphs: [
          'Başarılı bir istasyon müdürü, hafta içi ve hafta sonu yoğunluğunu ayırır. Örneğin cuma akşamı ve pazar dönüş saatlerinde pompa sahasına ek destek koymak, hem hizmeti hızlandırır hem çalışanın stresini azaltır. Her çalışanın haftalık zorunlu saati (örneğin 45 veya 48 saat) ve izin günü baştan netleştiğinde **vardiya listesi** her hafta kavgasız biçimde çıkar.',
        ],
        table: {
          headers: ['Bölüm', 'Kritik Nokta', 'Öneri'],
          rows: [
            ['Pompa sahası', 'Araç yoğunluğu ve güvenlik', 'Pik saatlerde yeterli kişi sayısı'],
            ['Market / Kasa', 'Sayım ve Z raporu', 'Devir için net geçiş süresi'],
            ['Gece vardiyası', 'Dinlenme ve dikkat', 'Dengeli rotasyon ve adil izin'],
          ],
        },
      },
      {
        heading: 'otomatikvardiya.com istasyon müdürüne ne kazandırır?',
        paragraphs: [
          '`otomatikvardiya.com`, petrol ofisi ve akaryakıt istasyonları gibi kesintisiz çalışan işletmelerde haftalık/aylık çizelge hazırlama derdini dakikalara indirir. Hızlı Liste üzerinden zorunlu saati, vardiya kişi sayılarını ve izin günlerini girerek dengeli bir tablo üretebilirsiniz. Fazla mesai ve eksik çalışma sütunları sayesinde hem istasyonun bütçesi hem de çalışanların hakkı net biçimde korunur; kimse ay sonunda "ben kaç saat çalıştım?" diye kafa yormaz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'rehber-liste-hazirlama', 'topic-adalet', 'sss'],
  },
  {
    id: 'blog-acil-triyaj',
    summary: {
      text: 'Acil serviste nöbet listesi, triyaj alanlarının kesintisiz dolu kalması ve gece dinlenmesinin korunmasıyla başlar. Her vardiya için zorunlu kadroyu girin, kıdem ve saat farkını sınır içinde tutun; izin ve raporları işaretleyip kalan nöbetleri sistem dağıtsın, çakışan boşlukta kura çarkını kullanın.',
      steps: [
        'Vardiya ve kadro sayısını alanlara göre girin.',
        'Gece çıkışı dinlenme kuralını ve saat farkı sınırını belirleyin.',
        'İzin ve raporları işaretleyin; açık nöbetleri sistem dağıtsın.',
        'Aynı güne çakışan boşlukta kura çarkıyla tarafsız seçim yapın.',
      ],
    },
    kicker: 'Sağlık & Acil',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-acil-triyaj.jpg`,
    featuredImageAlt: 'Acil servis triyaj masasında nöbet listesini kontrol eden sağlık ekibi',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-acil-triyaj-2.jpg`,
    secondaryImageAlt: 'Acil serviste gece vardiyasında görev yapan hemşireler',
    title: 'Acil Servis Triyajında Vardiya Sistemi: Kırmızı-Sarı-Yeşil Alan Dengesi ve Liste Krizini Bitirme',
    shortDesc:
      'Acil servis triyajında 8/16 ve 24 saatlik vardiya düzeni, kıdem dengesi ve devir teslim sorunlarını çözen adil bir nöbet listesi nasıl kurulur?',
    readTime: '5 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Acil serviste işin rengi kapıdaki ambulansın sireninden çok, triyaj masasının önündeki kuyruktan belli olur. Sabah 08.00\'de başlayan bir nöbetin öğlene kadar nasıl akacağını kimse tahmin edemez; bir anda iki trafik kazası, üç göğüs ağrısı ve on beş yeşil alan hastası aynı dakikaya yığılır. Böyle bir ortamda vardiya listesi sadece "kim saat kaçta gelecek" tablosu değildir. Kimin hangi alanda ne kadar süre ayakta kalacağını, kimin kritik hastada tek başına kalmayacağını belirleyen görünmez bir güvenlik ağıdır.',
    introExtra: [
      'Kâğıt üstünde her şey düzenli görünür: ekip üçlü vardiyaya ya da 16/24 saatlik nöbet düzenine bölünür, aylık çalışma saati toplanır ve liste panoya asılır. Ama sahada iş ilk haftadan bozulmaya başlar.',
    ],
    sections: [
      {
        heading: 'Triyajda en sık patlayan 4 liste sorunu',
        paragraphs: [],
        ordered: true,
        bullets: [
          '**Kıdem ve tecrübe dengesizliği:** Triyaj, acil servisin en hızlı karar verilen yeridir. Gece vardiyasına veya hafta sonu yoğunluğuna yalnızca yeni başlayan iki hemşireyi yan yana yazmak, hastanın bekleme süresini de ekibin stresini de katlar. Deneyimli bir isimle yeni personelin aynı shift içinde eşleşmesi gerekir.',
          '**Alan kilitlenmesi (Hep aynı kişi aynı masada):** Bazı listelerde "eli hızlı" diye aynı kişi ay boyunca kırmızı alanda ya da triyajda tutulur. Birkaç hafta sonra tükenmişlik başlar, odak düşer ve ekip içinde "bana hep zor alan düşüyor" huzursuzluğu büyür.',
          '**Son dakika rapor ve değişim zinciri:** Acilde bir kişi rapor aldığında ya da mazeret bildirdiğinde WhatsApp grubu alev alır. "Ben cuma gecesini alırım ama pazartesi gündüzü verirsen" mesajları arasında asıl güncel listenin hangisi olduğu kaybolur.',
          '**Hafta sonu ve resmi tatil adaletsizliği:** Excel\'de gözden kaçan küçük bir kayma, bir personelin ayda üç hafta sonu nöbeti tutmasına, diğerinin ise neredeyse tüm cumartesileri boş geçirmesine yol açar. Ay sonunda fazla mesai tablosu açıldığında itirazlar başlar.',
        ],
      },
      {
        heading: 'İyi bir acil servis vardiya çizelgesi nasıl kurulur?',
        paragraphs: [
          'Sahada sorun çıkarmayan bir liste için saatleri dağıtmadan önce üç temel kuralı kilitlemek gerekir:',
        ],
        table: {
          headers: ['Kural Başlığı', 'Kötü Uygulama', 'Sağlıklı Uygulama'],
          rows: [
            ['**Dinlenme Aralığı**', 'Gece nöbetinden çıkan personeli ertesi gün öğlene veya tekrardan geceye yazmak', 'Nöbet çıkışı zorunlu dinlenme süresini korumak'],
            ['**Hafta Sonu / İzin Dengesi**', 'Rastgele boşluk doldurarak izinleri dağıtmak', 'İzin günlerini (1 gün / 2 gün / rotasyon) eşit aralıkla bölmek'],
            ['**Fazla Mesai Takibi**', 'Ay sonunda "eksik/fazla" saati kâğıt üzerinden saymaya çalışmak', 'Tüm ekipte fazla mesai farkını (+8, +16 saat vb.) baştan dengelemek'],
          ],
        },
      },
      {
        heading: '',
        paragraphs: [
          'Örnek olarak 12 kişilik bir triyaj ve acil bakım ekibinde haftalık 40/45 saat çerçevesi kurulurken, her shiftte en az bir kıdemli personelin bulunması ve aynı kişinin iki hafta üst üste hafta sonu gecesine kalmaması temel hedef olmalıdır. Aksi halde devir teslim saatlerinde yalnızca hasta notları değil, ekip içi gerginlik de bir sonraki ekibe devredilir.',
        ],
      },
      {
        heading: 'Excel ve WhatsApp karmaşasından kurtulmak',
        paragraphs: [
          'Sorumlu hemşirenin veya birim yöneticisinin vakti, her ayın son haftasında hücre kaydırıp formül düzeltmeye gitmemeli. Kuralları baştan tanımlayıp herkese aynı şeffaflıkla uygulamak hem liste üzerindeki tartışmaları keser hem de personelin kendi özel hayatını önceden planlamasını sağlar.',
          '**[otomatikvardiya.com](https://otomatikvardiya.com)** ile haftalık zorunlu çalışma sürenizi, izin günü sayınızı ve ekip kurallarınızı tek seferde girerek adil bir vardiya çizelgesi oluşturabilirsiniz. Hızlı liste akışıyla saniyeler içinde deneme taslağı çıkarabilir, ekip yönetimi tarafında ise değişim taleplerini ve güncel shift listesini tüm kadroyla tek merkezden paylaşabilirsiniz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'kullanim-hastane', 'blog-ebe-hemsire', 'rehber-yillik-mesai', 'sss'],
  },
  {
    id: 'blog-haftalik-saat-mesai',
    summary: {
      text: 'Haftalık çalışma süresi beşe bölünerek günlük zorunlu saat bulunur (40 saat → günde 8). Hafta içi 8, arife 5, hafta sonu ve resmî tatil 0 saat sayılır; izin ve rapor günleri zorunlu saatten düşülür. Fazla mesai, çalışılan saatle zorunlu saat arasındaki farktır ve ekip içinde sekiz saatlik basamaklarla dengelenir.',
      steps: [
        'Günlük zorunlu saat = haftalık süre ÷ 5.',
        'Hafta içi 8, arife 5, hafta sonu/tatil 0 saat.',
        'İzin ve rapor günleri zorunlu saatten düşülür.',
        'Fazla mesai = çalışılan saat − zorunlu saat.',
      ],
    },
    kicker: 'Kural, Hesap & Haklar',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-haftalik-saat-mesai.jpg`,
    featuredImageAlt: 'Haftalık çalışma saati ve fazla mesai hesabını inceleyen vardiya sorumlusu',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-haftalik-saat-mesai-2.jpg`,
    secondaryImageAlt: 'Aylık vardiya çizelgesi ve izin günlerini planlayan yönetici',
    title: 'Vardiya Sisteminde Haftalık Çalışma Saati, İzin Dengesi ve Fazla Mesai Nasıl Hesaplanır?',
    shortDesc:
      '40, 45 ve 48 saatlik düzenlerde hafta tatili, izin günü rotasyonu, +8/+16 fazla mesai dengeleme ve resmi tatil nöbeti kuralları tek rehberde.',
    readTime: '6 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Vardiya listesi hazırlarken asıl kavga çoğu zaman "kim erken çıktı"dan değil, ayın son gününde açılan o tek tablodan çıkar: **haftalık zorunlu saat tutuyor mu, izinler adil mi, fazla mesai kimin sırtına bindi?** Kâğıt üstünde 8 saatlik shift veya 12/24 nöbet yazmak kolaydır; ama vardiya sisteminde kuralı baştan kilitlemezseniz ay sonunda hem ekip yorulur hem bordro/çizelge hesabı birbirine girer.',
    introExtra: [
      'Özellikle sağlık, üretim, güvenlik, çağrı merkezi ve perakende gibi 7/24 dönen ekiplerde vardiya çizelgesi bir "saat doldurma" aracı değil, **denge mekanizması** olmak zorunda.',
    ],
    sections: [
      {
        heading: '1. Haftalık zorunlu çalışma süresi ve hafta tatili mantığı',
        paragraphs: [
          'Çalışma düzenini kurarken ilk soru "kaç vardiya var?" değil, "bu ekibin haftalık hedef saati kaç?" olmalıdır.',
        ],
        bullets: [
          '**40 saatlik düzenler:** Genellikle 5 tam gün × 8 saat ya da dengelenmiş shift bloklarıyla kurulur. Hafta tatili kopuk değil, toparlanmaya izin verecek biçimde planlanmalıdır.',
          '**45 saatlik düzenler:** Sanayi ve pek çok özel sektör vardiyasında sık görülür. Haftalık saati tek bir haftada şişirip ertesi hafta boşaltmak yerine, ay geneline yayılan bir çizelge daha az fire verir.',
          '**48 saat ve üzeri / nöbetli yapılar:** 12/24 veya 24/48 gibi döngülerde toplam saatin yanı sıra **ardışık gece sayısı** ve **nöbet çıkışı dinlenme penceresi** kritik hale gelir.',
        ],
      },
      {
        heading: 'İzin günü dağıtımında 3 yaygın hata',
        level: 3,
        paragraphs: [],
        ordered: true,
        bullets: [
          '**Rastgele boşluk doldurma:** "Şurada iki kişi boş, birine izin yazayım" yaklaşımı ay sonunda tek gün izinde sıkışan personeller üretir.',
          '**İzinleri ay sonuna yığma:** İlk üç hafta tam/fazla mesai yaptırıp son hafta toplu izin vermek, sahadaki kadro açığını büyütür.',
          '**Pazar/hafta sonu körlüğü:** Herkese eşit sayıda hafta sonu tatili düşüp düşmediğini kontrol etmeden yayınlanan liste, ekip içi huzursuzluğun ilk kıvılcımıdır.',
        ],
      },
      {
        heading: '2. Fazla mesai hesabı ve dengeleme (+8, +16 saat nasıl eritilir?)',
        paragraphs: [
          'Sahada rapor, ani sevkiyat, yoğunluk piki veya eksik kadro yüzünden sapma olması kaçınılmazdır. Asıl fark, bu sapmanın **kayıt altına alınıp eşitlenmesinde** ortaya çıkar.',
        ],
        table: {
          headers: ['Durum', 'Sahadaki Tipik Belirti', 'Dengeleme Yaklaşımı'],
          rows: [
            ['**+8 saat fazla**', 'Bir ekip arkadaşının tek bir ek shift girmesi', 'Sonraki döngüde öncelikli izin veya daha hafif slot ataması'],
            ['**+16 saat fazla**', 'Ay içinde iki ayrı ek nöbet / uzayan devir', 'Rotasyon puanına işleyip takip eden ayda hafta sonu muafiyeti'],
            ['**Eksik saat**', 'Rapor, mazeret veya düşük yoğunlukta erken çıkış', 'Keyfi ceza yerine kurala bağlı telafi/denge penceresi'],
            ['**Devir sarkması**', '15–30 dk uzayan teslimler', 'Sürekli aynı kişiye binen kapanış/açılışları dönüşümlü dağıtmak'],
          ],
        },
      },
      {
        heading: '',
        paragraphs: [
          'Pratik bir kural: fazla mesaiyi yalnızca "saat toplamı" olarak değil, **hangi gün ve hangi vardiyada** biriktiğine bakarak dengeleyin. Gece vardiyasında biriken +8 saat ile sakin bir gündüz eklemesi aynı yorgunlukta değildir.',
        ],
      },
      {
        heading: '3. Bayram, yılbaşı ve resmi tatil nöbetlerinde adil rotasyon',
        paragraphs: [
          'Resmi tatil listeleri vardiya yöneticilerinin en çok terlediği yerdir. Çözüm, her bayramda sıfırdan pazarlık yapmak değil, **geçmiş dönem kaydına dayalı rotasyon** kurmaktır.',
        ],
        bullets: [
          '**Önceki yıl / dönem kaydı:** Geçen bayramda çalışan kadro bu kez öncelikli izin havuzuna alınır.',
          '**Çift vardiya kilidi:** Aynı kişiye hem arife gecesi hem bayramın ilk günü yazmaktan kaçının.',
          '**Mazeret / rapor yedek planı:** Tatil günü rapor gelirse WhatsApp\'ta açık artırma açmak yerine, gönüllü/denge puanı düşük havuzdan sırayla yedek çağırın.',
        ],
      },
      {
        heading: '4. Liste yayınlamadan önce 5 dakikalık kontrol',
        paragraphs: ['Vardiya çizelgesini ekibe açmadan önce şu beş satıra bakın:'],
        ordered: true,
        bullets: [
          'Ardışık gece vardiyası sınırı aşılmış mı?',
          'Haftalık çalışma süresi ve izin günü sayısı herkes için tutarlı mı?',
          'Kıdemli ve yeni başlayan personel kritik saatlerde dengelenmiş mi?',
          'Hafta sonu ve resmi tatil yükü son 2–3 dönemin ortalamasıyla uyumlu mu?',
          'Değişim/rapor sonrası güncellenen liste tek bir yerde mi duruyor?',
        ],
      },
      {
        heading: '5. Excel formülleri yerine kural tabanlı liste',
        paragraphs: [
          'Saatleri elle toplayıp kimin kaç hafta sonu nöbeti tuttuğunu göz kararı takip etmek, liste büyüdükçe hataya açık hale gelir. **[otomatikvardiya.com](https://otomatikvardiya.com)** üzerinden haftalık zorunlu çalışma sürenizi, izin günü kuralınızı ve denge yapınızı tanımlayarak daha tutarlı bir vardiya listesi oluşturabilir; hızlı taslak ekranından ekip yönetimine uzanan akışla fazla mesai ve izin dengesini tek merkezde toplayabilirsiniz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'araclar-mesai-ozel-durum', 'rehber-yillik-mesai', 'rehber-haftalik-izin', 'sss'],
  },
  {
    id: 'blog-devir-kidem-shift',
    kicker: 'Operasyon & Ekip Yönetimi',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-devir-kidem-shift.jpg`,
    featuredImageAlt: 'Vardiya devir teslim sırasında bilgileri bir sonraki ekibe aktaran çalışanlar',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-devir-kidem-shift-2.jpg`,
    secondaryImageAlt: 'Gece vardiyasında devir defterini dolduran çalışan',
    title: 'Vardiya Yönetiminde Devir Teslim, Kıdem Dengesi ve Doğru Shift Modeli Seçimi',
    shortDesc:
      'WhatsApp\'ta kaybolan vardiya değişimlerini bitirme, gece vardiyasında kıdem dengesi ve 8 saatlik 3\'lü shift ile 12/24 nöbet karşılaştırması.',
    readTime: '5 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Bir vardiya listesi kâğıt üzerinde kusursuz görünebilir. Saatler toplanmıştır, izinler dağıtılmıştır, isimler alt alta dizilmiştir. Ancak pazartesi sabahı işe başlandığında asıl belirleyici olan tablonun estetiği değil, sahadaki üç kritik detaydır: **devir teslimin sorunsuz akması**, **deneyimli çalışanla yeni başlayanların doğru eşleşmesi** ve **işin doğasına uygun shift modelinin seçilmesi.**',
    introExtra: [
      'Pek çok işletmede kriz, personelin eksik olmasından değil; iletişimin dağınık olmasından ve kuralların yalnızca yöneticinin aklında durmasından çıkar.',
    ],
    sections: [
      {
        heading: '1. WhatsApp gruplarında kaybolan "yerime şu girdi" krizleri',
        paragraphs: [
          'Vardiya düzeni olan neredeyse her ekipte tanıdık bir senaryo vardır: Pazar gecesi gruptan bir mesaj düşer. *"Yarın sabahki vardiyamı Ayşe ile değiştik, bilginiz olsun."* Araya üç fotoğraf, iki espri, bir sevkiyat notu girer. Pazartesi sabahı vardiya amiri panodaki eski listeye bakar, Ayşe\'yi değil ilk yazılan kişiyi bekler.',
          'Bu iletişim kopukluğunun sahadaki maliyeti büyüktür:',
        ],
        bullets: [
          '**Güncelliğini yitirmiş listeler:** Bir ekibin yarısı duvardaki kâğıda, diğer yarısı üç gün önce paylaşılan ekran görüntüsüne bakar.',
          '**Kayıtsız kalan fazla mesailer:** Sözlü veya sohbet üzerinden yapılan değişimler ay sonunda puantaj tablosuna işlenmediğinde "ben o gün fazladan gelmiştim" tartışması başlar.',
          '**Yönetici yorgunluğu:** Ekip lideri, operasyonel işini bırakıp mesaj geçmişinde kimin kiminle yer değiştirdiğini aramak zorunda kalır.',
        ],
      },
      {
        heading: '',
        paragraphs: [
          '**Çözüm basittir:** Değişim talepleri serbest sohbet akışından çıkarılmalı, onaylanan her değişiklik **tek bir güncel çizelgeye** işlenmelidir. Herkes aynı ekrana baktığında hem kafa karışıklığı biter hem de geriye dönük saat hesabı temiz kalır.',
        ],
      },
      {
        heading: '2. Gece vardiyasında kıdem dengesi ve çakışma önleme',
        paragraphs: [
          'Yeni işe başlayan bir çalışanın adaptasyon süreci, vardiya planının en hassas noktalarından biridir. Özellikle dar kadrolu ekiplerde boşlukları kapatmak için yapılan "ilk gördüğün kişiyi yaz" refleksi, kısa sürede iş kazalarına, müşteri şikâyetlerine ve ekip içi gerilime yol açar.',
          'Sağlıklı bir kıdem dengesi kurarken şu üç ilkeyi uygulamak sahayı ciddi anlamda rahatlatır:',
        ],
        ordered: true,
        bullets: [
          '**Gece ve hafta sonu kilidi:** Deneyim süresi belirli bir eşiğin altında olan personel, mümkün olduğunca tek başına gece vardiyasına veya en yoğun hafta sonu nöbetine yazılmamalıdır.',
          '**Usta–çırak eşleşmesi:** Her kritik shiftte en az bir deneyimli çalışan bulunduğunda, hem acil durumlarda karar hızı korunur hem de yeni personelin öğrenme süresi kısalır.',
          '**Sürekli zor görev adaleti:** "İşler aksamasın" diyerek tüm ağır saatleri en deneyimli 2–3 kişinin üzerine yıkmak bir süre sonra istifa riskini büyütür. Deneyim, ceza değil denge unsuru olarak kullanılmalıdır.',
        ],
      },
      {
        heading: '3. Hangi iş için hangi model? 8 saatlik 3\'lü shift, 12/24 ve part-time karşılaştırması',
        paragraphs: [
          'Her sektörün ve her ekibin ritmi farklıdır. Başka bir işletmede sorunsuz çalışan bir vardiya modeli, sizin sahanızda tükenmişlik yaratabilir. Karar verirken işin kesintisizliğini, ulaşım koşullarını ve personelin dinlenme ihtiyacını birlikte değerlendirmek gerekir.',
        ],
        table: {
          headers: ['Vardiya Modeli', 'En Uygun Alanlar', 'Güçlü Yönü', 'Dikkat Edilmesi Gereken Risk'],
          rows: [
            ['**8 Saatlik 3\'lü Shift**', 'Fabrika, üretim hattı, çağrı merkezi, büyük mağazalar', 'Günlük yorgunluk daha düşüktür; odak süresi korunur', 'Sık vardiya değişimi devir teslim sayısını artırır'],
            ['**12/24 veya 12/36 Nöbet**', 'Özel güvenlik, sağlık, tesis ve teknik bakım', 'Daha az gidiş-geliş; blok dinlenme günleri sağlar', 'Gece sonuna doğru dikkat kaybı ve yorgunluk riski yükselir'],
            ['**Esnek / Part-Time Liste**', 'Fastfood, kafe, giyim/AVM perakende', 'Pik saatlere göre kadro büyütüp küçültmek kolaydır', 'Ders/ikinci iş çakışmaları yüzünden haftalık planlama yükü artar'],
          ],
        },
      },
      {
        heading: '',
        paragraphs: [
          'Doğru model seçildikten sonra işin yarısı biter. Kalan yarısı ise bu modeli her hafta aynı adaletle, kimseye haksızlık yapmadan uygulayabilmektir.',
        ],
      },
      {
        heading: '4. Dağınık defterler yerine tek merkezli liste akışı',
        paragraphs: [
          'Vardiya yönetimi, yöneticinin her pazar akşamı saatlerce ekran başında kafa patlattığı bir eziyet olmak zorunda değil. Devir teslim kurallarını, kıdem dengesini ve izin sayılarını baştan netleştirdiğinizde ekip içi güven kendiliğinden güçlenir.',
          '[**otomatikvardiya.com**](https://otomatikvardiya.com) ile haftalık zorunlu çalışma sürenizi, izin günü sayınızı ve ekip kurallarınızı tek seferde tanımlayarak dengeli bir vardiya listesi oluşturabilirsiniz. Hızlı taslak ekranından ekip yönetimine uzanan akış sayesinde hem güncel çizelgeyi tek merkezden paylaşabilir hem de fazla mesai dengesini kavgasız biçimde koruyabilirsiniz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'blog-degisim-sablon-sozluk', 'rehber-liste-hazirlama', 'sss'],
  },
  {
    id: 'blog-degisim-sablon-sozluk',
    kicker: 'Araçlar, Şablonlar & Rehber',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-degisim-sablon-sozluk.jpg`,
    featuredImageAlt: 'Vardiya değişim talebini çizelge üzerinde planlayan ekip',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-degisim-sablon-sozluk-2.jpg`,
    secondaryImageAlt: 'Vardiya listesini telefon ve bilgisayardan paylaşan sorumlu',
    title: 'Vardiya Değişim Şablonları, Shift Sözlüğü ve Hızlı Liste Rehberi (7 Altın Kural)',
    shortDesc:
      'Hazır vardiya değişim mesajı ve dilekçe şablonları, vardiya/shift/nöbet sözlüğü ve adil liste oluştururken dikkat edilecek 7 madde.',
    readTime: '5 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Vardiya düzeni sadece saatleri tabloya yazmakla bitmiyor. Günlük operasyonda yöneticilerin ve çalışanların en çok vakit kaybettiği üç yer var: **değişim talebini düzgün yazmak, aynı terimde anlaşmak ve yeni bir liste kurarken kritik kuralları unutmamak.** Bu rehberde kopyalayıp doğrudan kullanabileceğin şablonları, temel vardiya sözlüğünü ve hızlı liste çıkarırken atlanmaması gereken 7 maddeyi tek yerde topladık.',
    sections: [
      {
        heading: '1. Hazır Vardiya Değişim Mesajı ve Dilekçe Şablonları',
        paragraphs: [
          'WhatsApp gruplarında *"Cuma ben gelemem, kim girer?"* tarzı ucu açık mesajlar kargaşa yaratır. Talebin tek seferde onaylanması için tarih, saat ve karşılıklı rıza bilgisi net olmalıdır.',
        ],
      },
      {
        heading: 'A) WhatsApp / Ekip İçi Kısa Değişim Talebi (Çalışan -> Ekip / Amire)',
        level: 3,
        paragraphs: [],
        quote: [
          '**Vardiya Değişim Talebi**',
          '**Tarih / Gün:** [Örn: 18 Mayıs Cuma]',
          '**Mevcut Vardiyam:** [Örn: 16.00 – 00.00 (Akşam Shift)]',
          '**Yerine Geçen Arkadaşım:** [Ad Soyad]',
          '**Karşılık / Telafi Planı:** [Örn: 20 Mayıs Pazar gündüz vardiyasını ben devralacağım]',
          '**Durum:** İki taraf olarak mutabıkız, onayınıza sunarım.',
        ],
      },
      {
        heading: 'B) Resmi Vardiya Değişim Dilekçesi (İnsan Kaynakları / Birim Sorumlusuna)',
        level: 3,
        paragraphs: [],
        quote: [
          '**[Kurum / Birim / Mağaza Adı] Yönetimine,**',
          '',
          'Kurumunuzda **[Görev / Pozisyon]** olarak görev yapmaktayım. **[Tarih]** tarihli **[Saat Aralığı]** vardiyamın, kişisel mazeretim sebebiyle çalışma arkadaşım **[Ad Soyad]** ile karşılıklı olarak değiştirilmesi konusunda mutabık kalınmıştır.',
          '',
          'Söz konusu değişimin haftalık çalışma süresi ve dinlenme aralıklarını ihlal etmediğini bilgilerinize sunar, vardiya çizelgesinin bu doğrultuda güncellenmesini talep ederim.',
          '',
          '**Tarih:** [Tarih]',
          '**Talep Eden:** [Ad Soyad / İmza]',
          '**Devralan:** [Ad Soyad / İmza]',
        ],
      },
      {
        heading: '2. Vardiya, Shift ve Nöbet Sözlüğü',
        paragraphs: [
          'Yeni işe başlayan personelin veya farklı sektörlerden gelen yöneticilerin aynı dili konuşması için sık kullanılan terimler:',
        ],
        table: {
          headers: ['Terim', 'Sahadaki Anlamı'],
          rows: [
            ['**Shift (Vardiya)**', 'Günün belirli saat dilimine bölünmüş çalışma bloğu (ör. 08.00–16.00, 16.00–00.00, 00.00–08.00).'],
            ['**3\'lü Vardiya**', '24 saatin üç ayrı 8 saatlik ekiple kesintisiz döndüğü düzen.'],
            ['**12/24 – 24/48**', 'Genellikle güvenlik, sağlık ve acil ekiplerde uygulanan uzun çalışma + blok dinlenme döngüleri.'],
            ['**Rotasyon**', 'Personelin hep aynı saat diliminde veya aynı hafta sonunda kalmaması için vardiyaların belirli aralıklarla kaydırılması.'],
            ['**Hafta Tatili / İzin**', 'Çalışanın haftalık zorunlu çalışma süresini tamamladıktan sonra kullandığı kesintisiz dinlenme günü.'],
            ['**Slot / Nokta**', 'Aynı vardiya içinde doldurulması gereken belirli görev yeri (ör. triyaj, kasa, kapı, hat başı).'],
            ['**Fazla Mesai Dengesi**', 'Ekip içinde kimsenin aşırı yük altına girmemesi için +8 / +16 saat gibi ek çalışmaların dönüşümlü eşitlenmesi.'],
            ['**Devir Teslim**', 'Bir vardiyadan çıkan ekibin, kritik bilgileri ve açık işleri bir sonraki ekibe aktardığı kısa geçiş penceresi.'],
          ],
        },
      },
      {
        heading: '3. Ücretsiz Vardiya Listesi Oluştururken Dikkat Edilecek 7 Madde',
        paragraphs: [
          'Excel\'de veya kâğıt üzerinde hızlıca çizelge çıkarırken şu yedi kontrolü baştan yaparsanız, ay ortasında listeyi baştan yazmak zorunda kalmazsınız:',
        ],
        ordered: true,
        bullets: [
          '**Haftalık hedef saati sabitleyin:** Ekibin 40, 45 veya 48 saatlik hangi çerçevede çalıştığını en baştan netleştirin.',
          '**İzin günlerini rastgele dağıtmayın:** Boşluk doldurmak için verilen kopuk izinler yerine blok veya adil rotasyonlu izin kuralı uygulayın.',
          '**Gece çıkışı dinlenmesini koruyun:** Gece vardiyasından çıkan personeli ertesi gün sabah veya öğlen vardiyasına yazarak hata riskini büyütmeyin.',
          '**Kıdem dengesini gözetin:** Kritik saatlerde veya gece vardiyasında yalnızca yeni başlayan personeli yan yana bırakmayın.',
          '**Hafta sonu yükünü takip edin:** Bir kişinin ayda üç hafta sonu çalışıp diğerinin tüm cumartesileri boş geçmesi ekip huzurunu en hızlı bozan hatadır.',
          '**Değişimleri tek merkezde tutun:** WhatsApp\'ta onaylanan her değişikliği ana listeye anında işleyin; yoksa hangi listenin güncel olduğu karışır.',
          '**Listeyi önceden paylaşın:** Çalışanların özel hayatını planlayabilmesi için çizelgeyi en az bir–iki hafta önceden erişilebilir hale getirin.',
        ],
      },
      {
        heading: 'Hızlı ve Kurallı Bir Liste Nasıl Çıkarılır?',
        paragraphs: [
          'Yukarıdaki şablonlar ve kontrol maddeleri iletişimi toparlar; ancak asıl zaman kaybı hâlâ saatleri elle dengelemektir. **[otomatikvardiya.com](https://otomatikvardiya.com)** üzerindeki hızlı liste akışıyla saniyeler içinde deneme çizelgenizi oluşturabilir, haftalık zorunlu çalışma sürenizi ve izin günü kuralınızı tanımlayarak herkes için şeffaf ve adil bir vardiya planını tek seferde paylaşabilirsiniz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'rehber-liste-hazirlama', 'blog-devir-kidem-shift', 'sss'],
  },
  {
    id: 'blog-liste-duzen-guncelleme',
    kicker: 'Rehber & Liste Yönetimi',
    title: 'Vardiya Listesi Oluşturma Rehberi: İç Link, Görsel Düzeni ve Güncel Liste Yönetimi',
    shortDesc:
      'Vardiya çizelgesini tek merkezde tutma, doğru görsel/tablo düzeniyle okunabilirliği artırma ve liste güncellemelerini sorunsuz yönetme rehberi.',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Vardiya listesi hazırlamak işin yalnızca yarısıdır; asıl mesele o listenin **ekip tarafından tek bakışta anlaşılması, değişikliklerde bozulmaması ve ihtiyaç anında herkesin aynı güncel sürüme ulaşabilmesidir.** Özellikle sağlık, üretim, güvenlik, çağrı merkezi ve perakende gibi çoklu vardiyayla dönen yapılarda kötü kurgulanmış bir tablo veya dağınık paylaşımlar, en adil planı bile tartışmalı hale getirir.',
    sections: [
      {
        heading: '1. İlgili Rehberleri Birbirine Bağlamak (Tek Merkezli Bilgi Akışı)',
        paragraphs: [
          'Çalışanların ve yöneticilerin vardiya ile ilgili sorduğu sorular tek bir tabloyla sınırlı değildir. Liste yayınlanırken üç temel bağlantıyı bir arada sunmak operasyonel yükü ciddi ölçüde azaltır:',
        ],
        bullets: [
          '**Sektöre özel kurallar:** Ekibin çalışma düzenine göre kıdem dengesi, gece çıkışı dinlenme süresi ve kritik slot (kasa, triyaj, kapı, hat başı) kuralları.',
          '**Saat ve izin mantığı:** Haftalık 40, 45 veya 48 saatlik çerçevede hafta tatili ve +8 / +16 fazla mesai dengeleme hesabı.',
          '**Hazır şablonlar:** Vardiya değişim mesajı, dilekçe örneği ve temel vardiya terimleri sözlüğü.',
        ],
      },
      {
        heading: '',
        paragraphs: [
          'Bu üç başlığı tek bir akışta bağladığınızda, yeni işe başlayan bir personel bile *"Bu kısaltma ne anlama geliyor?"* veya *"İzin değişimini kime nasıl yazacağım?"* diye sormak zorunda kalmaz.',
        ],
      },
      {
        heading: '2. Tablo ve Görsel Kullanımında Okunabilirlik Standartları',
        paragraphs: [
          'Bir vardiya panosunda veya dijital çizelgede gözü yoran karmaşa, yanlış nöbete gelinmesinin en yaygın sebebidir.',
        ],
        table: {
          headers: ['Unsur', 'Hatalı Kullanım', 'Doğru Kullanım'],
          rows: [
            ['**Renk ve etiket**', 'Her hücreye farklı parlak renk basıp açıklama koymamak', 'Sabah, akşam, gece ve izin için sade, sabit 3–4 etiket kullanmak'],
            ['**Görsel açıklaması (Alt / Başlık)**', '*"tablo_son_2.jpg"* gibi anlamsız dosya adları', '*"Haftalık 3\'lü vardiya ve izin denge çizelgesi"* gibi net başlıklar'],
            ['**Ekran / baskı uyumu**', 'Sadece geniş bilgisayarda okunan küçük puntolu Excel çıktıları', 'Telefonda ve panoda tek bakışta okunabilen sade bloklar'],
          ],
        },
      },
      {
        heading: '',
        paragraphs: [
          'Aynı mantık blog veya iç eğitim sayfaları için de geçerlidir: her defasında sıfırdan yeni şablon çizmek yerine, vardiya panosu, devir teslim defteri ve çalışma masası gibi net sahne görsellerini konuya uygun açıklamalarla tekrar kullanmak hem tutarlılık sağlar hem de zaman kazandırır.',
        ],
      },
      {
        heading: '3. Güncelleme Notu ve "Tek Doğru Liste" Kuralı',
        paragraphs: [
          'WhatsApp gruplarında veya pano üstüne yapıştırılan post-it\'lerle yönetilen listelerde en büyük risk, kimin hangi sürüme baktığını bilmemesidir. Yayınladığınız her çizelgenin ve rehberin altına kısa bir **güncelleme notu** ekleyin:',
        ],
        bullets: [
          '**Son güncelleme tarihi ve saati**',
          '**Değişikliği yapan / onaylayan kişi**',
          '**"Önceki ekran görüntülerini dikkate almayın"** uyarısı',
        ],
      },
      {
        heading: '',
        paragraphs: [
          'Kurallar, personel sayısı veya haftalık çalışma süresi değiştiğinde eski tabloyu elle yamamak yerine, güncel parametrelerle taslağı baştan üretmek çakışmaları ve fazla mesai hatalarını kökten engeller.',
        ],
      },
      {
        heading: 'Hızlı ve Kurallı Bir Liste Nasıl Yayınlanır?',
        paragraphs: [
          'Excel formülleriyle veya sohbet gruplarındaki mesajlarla uğraşmadan **[otomatikvardiya.com](https://otomatikvardiya.com)** üzerinden saniyeler içinde deneme listenizi oluşturabilirsiniz. Haftalık zorunlu çalışma sürenizi, izin günü kuralınızı ve ekip sayınızı girdiğinizde, herkesin tek bakışta okuyabileceği dengeli bir çizelgeyi doğrudan paylaşabilir ve değişiklik olduğunda tek merkezden güncelleyebilirsiniz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'rehber', 'blog-haftalik-saat-mesai', 'sss'],
  },
  {
    id: 'blog-fabrika',
    summary: {
      text: 'Üçlü vardiyada her hattın zorunlu kadrosunu ayrı tutun; bir hattan kişi kaydırırken diğerinde açık doğup doğmadığını aynı tabloda görün. Gece rotasyonunu dönüşümlü kurun, rapor ve izin açıklarını işaretleyin, kalan vardiyaları saat farkı sınırı içinde dengeli dağıtın.',
      steps: [
        'Üç vardiyayı ve her hattın zorunlu kişi sayısını girin.',
        'Gece vardiyası rotasyonunu ve dinlenmeyi belirleyin.',
        'Rapor ve izin günlerini işaretleyin; açıkları sistem dağıtsın.',
        'Pazar ve gece yükünü ekip içinde dönüşümlü tutun.',
      ],
    },
    kicker: 'Sanayi & Üretim',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-fabrika.jpg`,
    featuredImageAlt: 'Fabrika üretim hattında üçlü vardiya düzeninde çalışan operatörler',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-fabrika-2.jpg`,
    secondaryImageAlt: 'Gece vardiyasında bant kenarında devir defterini dolduran operatör',
    title: 'Fabrika Vardiya Sistemi: Üçlü Shift, Hat Dengesi ve Liste Krizini Bitirme',
    shortDesc:
      'Fabrikada üçlü vardiya, hat dengesi, gece vardiyası rotasyonu ve fazla mesai takibini bozmadan adil bir üretim vardiya listesi nasıl kurulur?',
    readTime: '5 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Fabrikada günün ne zaman başladığı çoğu zaman kapıdaki turnikeden değil, bant kenarındaki devir defterinden anlaşılır. Sabah 08.00\'de makineyi devralan operatör, akşam 16.00\'da yerini ikinci ekibe bırakır; gece 00.00 vardiyası girdiğinde ise asıl sınav başlar. Kâğıt üzerinde **üçlü vardiya** son derece temiz görünür: üç ekip, sekizer saat, haftalık 45 saatlik yasal çerçeve. Ancak sahaya inildiğinde bu kusursuz matematik ilk rapor veya arızada dağılır.',
    introExtra: [
      'Pazartesi sabahı iki operatör rapor aldığında bütün **vardiya listesi** bir anda eğilir. Paketlemedeki açığı kesim hattından kaydırdığında bu kez kesimde fire artar, usta başına düşen makine sayısı şişer. Ay sonunda Excel\'de tutulan eski **shift planı** dosyalarına bakınca kimin kaç pazar çalıştığı, kimin iki hafta üst üste **gece vardiyası** yazdığı birbirine girer. Üretim şefinin en sık duyduğu cümle de tam burada çıkar: "Benim listem niye hep böyle?"',
    ],
    sections: [
      {
        heading: 'Üretim hattında en sık yaşanan vardiya sancıları',
        paragraphs: [],
        bullets: [
          '**Sürekli geceye kalan aynı isimler:** Rotasyon kuralı baştan netleşmediğinde bazı operatörler geceye alışkın olduğu gerekçesiyle sürekli 00.00–08.00 bandına yazılır. Bu durum bir süre sonra dikkat kaybı ve iş kazası riskini artırır.',
          '**Devir teslimde kaybolan arıza notları:** Sabah ekibinin yaşadığı küçük bir basınç düşüşü ya da kalıp ayarı akşam ekibine net aktarılmazsa, gece ekibi aynı sorunu baştan yaşar ve üretim duruşu uzar.',
          '**İzin ve rapor yamaları:** Haftalık izin günü sabitlenmemişse, bir personelin mazeret izni tüm haftanın **hat çizelgesi** yapısını bozar. WhatsApp gruplarında "yarın sabah sen gelebilir misin?" mesajları dolaşmaya başlar.',
          '**Görünmeyen fazla mesai yükü:** Sipariş yetiştirme dönemlerinde ek mesai sürekli aynı 3–4 kişinin sırtına bindiğinde hem maliyet artar hem de deneyimli operatörlerde tükenmişlik başlar.',
        ],
      },
      {
        heading: 'Sağlam bir fabrika vardiya listesi nasıl kurulur?',
        paragraphs: [
          'İyi bir fabrika çizelgesi yalnızca saat doldurmaya odaklanmaz. Önce her hat ve makine grubu için gereken asgari kişi sayısı sabitlenir. Yeni başlayan bir personelin tek başına geceye kalmaması, deneyimli ustayla aynı shift\'te eşleşmesi kural haline getirilir. Ardından haftalık zorunlu çalışma süresi (40, 45 veya 48 saat) ve kişi bazlı izin günleri baştan tabloya işlenir.',
        ],
        table: {
          headers: ['Kontrol Kalemi', 'Elle / Excel Yaklaşımı', 'Planlı Sistem Yaklaşımı'],
          rows: [
            ['Üçlü vardiya rotasyonu', 'Göz kararı veya eski kopya liste', 'Adil dağılmış, saat dengeli döngü'],
            ['Hat içi kıdem dengesi', 'Son dakika kaydırmalar', 'Önceden tanımlı vardiya kadrosu'],
            ['Fazla mesai takibi', 'Dağınık puantaj ve itiraz', 'Net Zorunlu / Çalışılan / Fazla Mesai özeti'],
            ['Liste paylaşımı', 'Pano fotoğrafı ve WhatsApp karmaşası', 'Güncel ve herkesin görebildiği tek çizelge'],
          ],
        },
      },
      {
        heading: 'otomatikvardiya.com fabrika şefine ne kazandırır?',
        paragraphs: [
          '`otomatikvardiya.com`, üretim hatlarında saatlerce Excel formülüyle uğraşma derdini ortadan kaldırır. Hızlı Liste ekranında ekip sayısını, zorunlu haftalık saati ve izin kuralını girip saniyeler içinde taslak bir **vardiya listesi** üretebilirsiniz. Çıktıda herkesin çalışma süresi ve fazla mesai dengesi yan yana göründüğü için ustabaşı da operatör de ay sonunda sürprizle karşılaşmaz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'kullanim-fabrika', 'blog-devir-kidem-shift', 'rehber-liste-hazirlama', 'sss'],
  },
  {
    id: 'blog-cagri-merkezi',
    summary: {
      text: 'Çağrı merkezinde liste, telefonun en çok çaldığı saatlere göre kurulur. Pik saatleri ayrı vardiya dilimi gibi düşünüp o dilimlere daha çok kişi atayın; molaları kaydırmalı verin ve hafta sonu-gece yükünü ekip içinde dönüşümlü dağıtın.',
      steps: [
        'Vardiya aralıklarını pik saatleri kapsayacak şekilde kurun.',
        'Yoğun dilimlere daha fazla kişi atayın.',
        'Molaları kaydırmalı planlayın; pik anında masa boş kalmasın.',
        'Hafta sonu ve gece dilimlerini dönüşümlü yazın.',
      ],
    },
    kicker: 'İletişim & Teknoloji',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-cagri-merkezi.jpg`,
    featuredImageAlt: 'Çağrı merkezinde pik saat vardiyasında kulaklıkla görüşme yapan müşteri temsilcileri',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-cagri-merkezi-2.jpg`,
    secondaryImageAlt: 'Gece vardiyasında çağrı yoğunluğunu ekrandan izleyen çağrı merkezi temsilcisi',
    title: 'Çağrı Merkezi Vardiya Düzeni: Pik Saatler, Shift Rotasyonu ve Adil Liste',
    shortDesc:
      'Çağrı merkezinde pik saatler, mola ve vardiya çakışması, hafta sonu adaleti ve shift rotasyonunu dengeleyen verimli bir liste nasıl kurulur?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Çağrı merkezinde işin ritmini belirleyen şey duvar saati değil, kuyruktaki çağrı sayısıdır. Pazartesi sabahı hatlar açıldığında başka bir yoğunluk yaşanır, fatura kesim günlerinde öğleden sonra bambaşka bir trafik oluşur. Buna rağmen pek çok ekipte **çağrı merkezi vardiya** düzeni hâlâ "herkese düz bir liste çıkaralım, sonra aralarında değiş tokuş yaparlar" mantığıyla kuruluyor.',
    introExtra: [
      'Sonuç neredeyse her yerde aynıdır: öğlen 13.00\'te hatlar taşarken üç temsilci aynı anda molada, akşam 21.00\'de ise yarısı boş ekrana bakıyor. Daha da kötüsü, hafta sonu **shift rotasyonu** adil dağıtılmadığında ekip içi huzursuzluk ilk ayın sonunda performans raporlarına yansıyor.',
    ],
    sections: [
      {
        heading: 'Çağrı merkezlerinde planlamayı bozan durumlar',
        paragraphs: [],
        ordered: true,
        bullets: [
          '**Mola ve vardiya çakışması:** Öğle arası ile vardiya değişim saati üst üste bindiğinde ortalama bekleme süresi saniyeler içinde fırlar.',
          '**Hafta sonu adaletsizliği:** "Geçen ay üç cumartesi çalıştım, bu ay yine ben mi?" cümlesi takım liderinin en sık duyduğu itiraz haline gelir.',
          '**Beceri ve dil dengesizliği:** Yabancı dil bilen ya da teknik destek veren kıdemli temsilciler aynı izne denk geldiğinde karmaşık çağrılar kuyrukta bekler.',
          '**Sürekli son dakika değişimi:** Onaylanmış **haftalık çizelge** yerine sohbet odasında yapılan gayriresmi değişimler, puantajda eksik saat sorununa yol açar.',
        ],
      },
      {
        heading: 'Daha verimli bir shift ve nöbet listesi nasıl oluşturulur?',
        paragraphs: [
          'Verimli bir çizelgede önce günün yoğun (pik) saatleri belirlenir. Sabah, öğle, akşam ve varsa gece destek saatleri için gereken minimum temsilci sayısı sabitlenir. Ardından her çalışanın haftalık zorunlu saati ve izin günü adil bir rotasyona bağlanır. Bu sayede hem müşteri memnuniyeti korunur hem de çalışanlar kendi hafta sonu planını önceden görebilir.',
        ],
        table: {
          headers: ['Zaman Dilimi', 'Riskli Planlama', 'Dengeli Planlama'],
          rows: [
            ['Pik saatler (10.00–14.00)', 'Toplu mola ve eksik kadro', 'Kademeli mola ve tam vardiya desteği'],
            ['Akşam / Gece hattı', 'Sürekli aynı temsilciler', 'Dönüşümlü **shift rotasyonu**'],
            ['İzin ve değişim', 'Sözlü anlaşma', 'Tek ekranda kayıtlı **haftalık çizelge**'],
          ],
        },
      },
      {
        heading: 'otomatikvardiya.com ile ekip liderine rahat nefes',
        paragraphs: [
          'Takım liderlerinin vakti Excel hücrelerini renklendirmeye değil, kalite takibi ve koçluğa gitmelidir. `otomatikvardiya.com` üzerinde zorunlu çalışma süresini ve izin günlerini belirleyip dengeli bir **vardiya listesi** üretebilir, fazla mesaiyi tek kişinin üzerinde biriktirmeden şeffaf biçimde ekibe paylaşabilirsiniz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'kullanim-cagri-merkezi', 'blog-haftalik-saat-mesai', 'topic-vardiya', 'sss'],
  },
  {
    id: 'blog-fastfood',
    kicker: 'Hizmet & Perakende',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-fastfood.jpg`,
    featuredImageAlt: 'Fast food mutfağında yoğun servis vardiyasında çalışan ekip',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-fastfood-2.jpg`,
    secondaryImageAlt: 'Kapanış vardiyasında tezgahı toparlayan fast food çalışanı',
    title: 'Fastfood Sektöründe Vardiya Sistemi: Kapanış Shift\'i, Part-Time Liste ve Devir',
    shortDesc:
      'Fastfood şubelerinde part-time shift, split shift yorgunluğu ve kapanış/açılış devrini dengeleyen esnek bir vardiya çizelgesi nasıl kurulur?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Fastfood şubesinde vardiya yazmak, yapbozun parçalarını yağmur altında birleştirmeye benzer. Kadronun bir kısmı tam zamanlı çalışır, diğer kısmı ise üniversite ders programına veya ikinci işe göre esnek **part-time shift** talep eder. Cuma akşamı paket servis siparişleri patladığında mutfakta tek bir kişi eksikse kasa da kilitlenir, kurye çıkışı da aksar.',
    introExtra: [
      'En büyük kırılma genellikle **kapanış listesi** tarafında yaşanır. Temizlik, makine bakımı ve kasa sayımını bilen iki deneyimli çalışan aynı geceye denk gelmezse kapanış iki saat uzar; ertesi sabah açılış ekibi "tezgâh böyle bırakılır mı?" diyerek güne gergin başlar. Duvara asılan haftalık kâğıt liste ise çarşamba günü tükenmez kalemle çizilmiş bir karalamaya döner.',
    ],
    sections: [
      {
        heading: 'Şube müdürlerinin en çok zorlandığı noktalar',
        paragraphs: [],
        bullets: [
          '**Sürekli değişen okul programları:** Sınav haftaları ve ders ekleme/bırakma dönemlerinde her hafta baştan **vardiya çizelgesi** yazmak gerekir.',
          '**Split shift yorgunluğu:** Öğle ve akşam pik saatleri için bölünmüş vardiyalar dengesiz kullanıldığında çalışanın gününün tamamı yolda geçer ve personel devri hızlanır.',
          '**Eksik kapanış ve açılış devri:** Açılış ekibi hazırlığı yarım bulduğunda öğle servisi doğrudan gecikmeli başlar.',
          '**Ay sonunda karışan saatler:** Kimin kaç saat tam zamanlı, kaç saat ek mesai çalıştığını kâğıttan toplamak hata riskini büyütür.',
        ],
      },
      {
        heading: 'Esnek kadroda düzen kurmanın pratik yolu',
        paragraphs: [
          'Önce haftanın yoğun günleri (cuma, cumartesi, pazar) ile sakin günleri ayrılır. Ardından her shift için "mutfakta en az şu kadar, kasada en az şu kadar" kuralı konur. Kişi bazlı izin günleri ve çalışma saatleri netleştiğinde **vardiya listesi** her hafta kavgasız biçimde çıkar ve sürpriz boşluklar azalır.',
        ],
      },
      {
        heading: 'otomatikvardiya.com şube yönetimini nasıl sadeleştirir?',
        paragraphs: [
          '`otomatikvardiya.com`, hızlı sirkülasyonlu şube ekiplerinde haftalık planlama süresini dakikalara indirir. Hızlı Liste aracını kullanarak ekip üyelerini ve çalışma kurallarını girip okunaklı bir çizelge alabilirsiniz. Saat ve fazla mesai dengesi net göründüğü için hem müdürün işi kolaylaşır hem de çalışanlar kendi programını önceden bilir.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'kullanim-perakende', 'blog-magaza', 'rehber-liste-hazirlama', 'sss'],
  },
  {
    id: 'blog-magaza',
    kicker: 'Hizmet & Perakende',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-magaza.jpg`,
    featuredImageAlt: 'Giyim mağazasında hafta sonu vardiyasında müşteriye yardımcı olan satış ekibi',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-magaza-2.jpg`,
    secondaryImageAlt: 'Kapanış vardiyasında reyonları düzenleyen mağaza çalışanı',
    title: 'Giyim ve Mağazacılıkta Vardiya Planı: Hafta Sonu Shift\'i, Kasa Dengesi ve Liste',
    shortDesc:
      'AVM ve giyim mağazalarında hafta sonu shift\'i, kasa dengesi, depo/mal kabul günleri ve izin sırasını dengeleyen bir mağaza vardiya planı.',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'AVM içindeki bir giyim mağazasında vardiya düzeni, vitrinin arkasındaki görünmez iskelettir. Hafta içi öğleden sonra sakin geçen saatler, cumartesi öğleden sonra indirim kampanyasıyla bir anda tersine döner. Kabin sırası uzar, depo yenilemesi aksar, kasa kuyruğu mağazanın ortasına kadar gelir.',
    introExtra: [
      'Mağaza müdürlerinin en çok zorlandığı yer, **hafta sonu nöbeti** dengesi ve kampanya/stok günlerindeki izin sırasıdır. Kâğıt üzerinde hazırlanan aylık **personel listesi** çoğu zaman raporlara veya ani değişimlere göre güncellenmez. Bir kişi izinli sanılırken mesaj grubunda "benim yerime Ayşe girecek" yazısı dolaşır ve gün sonunda kimin kaç saat çalıştığı karışır.',
    ],
    sections: [
      {
        heading: 'Mağazacılıkta sık karşılaşılan vardiya hataları',
        paragraphs: [],
        bullets: [
          '**Kasa ve satış katı kopukluğu:** Aynı anda iki deneyimli kasiyerin izne çıkması hafta sonu yoğunluğunda kuyruk yaratır.',
          '**Adaletsiz hafta sonu dağılımı:** Sürekli aynı çalışanların cumartesi-pazar mağazada kalması motivasyonu ve satış enerjisini düşürür.',
          '**Depo ve ürün yerleşim günlerinin unutulması:** Mal kabul gününde vardiya sayısı artırılmadığında raflar boş kalır.',
          '**Geç açıklanan çizelge:** Çalışanların kendi programını bir gün önceden öğrenmesi özel hayat dengesini bozar ve istifaları tetikler.',
        ],
      },
      {
        heading: 'İyi bir AVM shift sistemi nasıl olmalı?',
        paragraphs: [
          'Başarılı bir **mağaza vardiya planı**, açılış-kapanış saatleri kadar ara vardiyaları da dengeler. Çalışanların haftalık izin günleri (örneğin hafta içi 1 veya 2 gün) net biçimde sabitlenir ve mümkünse en az iki hafta önceden duyurulur. Böylece hem satış katındaki enerji korunur hem de devamsızlık azalır.',
        ],
        table: {
          headers: ['Mağaza Alanı', 'Riskli Uygulama', 'Önerilen Planlama'],
          rows: [
            ['Kasa noktası', 'Yedeksiz izin onayı', 'Her shift\'te deneyimli kasiyer eşleşmesi'],
            ['Kabin ve kat', 'Pik saatte eksik personel', 'Hafta sonu güçlendirilmiş ara vardiya'],
            ['Depo / Mal kabul', 'Standart kadroyla devam', 'Teslimat gününe özel ek planlama'],
          ],
        },
      },
      {
        heading: 'otomatikvardiya.com mağaza müdürüne ne sağlar?',
        paragraphs: [
          '`otomatikvardiya.com`, şube müdürlerini tek tek telefon açıp "yarın gelebilir misin?" demekten kurtarır. Zorunlu haftalık saatleri ve izin günlerini girerek dengeli bir **çizelge** oluşturabilir, çalışanların saat toplamlarını tek bakışta takip edip güncel listeyi ekiple paylaşabilirsiniz.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'kullanim-perakende', 'blog-fastfood', 'rehber-haftalik-izin', 'sss'],
  },
  {
    id: 'blog-ozel-guvenlik',
    summary: {
      text: 'Özel güvenlikte liste, her noktayı kesintisiz dolu tutarken dinlenme süresini korumak üzerine kuruludur. 12/24 ya da 8 saatlik düzeni seçin, her nokta için zorunlu kişi sayısını girin; sistem kimseyi dinlenmesi dolmadan tekrar göreve yazmaz ve fazla mesai farkını sekiz saatlik basamaklarla dengeler.',
      steps: [
        'Vardiya tipini seçin (12/24 veya 8 saatlik üçlü düzen).',
        'Her nokta için zorunlu kişi sayısını tanımlayın.',
        'Dinlenme süresi kuralını belirleyin; sistem buna uyar.',
        'Fazla mesai farkını sekiz saatlik basamakla dengeleyin.',
      ],
    },
    kicker: 'Güvenlik & Acil',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-ozel-guvenlik.jpg`,
    featuredImageAlt: '12/24 vardiya düzeninde görev başında olan özel güvenlik ekibi',
    secondaryImage: `${BLOG_IMAGE_BASE}/blog-ozel-guvenlik-2.jpg`,
    secondaryImageAlt: 'Gece vardiyasında güvenlik kamerası ekranlarını izleyen özel güvenlik görevlisi',
    title: 'Özel Güvenlik Vardiya Sistemi: 12/24 ve 8 Saatlik Shift, Nokta Listesi ve Fazla Mesai',
    shortDesc:
      'Özel güvenlikte 12/24 ve 8 saatlik shift, nokta listesi, dinlenme süresi ve fazla mesai dengesini koruyan şeffaf bir nöbet çizelgesi.',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Özel güvenlikte vardiya düzeni esneklik kaldırmaz; kapı hiçbir koşulda boş kalmaz. İster site ister kampüs ister lojistik sahası olsun, nokta sayısı ve devir saati sabittir. Buna rağmen **nöbet listesi** hazırlanırken en sık yapılan hata, "nasıl olsa nöbet tutuyorlar" diyerek dinlenme aralıklarını ve **fazla mesai dengesi** hesabını görmezden gelmektir.',
    introExtra: [
      'Özellikle **12/24 shift** veya üçlü vardiya yapısında bir personelin üst üste geceye yazılması ciddi dikkat dağınıklığı yaratır. Ani rapor veya görevlendirme geldiğinde vardiya amiri telefon rehberini altüst eder; ay sonunda kimin kaç saat fazla mesai yaptığı defter sayfaları arasında kaybolur.',
    ],
    sections: [
      {
        heading: 'Saha güvenliğinde planlamayı zorlaştıran etkenler',
        paragraphs: [],
        ordered: true,
        bullets: [
          '**Tek kişilik noktalarda yedek eksikliği:** Nöbetçinin geç kalması veya rahatsızlanması durumunda devreye girecek yedek kişi baştan belli değildir.',
          '**Dinlenme süresi ihlalleri:** Gece çıkışlı bir personelin ertesi gün tekrar gündüze yazılması sahadaki uyanıklığı ve güvenliği düşürür.',
          '**Nokta bazlı dengesizlik:** Bazı çalışanlar sürekli sakin iç noktaya yazılırken bazılarının hep yoğun ana kapıya verilmesi ekip içinde gerilim doğurur.',
          '**Kayıtsız kalan ek nöbetler:** Başka bir arkadaşın yerine tutulan nöbetler tabloya işlenmezse ay sonunda maaş ve mesai hesapları tutmaz.',
        ],
      },
      {
        heading: 'Güvenilir bir nokta çizelgesi nasıl oluşturulur?',
        paragraphs: [
          'İlk adım, her güvenlik noktasının gerektirdiği asgari kişi sayısını ve devir saatini sabitlemektir. Ardından haftalık/aylık zorunlu çalışma süresi ve izin günleri kurallara bağlanır. Değişim gerektiğinde tüm tabloyu baştan yazmak yerine kimin hangi gün müsait olduğunu ve aylık toplam saatini görebilmek vardiya amirine büyük hız kazandırır.',
        ],
      },
      {
        heading: 'otomatikvardiya.com ile şeffaf ve adil güvenlik vardiyası',
        paragraphs: [
          '`otomatikvardiya.com`, defter ve dağınık Excel dosyalarıyla uğraşmak istemeyen güvenlik ekipleri için pratik bir çözüm sunar. Hızlı Liste üzerinden ekip sayısını, zorunlu saati ve izin kurallarını girip dengeli bir **özel güvenlik vardiya** listesi çıkarabilirsiniz. Çalışılan ve fazla mesai sütunları net göründüğü için sahada güven duygusu ve adalet korunur.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'kullanim-ozel-guvenlik', 'blog-polis', 'blog-itfaiye', 'sss'],
  },
  {
    id: 'blog-kura-carki',
    summary: {
      text: 'Aynı güne birden fazla kişi boşluk isterse kararı kişisellikten çıkarın: çizelgede o güne tıklayıp kura çarkını açın, adayları ekleyin ve çarkı çevirin. Çıkan isim tek tıkla listeye işlenir; seçim herkesin gördüğü tarafsız bir çekilişle yapıldığı için tartışma azalır.',
      steps: [
        'Çizelgede çakışma yaşanan güne tıklayın.',
        'Boşluk isteyen kişileri çarka ekleyin, kaç kişi seçileceğini girin.',
        'Çarkı çevirin; sonuç herkesin önünde belli olsun.',
        'Çıkan ismi tek tıkla çizelgeye uygulayın.',
      ],
    },
    kicker: 'Kura & Adil Dağıtım',
    featuredImage: `${BLOG_IMAGE_BASE}/blog-kura-carki.jpg`,
    featuredImageAlt:
      'otomatikvardiya.com kura çarkı ekranı — katılacaklar aday listesi ve dönen çark',
    title:
      'Aynı Güne Birden Fazla Kişi Boşluk İstediğinde Ne Yapmalı? Kura Çarkı ile Adil Çözüm',
    shortDesc:
      'Aynı gün birden fazla çalışan boşluk istediğinde tartışma çıkmadan nasıl karar verilir? Göz önünde dönen kura çarkıyla adil ve tek tıkla çizelgeye işlenen çözüm.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Vardiya ve nöbet listesi hazırlarken yöneticilerin en çok zorlandığı anlardan biri çakışan taleplerdir. Örneğin bir günde 3 kişi aynı anda boşluk ister ama o gün kadro gereği yalnızca 1 ya da 2 kişiye boşluk verilebilir. *"Geçen ay ona verdin, bu sefer benim sıram"* ya da *"Neden beni seçmedin?"* gibi gerilimleri bitirmenin en temiz yolu, kararı kişisellikten çıkarıp göz önünde **kura çarkıyla** vermektir.',
    sections: [
      {
        heading: '1. Sorun: Çakışan Boşluk Talepleri',
        level: 2,
        paragraphs: [],
        bullets: [
          'Aynı güne birden fazla kişinin izin veya boşluk yazması, liste yapan kişiyi istemeden de olsa hakem konumuna sokar.',
          'Sözlü veya mesaj grubundan yapılan seçimler şeffaf olmadığı için ekip içinde haksızlık hissi yaratabilir.',
          'Karar verildikten sonra bunu tekrar çizelgeye tek tek işlemek zaman kaybıdır ve hata riski taşır.',
        ],
      },
      {
        heading: '2. Çözüm: Gün Üzerinden Kura Çarkı',
        level: 2,
        paragraphs: [
          '**otomatikvardiya.com** içindeki kura çarkı tam olarak bu anlar için çalışır:',
        ],
        ordered: true,
        bullets: [
          '**Güne tıkla:** Çizelgede çakışma yaşanan güne tıklanır ve çark sistemine geçilir.',
          '**Adayları ve sayıyı belirle:** O gün boşluk talep eden kişiler çarka eklenir ve kaç kişinin seçileceği girilir (örneğin 3 kişiden 1 kişi).',
          '**Çarkı çevir:** Sistem herkesin görebileceği şekilde adil bir çekiliş yapar.',
          '**Tek tıkla çizelgeye ekle:** Çarktan çıkan kişiler, yönetici tarafından **tek tıkla** doğrudan vardiya çizelgesine işlenir.',
        ],
      },
      {
        heading: '3. Hem Ekip Sisteminde Hem Hızlı Listede',
        level: 2,
        paragraphs: [
          'Bu özellik yalnızca üyelikli ekiplere özel değildir; **ekip sistemindeki yönetici ekranında** da, üyeliksiz kullanılan **hızlı liste** kısmında da aynı şekilde kullanılabilir. Böylece ister düzenli bir ekibi yönetiyor ol ister anlık tek seferlik bir liste yapıyor ol, çakışan boşluk taleplerini saniyeler içinde ve adil şartlarda çözebilirsin.',
        ],
      },
      {
        heading: 'Hemen Dene',
        level: 2,
        paragraphs: [
          'Bir sonraki listenin çakışan günlerinde karar yükünü tek başına sırtlamak yerine **[otomatikvardiya.com](https://otomatikvardiya.com)** üzerinden güne tıklayıp çarkı çevirebilir, çıkan sonucu tek tıkla çizelgene ekleyebilirsin.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'araclar', 'kullanim-perakende', 'blog-devir-kidem-shift', 'blog-degisim-sablon-sozluk', 'sss'],
  },
];

/**
 * Evergreen landing / hub pages (tools, use-cases). Kept SEPARATE from TOPIC_ARTICLES so the
 * home-page bento grid stays untouched; the article renderer and seo.ts look these up too.
 */
export const SITE_ARTICLES: TopicArticle[] = [
  {
    id: 'araclar',
    kicker: 'Araçlar',
    title: 'Otomatik Vardiya Araçları: Hangisini Ne Zaman Kullanırsınız?',
    shortDesc:
      'Hesapsız Hızlı Liste, oturum kodlu Ekip Yönetimi, çakışan boşluk için Kura Çarkı ve fazla mesai hesabı. Dört araç, dört farklı ihtiyaç.',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Vardiya planlaması tek bir ekranda bitmez. Kimi gün elinizdeki kadroyla hızlı bir deneme listesi çıkarırsınız, kimi gün koca bir ekibi oturum koduyla toplarsınız; bazen de aynı güne düşen boşluk taleplerini tarafsız bir çekilişle çözersiniz. Otomatik Vardiya’daki araçlar bu ayrı anlar için ayrı tasarlandı. Hepsi ücretsiz ve birbirine bağlı çalışır; birinde kurduğunuz mantık diğerinde de geçerlidir.',
    summary: {
      text: 'Tek seferlik bir deneme için hesap açmadan Hızlı Liste’yi kullanın. Düzenli bir ekibi yönetiyorsanız oturum koduyla Ekip Yönetimi’ne geçin. Aynı güne düşen boşluk taleplerini Kura Çarkı tarafsız çözer; kişiler arasındaki saat farkını ise fazla mesai hesabı sekiz saatlik basamaklarla dengeler.',
      steps: [
        'Tek seferlik liste, hesap istemeyen deneme → Hızlı Liste',
        'Düzenli ekip, çalışandan talep toplama → Ekip Yönetimi (6 haneli oturum kodu)',
        'Aynı güne çakışan boşluk / nöbet → Kura Çarkı',
        'Dengesiz saat, part-time veya saatlik çalışan → Fazla mesai ve özel durum hesabı',
      ],
    },
    sections: [
      {
        heading: 'Hızlı Liste: Hesap Açmadan Deneme',
        paragraphs: [
          'Hızlı Liste, giriş yapmadan tarayıcıda çalışır. Kişileri yazarsınız, dönemi ve vardiyaları seçersiniz, çizelge saniyeler içinde önünüze gelir. Sayfayı kapattığınızda veri sizde kalmaz; bu yüzden tek seferlik bir plan, bir deneme ya da başka bir araca geçmeden önce “şuna benzeyecek mi” kontrolü için en pratik yoldur.',
        ],
        bullets: [
          'Kayıt, kart veya kurulum yok; doğrudan ekrana yazarsınız.',
          'Haftalık zorunlu saat, izin günü ve vardiya sayıları aynı ekranda ayarlanır.',
          'Beğendiğiniz çizelgeyi CSV veya yazdırılabilir görünümle dışarı alabilirsiniz.',
        ],
      },
      {
        heading: 'Ekip Yönetimi: Oturum Kodu ve Talep Toplama',
        paragraphs: [
          'Aynı ekiple her ay liste yapıyorsanız tek seferlik ekran yorar. Ekip Yönetimi’nde yönetici bir kez 6 haneli oturum kodu oluşturur, çalışanlar bu kodla kendi hesaplarına girer. İzin ve boşluk talepleri takvimden toplanır, ekip içinde görünür olur; liste önce taslak olarak yalnızca yöneticiye açılır, “Çalışanlarla Paylaş” denince ekibe iner.',
        ],
        bullets: [
          'Çalışan talepleri WhatsApp grubunda kaybolmaz, takvime düşer.',
          'Onaylanan izinler bir sonraki listede otomatik korunur.',
          'Değişiklik olursa yeniden paylaşılana kadar ekip son onaylı listeyi görür.',
        ],
      },
      {
        heading: 'Kura Çarkı: Çakışan Boşlukları Tarafsız Çöz',
        paragraphs: [
          'Bir güne birden fazla kişi boşluk ister ama kadro sadece bir ya da ikisine izin veriyorsa, kararı kişisellikten çıkarmak gerekir. Kura Çarkı tam bu an için var: adayları ekler, kaç kişi seçileceğini girer, çarkı çevirirsiniz; çıkan isim tek tıkla çizelgeye işlenir. Çark hem hesapsız [Kura Çarkı](/kura) sayfasında hem de çizelgede güne tıklayarak kullanılabilir.',
        ],
      },
      {
        heading: 'Fazla Mesai ve Özel Durum Hesabı',
        paragraphs: [
          'Herkes tam zamanlı ve eşit yükte değildir. Part-time çalışan, saatlik gelen biri ya da belirli günleri kapalı olan personel listeyi bozmamalı. Fazla mesai hesabı, çalışılan saatle zorunlu saat arasındaki farkı kişiler arasında sekiz saatlik basamaklar hâlinde eşitlemeye çalışır; kişiye özel durumlar da bu dengeye katılır. Bu mantığın pratik anlatımı ayrı bir sayfada örneklerle duruyor.',
        ],
      },
      {
        heading: 'Hangi Araç Ne Zaman?',
        paragraphs: [],
        table: {
          headers: ['Durum', 'Önerilen araç', 'Hesap gerekir mi?'],
          rows: [
            ['Bir kerelik liste, hızlı deneme', 'Hızlı Liste', 'Hayır'],
            ['Düzenli ekip, çalışandan talep toplama', 'Ekip Yönetimi', 'Evet (oturum kodu)'],
            ['Aynı güne çakışan boşluk / nöbet', 'Kura Çarkı', 'Hayır (çark hesapsız da çalışır)'],
            ['Part-time, saatlik, dengesiz saat', 'Fazla mesai ve özel durum hesabı', 'Her iki araçta da var'],
          ],
        },
      },
    ],
    internalLinks: ['hizli-liste', 'araclar-mesai-ozel-durum', 'kullanim-alanlari', 'blog-kura-carki', 'rehber'],
  },
  {
    id: 'araclar-mesai-ozel-durum',
    kicker: 'Araçlar · Hesap Mantığı',
    title: 'Fazla Mesai ve Özel Durum Hesabı: Part-Time, Saatlik ve 8 Saatlik Basamak',
    shortDesc:
      'Part-time ve saat bazlı çalışanların yükü, kişiye özel durumlar ve fazla mesainin sekiz saatlik basamakla eşitlenmesi pratikte nasıl çalışır?',
    readTime: '4 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Vardiya listesinde asıl tartışma çoğu zaman “kim ne kadar çalıştı” sorusunda çıkar. Bir ekipte herkes tam zamanlı ve eşit koşullarda olsa iş kolaydır; ama gerçek ekiplerde yarı zamanlı biri, haftada üç gün gelen bir öğrenci ya da sağlık nedeniyle gece yazılamayan bir çalışan vardır. Otomatik Vardiya bu farkları listeyi bozmadan hesaba katar.',
    summary: {
      text: 'Fazla mesai, bir kişinin çalıştığı saat ile o ay için zorunlu saati arasındaki farktır. Dağıtım bu farkı ekip içinde sekiz saatlik basamaklar hâlinde eşitlemeye çalışır; part-time ve saatlik çalışanların zorunlu saati kendi düzenine göre düşer, kişiye özel durumlar da aynı hesaba girer.',
      steps: [
        'Zorunlu saat: hafta içi 8, arife 5, hafta sonu ve resmî tatil 0 saat',
        'İzin ve rapor günleri zorunlu saatten düşülür',
        'Fazla mesai = çalışılan saat − zorunlu saat',
        'Dağıtım bu farkı 8 saatlik basamaklarla kişiler arasında eşitler',
      ],
    },
    sections: [
      {
        heading: 'Zorunlu Saat Nedir, Nasıl Hesaplanır?',
        paragraphs: [
          'Her çalışanın bir aylık “zorunlu saat” tabanı vardır. Haftalık çalışma süresi beşe bölünür; varsayılan 40 saatlik düzende günlük zorunlu saat 8 olur. Hafta içi günler 8, arife günü 5, hafta sonu ve resmî tatil 0 saat sayılır. İzinli veya raporlu geçen günlerin zorunlu saati tabandan düşülür; yani o gün için çalışma borcu doğmaz.',
        ],
      },
      {
        heading: 'Fazla Mesai ve 8 Saatlik Basamak',
        paragraphs: [
          'Fazla mesai, kişinin ay boyunca fiilen çalıştığı saatten zorunlu saatini çıkarınca kalan farktır. Dağıtım yapılırken amaç, bu farkı ekip içinde olabildiğince eşit tutmaktır. Saatler tek tek değil, sekiz saatlik basamaklar hâlinde dengelenir: bir vardiya eklemek ya da çıkarmak kişiye genelde 8 saat ekler veya düşer, bu yüzden denge adım adım yürür. En yüksek saat farkı sınırını yönetici, Profil ve Ayarlar ekranından belirler.',
        ],
        bullets: [
          'Bir çalışana fazladan gece nöbeti yazmak dengeyi 8 saatlik bir basamakla değiştirir.',
          'Hedef, en çok çalışanla en az çalışan arasındaki farkı yöneticinin sınırı içinde tutmaktır.',
          'Sınır tutmazsa sistem uyarır; isterseniz başka bir ihtimal üretirsiniz.',
        ],
      },
      {
        heading: 'Part-Time ve Saat Bazlı Çalışanlar',
        paragraphs: [
          'Yarı zamanlı veya saatlik çalışan biri, tam zamanlının yüküyle karşılaştırılırsa hep “eksik” görünür. Bu yüzden part-time çalışanın zorunlu saati kendi çalışma düzenine göre belirlenir; ekip ortalamasına değil, kendi tabanına göre değerlendirilir. Böylece haftada üç gün gelen biri, beş gün gelenle aynı açığı taşıyor gibi görünmez.',
        ],
      },
      {
        heading: 'Kişiye Özel Durumlar',
        paragraphs: [
          'Her çalışanın kendi koşulu listeye tek tek işlenebilir: belirli günleri kapalı olan, gece yazılamayan, haftalık izin günü sayısı farklı olan ya da sadece belirli vardiyalara girebilen kişiler tanımlanır. Liste hazırlanırken bu kurallar otomatik gözetilir; elle düzeltmeyle uğraşmazsınız. Aynı alanlar hem hesapsız Hızlı Liste ekranında hem de ekip alanında bulunur.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'araclar', 'rehber-yillik-mesai', 'blog-haftalik-saat-mesai', 'sss'],
  },
  {
    id: 'kullanim-alanlari',
    kicker: 'Kullanım Alanları',
    title: 'Kullanım Alanları: Hangi İş Kolunda Nasıl Vardiya Kurulur?',
    shortDesc:
      'Hastane nöbetinden çağrı merkezine, özel güvenlik 12/24’ten fabrika vardiya değişimine ve perakendeye: her sektörün kendi sorununa göre liste kurma yolları.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      '“Tek doğru vardiya şablonu” diye bir şey yok. Hastanenin derdiyle çağrı merkezinin derdi, fabrikanın hat dengesiyle mağazanın hafta sonu yoğunluğu aynı değildir. Otomatik Vardiya her iş kolunda aynı çekirdek mantıkla çalışır ama kuralları sizin düzeninize göre kurarsınız. Aşağıdaki sayfalar, en sık karşılaşılan iş kollarında listeyi nasıl kuracağınızı saha diliyle anlatır.',
    summary: {
      text: 'Çekirdek mantık her yerde aynıdır: kişiler, vardiyalar, izin kuralları ve saat dengesi. Değişen, her iş kolunun kendi kısıtıdır; hastanede kıdem ve gece nöbeti, çağrı merkezinde pik saat, güvenlikte 12/24 dinlenmesi, fabrikada hat dengesi, perakendede çakışan boşluk.',
    },
    sections: [
      {
        heading: 'Sektöre Göre Değişen Tek Şey: Kısıtlar',
        paragraphs: [
          'Sisteme girdiğinizde vardiya sayısını, saat aralıklarını, hafta içi ve tatil kadrosunu, saat farkı sınırını ve dinlenme tercihlerini kendiniz belirlersiniz. Bir hastane üç vardiya ve ağır gece nöbetiyle çalışırken, bir mağaza iki vardiya ve yoğun hafta sonuyla çalışır. Platform bu farkı “ayar” olarak görür; sizi tek bir kalıba sıkıştırmaz.',
        ],
      },
      {
        heading: 'Hangi Sayfaya Bakmalısınız?',
        paragraphs: [
          'Aşağıdaki başlıklar, kendi iş kolunuza en yakın örnekten başlamanız için ayrıldı. Her sayfada o sektörün tipik sorunları ve listeyi kurarken dikkat edilecek noktalar var.',
        ],
        bullets: [
          'Hastane ve servis nöbetleri: gece nöbeti, kıdem dengesi ve devir teslim.',
          'Çağrı merkezi: pik saat yoğunluğu, mola çakışması, hafta sonu adaleti.',
          'Özel güvenlik: 12/24 ve 8 saat, nokta listesi, dinlenme süresi.',
          'Fabrika ve üretim: üçlü shift, hat dengesi, rapor/izin açığı.',
          'Perakende: hafta sonu yoğunluğu, kasa dengesi, çakışan boşluk kurası.',
        ],
      },
    ],
    internalLinks: ['kullanim-hastane', 'kullanim-cagri-merkezi', 'kullanim-ozel-guvenlik', 'kullanim-fabrika', 'kullanim-perakende'],
  },
  {
    id: 'kullanim-hastane',
    kicker: 'Kullanım Alanı · Sağlık',
    title: 'Hastane ve Servis Nöbetleri İçin Vardiya Listesi',
    shortDesc:
      'Yoğun bakım, acil ve yataklı serviste gece nöbeti, kıdem dengesi ve devir teslim açıklarını bitiren bir nöbet listesi nasıl kurulur?',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Hastanede liste, çoğu zaman ay sonunda kimin kaç gece yazdığına bakınca patlar. Bir hemşire üst üste üç gece görünür, bir başkası ayı neredeyse gündüz geçirir; aradaki fark konuşulmaya başlanınca motivasyon düşer. Servis nöbetinde amaç, kesintisiz kadroyu bozmadan bu yükü dengeli ve şeffaf dağıtmaktır.',
    summary: {
      text: 'Nöbet listesini kurarken önce zorunlu kadroyu (her vardiyada kaç kişi) ve gece dinlenmesini sabitleyin; sonra kıdem ve saat farkını sınır içinde tutarak dağıtın. Devir teslim notunu listeye bağlayın ki bir sonraki ekip boşlukla karşılaşmasın.',
      steps: [
        'Vardiya ve kadro sayısını birime göre girin (gündüz/gece, hafta sonu ayrı).',
        'Gece çıkışı dinlenme kuralını ve saat farkı sınırını belirleyin.',
        'İzin ve raporları işaretleyin; açık kalan nöbetleri sistem dağıtsın.',
        'Çakışan boşlukta kura çarkıyla tarafsız seçim yapın.',
      ],
    },
    sections: [
      {
        heading: 'Gece Nöbeti ve Dinlenme',
        paragraphs: [
          'Gece nöbetinin ardından gelen dinlenme, hem yasal hem insani bir gerekliliktir. Listeyi kurarken gece çıkışının ertesi günü nasıl sayılacağını belirlersiniz; sistem bir kişiye üst üste ağır gece dizmekten kaçınır. Böylece “yine mi ben” tartışması listenin kendisinde çözülür.',
        ],
      },
      {
        heading: 'Kıdem ve Saat Dengesi',
        paragraphs: [
          'Kıdemli ve yeni başlayan arasındaki denge hassas bir konudur. Saat farkı sınırını yönetici belirler; dağıtım en çok çalışanla en az çalışan arasındaki farkı bu sınır içinde tutmaya çalışır. İzin ve boşluk talepleri de hesaba katıldığı için planlanan izinler korunurken kalan nöbetler hakkaniyetle paylaşılır.',
        ],
      },
      {
        heading: 'Devir Teslim Açığını Kapatmak',
        paragraphs: [
          'Nöbette asıl kriz, bir ekip çıkarken diğerinin tam girmemesiyle yaşanır. Çizelgeyi tek merkezden güncel tuttuğunuzda kimin hangi sürüme baktığı belli olur; değişiklik olduğunda liste yeniden paylaşılır ve herkes aynı tabloyu görür.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'blog-acil-triyaj', 'blog-devir-kidem-shift', 'kullanim-alanlari', 'sss'],
  },
  {
    id: 'kullanim-cagri-merkezi',
    kicker: 'Kullanım Alanı · Hizmet',
    title: 'Çağrı Merkezi Vardiyaları: Pik Saat ve Shift Rotasyonu',
    shortDesc:
      'Çağrı merkezinde pik saat yoğunluğu, mola çakışması ve hafta sonu adaletini dengeleyen bir vardiya düzeni kurmanın pratik yolu.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Çağrı merkezinde gün, telefonun en çok çaldığı saatlere göre şekillenir. Sabah ve öğle sonrası pik yaparken gece seyrelir; listeyi bu eğriye göre kurmazsanız ya müşteri bekler ya da masa boş kalır. İşin püf noktası, yoğunluğu doğru saatlere kadro basmak ama bunu hafta sonu adaletini bozmadan yapmaktır.',
    summary: {
      text: 'Önce pik saatleri ayrı birer vardiya gibi düşünün ve o dilimlere daha çok kişi atayın. Molaları aynı anda değil kaydırmalı verin; hafta sonu ve gece yükünü ekip içinde dönüşümlü dağıtın ki aynı kişiler sürekli ağır dilimde kalmasın.',
    },
    sections: [
      {
        heading: 'Pik Saati Kadroya Çevirmek',
        paragraphs: [
          'Yoğunluk sabit değilse kadro da sabit olmamalı. Vardiya aralıklarını pik saatleri kapsayacak şekilde kurar, o dilimlere daha fazla kişi atarsınız. Sakin saatlerde ise kadroyu inceltip personeli yormadan kapsamı korursunuz.',
        ],
      },
      {
        heading: 'Mola Çakışmasını Önlemek',
        paragraphs: [
          'Herkes aynı anda molaya çıkarsa hat düşer. Vardiya içi molaları kaydırmalı planlamak, pik anında masada yeterli kişinin kalmasını sağlar. Liste bu dengeyi kurulurken gözettiği için sonradan tek tek düzeltmeyle uğraşmazsınız.',
        ],
      },
      {
        heading: 'Hafta Sonu ve Gece Adaleti',
        paragraphs: [
          'Hafta sonu ve gece vardiyaları ekip içinde en çok tartışılan dilimlerdir. Dağıtım bu dilimleri dönüşümlü yazmaya çalışır; saat farkı sınırı sayesinde aynı kişiler sürekli ağır tarafta kalmaz. Çakışan boşluk talepleri de kura çarkıyla tarafsız çözülür.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'blog-cagri-merkezi', 'blog-kura-carki', 'kullanim-alanlari', 'sss'],
  },
  {
    id: 'kullanim-ozel-guvenlik',
    kicker: 'Kullanım Alanı · Güvenlik',
    title: 'Özel Güvenlik 12/24 Vardiya ve Nokta Listesi',
    shortDesc:
      '12/24 ve 8 saatlik güvenlik vardiyalarında dinlenme süresini koruyarak nokta listesi ve fazla mesai dengesini kuran çizelge nasıl hazırlanır?',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Özel güvenlikte liste, çoğu zaman noktaların kesintisiz dolu kalması zorunluluğuyla başlar. 12/24 düzeninde bir ekip on iki saat görevde kalır, yirmi dört saat dinlenir; ama izin, rapor ya da ani ayrılma olunca bu döngü kolayca bozulur. Amaç, dinlenme süresini korurken her noktayı eksiksiz kapatmaktır.',
    summary: {
      text: '12/24 düzeninde her çalışanın görev sonrası dinlenmesini sabit tutun; dağıtım bir kişiyi dinlenmesi dolmadan tekrar göreve yazmaz. Nokta bazlı kadroyu önce doldurun, açık kalan dilimleri saat farkı sınırı içinde dengeli dağıtın.',
      steps: [
        'Vardiya tipini seçin (12/24 veya 8 saatlik üçlü düzen).',
        'Her nokta için zorunlu kişi sayısını girin.',
        'Dinlenme süresi kuralını belirleyin; sistem buna uyar.',
        'Fazla mesai farkını sekiz saatlik basamakla dengeleyin.',
      ],
    },
    sections: [
      {
        heading: '12/24 Dinlenmesini Korumak',
        paragraphs: [
          'On iki saatlik görevin ardından gelen dinlenme, hem performans hem güvenlik açısından pazarlık konusu değildir. Listeyi kurarken dinlenme kuralını bir kez tanımlarsınız; dağıtım bir kişiyi süresi dolmadan tekrar göreve yazmaz. Böylece “açık var” diye birini üst üste nöbete dizme refleksi listenin kendisinde engellenir.',
        ],
      },
      {
        heading: 'Nokta Listesi ve Kesintisiz Kapsama',
        paragraphs: [
          'Her noktanın kendi kadrosu vardır ve hiçbiri boş kalmamalıdır. Noktaları ayrı birer kadro olarak tanımlayıp zorunlu kişi sayısını girdiğinizde, açık kalan dilimleri sistem önce görünür kılar, sonra dengeli doldurur. İzin ve rapor açıkları da aynı tabloda işaretlenir.',
        ],
      },
      {
        heading: 'Fazla Mesai ve Adil Dağıtım',
        paragraphs: [
          'Güvenlikte fazla mesai hızla birikir. Saat farkını ekip içinde sekiz saatlik basamaklarla dengelemek, aynı kişilerin sürekli fazla çalışmasını önler. Çakışan boşluk taleplerinde kura çarkı tarafsız bir seçim sunar.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'blog-ozel-guvenlik', 'araclar-mesai-ozel-durum', 'kullanim-alanlari', 'sss'],
  },
  {
    id: 'kullanim-fabrika',
    kicker: 'Kullanım Alanı · Üretim',
    title: 'Fabrika ve Üretim Vardiya Değişimi: Üçlü Shift ve Hat Dengesi',
    shortDesc:
      'Üretim hattında üçlü vardiya, rapor/izin açığı ve hat dengesini bozmadan vardiya değişimini yöneten bir liste nasıl kurulur?',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Fabrikada günün ne zaman başladığı turnikeden değil, bant kenarındaki devir defterinden belli olur. Üçlü vardiya kâğıt üzerinde temiz görünür: üç ekip, sekizer saat. Ama pazartesi iki operatör rapor alınca liste eğilir, bir hattan çektiğinizi başka hatta açık verirsiniz. Amaç, hat dengesini koruyarak bu değişimi yönetmektir.',
    summary: {
      text: 'Üçlü shift’te her hattın zorunlu kadrosunu ayrı tutun; bir hattan kişi kaydırırken diğerinde açık doğup doğmadığını aynı tabloda görün. Rapor ve izin açıklarını işaretleyin, kalan vardiyaları saat farkı sınırı içinde dengeli dağıtın.',
      steps: [
        'Üç vardiyayı ve her hattın zorunlu kişi sayısını girin.',
        'Gece vardiyası rotasyonunu ve dinlenmeyi belirleyin.',
        'Rapor/izin günlerini işaretleyin; açıkları sistem dağıtsın.',
        'Pazar ve gece yükünü ekip içinde dönüşümlü tutun.',
      ],
    },
    sections: [
      {
        heading: 'Üçlü Shift ve Gece Rotasyonu',
        paragraphs: [
          'Üç ekip arasında gece vardiyasının dönüşümlü yazılması, hem adalet hem performans için önemlidir. Rotasyonu bir kez kurduğunuzda sistem aynı kişiyi iki hafta üst üste geceye dizmekten kaçınır. Böylece ay sonunda “kimin kaç gece yazdığı” tartışması azalır.',
        ],
      },
      {
        heading: 'Hat Dengesini Korumak',
        paragraphs: [
          'Paketlemedeki açığı kesim hattından kapatınca bu kez kesimde fire artar. Her hattı ayrı kadro olarak tanımladığınızda, bir yerden kişi kaydırmanın başka yerde açık doğurup doğurmadığını aynı ekranda görürsünüz. Böylece değişim körlemesine değil, sonucu görünerek yapılır.',
        ],
      },
      {
        heading: 'Rapor ve İzin Açıkları',
        paragraphs: [
          'Ani rapor en çok üretim listesini bozar. İzin ve raporları çizelgeye işaretlediğinizde, boşalan vardiyaları sistem önce görünür kılar, sonra saat farkı sınırını gözeterek dağıtır. Eski Excel dosyalarını elle yamamaya göre hem hızlı hem daha adildir.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'blog-fabrika', 'blog-degisim-sablon-sozluk', 'kullanim-alanlari', 'sss'],
  },
  {
    id: 'kullanim-perakende',
    kicker: 'Kullanım Alanı · Perakende',
    title: 'Perakende Vardiya Planı ve Çakışan Boşluk Kurası',
    shortDesc:
      'Mağaza ve perakendede hafta sonu yoğunluğu, kasa dengesi ve aynı güne düşen boşluk taleplerini kura çarkıyla adil çözen vardiya planı.',
    readTime: '3 dk okuma',
    updatedAt: 'Aralık 2026',
    intro:
      'Mağazada hafta sonu, haftanın geri kalanına benzemez. Cumartesi öğleden sonra kadro yetmezse kasa kuyruğu uzar, reyon boş kalır; ama herkes de aynı hafta sonunu izinli geçirmek ister. Perakende listesinin derdi, yoğunluğu doğru saate kadro basarken izin ve boşluk taleplerini adil paylaştırmaktır.',
    summary: {
      text: 'Hafta sonu ve akşam saatlerini ayrı yoğunluk dilimi olarak düşünün ve o dilimlere daha çok kişi atayın. Aynı güne düşen boşluk taleplerini kura çarkıyla tarafsız çözün; kasa gibi kritik noktaların her vardiyada dolu kalmasını zorunlu kadro olarak sabitleyin.',
    },
    sections: [
      {
        heading: 'Hafta Sonu ve Akşam Yoğunluğu',
        paragraphs: [
          'Perakendede ciro belirli saatlere sıkışır. Vardiyaları bu yoğun dilimleri kapsayacak şekilde kurar, hafta sonu ve akşam saatlerine daha fazla kişi atarsınız. Sakin saatlerde kadroyu inceltmek hem maliyeti hem personel yorgunluğunu dengeler.',
        ],
      },
      {
        heading: 'Kasa ve Kritik Nokta Dengesi',
        paragraphs: [
          'Kasa, depo veya mal kabul gibi noktalar her vardiyada dolu olmalıdır. Bunları zorunlu kadro olarak tanımladığınızda, liste bu noktaları boş bırakacak bir dağıtım üretmez. Açık kalırsa sistem uyarır, siz de kaydırarak kapatırsınız.',
        ],
      },
      {
        heading: 'Çakışan Boşluğu Kurayla Çözmek',
        paragraphs: [
          'Aynı cumartesiye üç kişi birden izin isterse ve sadece birine verilebiliyorsa, karar kişiselleşmeden çözülmeli. Güne tıklayıp kura çarkını açar, adayları ekler ve çarkı çevirirsiniz; çıkan isim tek tıkla çizelgeye işlenir. Böylece “neden hep o” sorusu ortadan kalkar.',
        ],
      },
    ],
    internalLinks: ['hizli-liste', 'blog-magaza', 'blog-kura-carki', 'kullanim-alanlari', 'sss'],
  },
];

export interface SectorGroup {
  category: string;
  professions: string[];
}

export const SECTOR_GROUPS: SectorGroup[] = [
  {
    category: 'Sağlık ve Acil Yardım',
    professions: [
      'Hemşire',
      'Doktor',
      'Paramedik',
      'ATT (Acil Tıp Teknisyeni)',
      'Ebe',
      'Sağlık Memuru',
      'Anestezi Teknikeri',
      'Radyoloji Teknikeri',
      'Laboratuvar Teknikeri',
      'Diş Hekimi',
      'Eczacı',
      'Fizyoterapist',
      'Diyaliz Teknikeri',
      'Perfüzyonist',
      'Hasta Bakıcı',
      'Veteriner Hekim',
    ],
  },
  {
    category: 'Kamu Güvenliği ve Acil Durum',
    professions: [
      'Polis',
      'Jandarma',
      'İtfaiyeci',
      'Özel Güvenlik Görevlisi',
      'Zabıta Memuru',
      'Sahil Güvenlik Personeli',
      'İnfaz ve Koruma Memuru',
      'Gümrük Muhafaza Memuru',
      'AFAD Arama Kurtarma Teknisyeni',
      '112 Çağrı Merkezi Operatörü',
    ],
  },
  {
    category: 'Havacılık, Denizcilik ve Ulaşım',
    professions: [
      'Hava Trafik Kontrolörü',
      'Pilot',
      'Kabin Memuru',
      'Uçak Bakım Teknisyeni',
      'Havalimanı Yer Hizmetleri Personeli',
      'Gemi Kaptanı',
      'Gemi Makinisti',
      'Liman Operatörü',
      'Makinist (Demiryolu)',
      'Otobüs / Metro Sürücüsü',
      'Ambulans Şoförü',
      'Lojistik ve Depo Görevlisi',
      'Ağır Vasıta Şoförü',
      'Kargo ve Kurye Görevlisi',
    ],
  },
  {
    category: 'Sanayi, Enerji, Bilişim ve Hizmet',
    professions: [
      'Fabrika Üretim Operatörü',
      'CNC Operatörü',
      'Kalite Kontrol Uzmanı',
      'Enerji Santrali Operatörü',
      'Elektrik Teknikeri',
      'Makine Bakım Teknikeri',
      'Sistem / Ağ Yöneticisi (IT)',
      'Siber Güvenlik Analisti (SOC)',
      'Çağrı Merkezi Müşteri Temsilcisi',
      'Otel Resepsiyonisti',
      'Aşçı / Şef',
      'Garson / Servis Personeli',
      'Fırıncı / Unlu Mamuller Ustası',
    ],
  },
];

export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: 'Otomatik Vardiya gerçekten ücretsiz mi?',
    a: 'Evet. Otomatik Vardiya’da hesap oluşturmak, ekip kurmak, otomatik nöbet çizelgesi hazırlamak, çalışan taleplerini yönetmek ve yazdırma/CSV çıktısı almak tamamen ücretsizdir. Herhangi bir kredi kartı veya abonelik gerekmez.',
  },
  {
    q: 'Sadece sağlık çalışanları için mi kullanılabilir?',
    a: 'Hayır. Hemşire ve doktor gibi sağlık mesleklerinin yanı sıra polis, itfaiye, özel güvenlik, fabrika üretimi, enerji santralleri, havacılık, denizcilik, çağrı merkezi, IT operasyon ve konaklama dahil vardiyalı çalışılan tüm işyerlerinde kullanılabilir.',
  },
  {
    q: 'Yönetici listeyi hazırladığında çalışanlar hemen görür mü?',
    a: 'Hayır. Oluşturulan her liste önce taslak olarak yalnızca yöneticiye görünür. Yönetici düzenlemelerini bitirip “Çalışanlarla Paylaş” butonuna bastığında liste ekibe açılır. Sonradan değişiklik yapılırsa yeniden paylaşılana kadar çalışanlar onaylı listeyi görür.',
  },
  {
    q: 'Kurumdan kuruma değişen vardiya ve izin kuralları destekleniyor mu?',
    a: 'Evet. Vardiya sayısı, saat aralıkları, hafta içi ve tatil kadro sayıları, saat farkı sınırı ve dinlenme tercihleri yönetici tarafından kurumun kendi çalışma düzenine göre ayarlanabilir. Çizelgede herhangi bir güne tıklanarak idari izin de tanımlanabilir.',
  },
  {
    q: 'Çalışanlar diğer ekip arkadaşlarının izinlerini görebilir mi?',
    a: 'Evet. Onaylanan ve onay bekleyen yıllık izin ve boşluk talepleri ekip içinde görünür; böylece çalışanlar kendi talep tarihlerini seçerken çakışmaları önceden fark edebilir.',
  },
  {
    q: 'Verilerim nerede saklanıyor?',
    a: 'Hesaplar, ekip kayıtları, çizelgeler, talepler ve ekip mesajları bulut veritabanı Supabase üzerinde saklanır; böylece aynı hesapla farklı cihazlardan giriş yapabilirsiniz. Şifreler açık metin olarak tutulmaz. Kayıtlarınızın silinmesini İletişim sayfasından isteyebilirsiniz. Ayrıntılar Gizlilik Politikası sayfasında yer alır.',
  },
  {
    q: 'Çalışan bazında haftalık izin düzeni verebilir miyim?',
    a: 'Evet. Her çalışan için ayrı bir haftalık izin günü sayısı (1 veya 2) ve izin tipi belirleyebilirsiniz: hafta içi, hafta sonu ya da rastgele (sabit gün zorlamadan aylık puantaja göre dağıtım). Bu alanlar hem hesapsız Hızlı Liste ekranında hem de ekip alanında bulunur ve listeyi hazırlarken otomatik uygulanır. Ayrıntılar Haftalık İzin ve Vardiya Kuralları rehberinde yer alır.',
  },
  {
    q: 'Fazla mesai farkı nasıl hesaplanır?',
    a: 'Fazla mesai, çalışılan saat ile zorunlu saat arasındaki farktır. Hafta içi günler 8, arife 5, hafta sonu ve resmî tatiller 0 saat zorunludur; izin ve rapor günleri zorunlu saatten düşülür. Dağıtım bu farkı kişiler arasında 8 saatlik basamaklar hâlinde eşitlemeye çalışır. En yüksek fark sınırını yönetici, Profil ve Ayarlar ekranından belirler.',
  },
  {
    q: 'Yıllık izin hafta sonuna denk gelirse ne olur?',
    a: 'Hafta sonuna veya resmî tatile denk gelen yıllık izin günü 0 saat sayılır; çünkü o gün için zaten çalışma yükümlülüğü yoktur. Böylece yıllık izin puantajı haksız yere şişirmez.',
  },
  {
    q: 'Aynı güne birden fazla kişi boşluk isterse nasıl karar verilir?',
    a: 'Çizelgede o güne tıklayıp kura çarkını açarsınız. Boşluk isteyen kişileri çarka ekler, kaç kişiye izin verileceğini girer ve çarkı çevirirsiniz; çıkan isim tek tıkla listeye işlenir. Karar herkesin gördüğü tarafsız bir çekilişle verildiği için ekip içi tartışma azalır. Kura çarkı hem ekip ekranında hem de hesapsız /kura sayfasında kullanılabilir.',
  },
  {
    q: 'Part-time veya saatlik çalışanların mesaisi nasıl hesaplanır?',
    a: 'Part-time ve saat bazlı çalışanların zorunlu saati, ekip ortalamasına değil kendi çalışma düzenine göre belirlenir. Böylece haftada üç gün gelen biri, beş gün gelenle aynı açığı taşıyormuş gibi görünmez. Kişiye özel durumlar (kapalı günler, yalnız belirli vardiyalar, farklı izin düzeni) listeye tek tek tanımlanır ve dağıtımda otomatik gözetilir.',
  },
  {
    q: 'Hızlı Liste ile Ekip Yönetimi arasındaki fark nedir?',
    a: 'Hızlı Liste hesap açmadan tarayıcıda çalışır; tek seferlik bir plan veya deneme için idealdir ve sayfayı kapatınca veri sizde kalmaz. Ekip Yönetimi ise 6 haneli oturum koduyla çalışır: çalışanlar takvimden talep gönderir, izinler ekip içinde görünür ve liste yalnızca yönetici paylaştığında açılır. Düzenli olarak aynı ekiple liste yapıyorsanız Ekip Yönetimi daha uygundur.',
  },
  {
    q: 'Fazla mesai neden 8 saatlik basamaklarla dengeleniyor?',
    a: 'Bir çalışana vardiya eklemek ya da çıkarmak yükünü genelde bir günlük (8 saat) değiştirir. Bu yüzden dağıtım, kişiler arasındaki saat farkını tek tek saatlerle değil sekiz saatlik basamaklarla eşitlemeye çalışır; denge adım adım yürür. En yüksek saat farkı sınırını yönetici, Profil ve Ayarlar ekranından belirler.',
  },
];
