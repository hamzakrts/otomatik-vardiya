export type PublicPageId =
  | 'home'
  | 'hizli-liste'
  | 'rehber'
  | 'hakkimizda'
  | 'iletisim'
  | 'gizlilik'
  | 'kullanim'
  | 'topic-adalet'
  | 'topic-vardiya'
  | 'topic-gunasiri'
  | 'topic-ekip'
  | 'topic-sektorler'
  | 'topic-takvim';

/** Real URL path of every public page (also used by sitemap.xml). */
export const PUBLIC_PAGE_PATHS: Record<PublicPageId, string> = {
  home: '/',
  'hizli-liste': '/hizli-liste',
  rehber: '/rehber',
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
};

/** One name per page, used by the menu, footer, breadcrumb and browser title. */
export const PUBLIC_PAGE_LABEL: Record<PublicPageId, string> = {
  home: 'Ana Sayfa',
  'hizli-liste': 'Hızlı Liste Oluştur',
  rehber: 'Rehber',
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
};

/** Middle breadcrumb step for grouped pages. */
export const PUBLIC_PAGE_SECTION: Partial<Record<PublicPageId, string>> = {
  gizlilik: 'Yasal',
  kullanim: 'Yasal',
  'topic-adalet': 'Konular',
  'topic-vardiya': 'Konular',
  'topic-gunasiri': 'Konular',
  'topic-ekip': 'Konular',
  'topic-sektorler': 'Konular',
  'topic-takvim': 'Konular',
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
};

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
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
  sections: ArticleSection[];
}

export const HERO_IMAGE = '/src/assets/images/hero_shift_planning_1797788433401.jpg';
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
];
