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
  | 'topic-takvim';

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
];
