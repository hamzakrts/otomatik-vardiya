import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Menu,
  MessageSquare,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  FAQ_ITEMS,
  HERO_IMAGE,
  PUBLIC_PAGE_LABEL,
  PUBLIC_PAGE_PATHS,
  PUBLIC_PAGE_SECTION,
  PublicPageId,
  SECTOR_GROUPS,
  TOPIC_ARTICLES,
  TopicArticle,
} from '../data/publicContent';
import { PWAInstallButton } from './PWAInstallButton';
import { AdSlot } from './AdSlot';
import { ConsentBanner, openConsentSettings } from './ConsentBanner';
import { QUICK_LIST_SAMPLE_FLAG } from '../utils/quickList';

interface PublicSiteProps {
  page: PublicPageId;
  onNavigate: (page: PublicPageId) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  /** Rendered on the "hizli-liste" page (the account-free generator). */
  quickListSlot?: React.ReactNode;
}

const FallbackMedia: React.FC<{ label: string; className?: string }> = ({
  label,
  className = '',
}) => (
  <div
    className={`bg-gradient-to-br from-slate-100 via-teal-50/60 to-slate-200 flex items-center justify-center p-6 text-center ${className}`}
  >
    <span className="text-sm font-medium text-slate-600">{label}</span>
  </div>
);

const SafeEditorialImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackLabel: string;
}> = ({ src, alt, className = '', fallbackLabel }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return <FallbackMedia label={fallbackLabel} className={className} />;
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const PublicSite: React.FC<PublicSiteProps> = ({
  page,
  onNavigate,
  onOpenAuth,
  quickListSlot,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState('Genel Soru');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const go = (target: PublicPageId) => {
    setMenuOpen(false);
    onNavigate(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Real links (crawlable, open in a new tab) that navigate in place on a normal click. */
  const linkProps = (target: PublicPageId) => ({
    href: PUBLIC_PAGE_PATHS[target],
    'aria-current': page === target ? ('page' as const) : undefined,
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      go(target);
    },
  });

  const isActive = (target: PublicPageId) =>
    page === target || (target === 'topic-adalet' && page.startsWith('topic-') && page !== 'topic-sektorler');

  const startSample = () => {
    try {
      sessionStorage.setItem(QUICK_LIST_SAMPLE_FLAG, '1');
    } catch {
      // ignore
    }
    go('hizli-liste');
  };

  const openAuth = (mode: 'login' | 'register') => {
    setMenuOpen(false);
    onOpenAuth(mode);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (!contactName.trim()) {
      setContactError('Lütfen ad soyad bilginizi girin.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setContactError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (contactMessage.trim().length < 15) {
      setContactError('Lütfen mesajınızı en az 15 karakter olacak şekilde yazın.');
      return;
    }
    setContactSubmitted(true);
  };

  const activeArticle: TopicArticle | undefined = TOPIC_ARTICLES.find((a) => a.id === page);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0F172A]">
      {/* Top Bar Contract: Zone 1 (wordmark) — Zone 2 (4 nav links) — Zone 3 (1 dropdown button) */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            {...linkProps('home')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Otomatik <span className="text-teal-700">Vardiya</span>
          </a>

          {/* Zone 2: 4 clean single-line text links */}
          <nav aria-label="Ana menü" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {([
              ['hizli-liste', 'Hızlı Liste'],
              ['topic-adalet', 'Özellikler'],
              ['topic-sektorler', 'Sektörler'],
              ['rehber', 'Rehber'],
              ['hakkimizda', 'Hakkımızda'],
            ] as [PublicPageId, string][]).map(([id, text]) => (
              <a
                key={id}
                {...linkProps(id)}
                className={`relative py-5 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                  isActive(id) ? 'text-teal-800 font-semibold after:absolute after:left-0 after:right-0 after:bottom-0 after:h-0.5 after:bg-teal-700' : ''
                }`}
              >
                {text}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single expandable dropdown button requested by user */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Menu className="w-3.5 h-3.5" />
              <span>Menü</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50"
              >
                <div className="px-2 pb-2 mb-1 border-b border-slate-100 space-y-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openAuth('login')}
                    className="w-full text-left px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    Giriş Yap
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => openAuth('register')}
                    className="w-full text-left px-3 py-2 text-sm font-semibold text-teal-800 bg-teal-50/70 hover:bg-teal-100/70 rounded-lg transition-colors"
                  >
                    Ücretsiz Kaydol
                  </button>
                  <PWAInstallButton
                    variant="menu"
                    label="Uygulamayı Telefona İndir"
                    onAction={() => setMenuOpen(false)}
                  />
                </div>

                <div className="px-2 space-y-0.5 text-sm text-slate-700">
                  {(['home', 'hizli-liste', 'topic-adalet', 'topic-sektorler', 'rehber', 'hakkimizda', 'iletisim'] as PublicPageId[]).map((id) => (
                    <a
                      key={id}
                      role="menuitem"
                      {...linkProps(id)}
                      className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        isActive(id) ? 'bg-teal-50 text-teal-900 font-semibold' : 'hover:bg-slate-50'
                      }`}
                    >
                      {id === 'topic-adalet' ? 'Özellikler' : PUBLIC_PAGE_LABEL[id]}
                    </a>
                  ))}
                </div>

                <div className="px-2 pt-2 mt-1 border-t border-slate-100 space-y-0.5 text-xs text-slate-500">
                  <div className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Yasal</div>
                  {(['gizlilik', 'kullanim'] as PublicPageId[]).map((id) => (
                    <a
                      key={id}
                      role="menuitem"
                      {...linkProps(id)}
                      className={`block w-full text-left px-3 py-1.5 rounded-lg transition-colors ${
                        isActive(id) ? 'bg-teal-50 text-teal-900 font-semibold' : 'hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      {PUBLIC_PAGE_LABEL[id]}
                    </a>
                  ))}
                  </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {page !== 'home' && (
          <nav aria-label="Sayfa yolu" className="bg-white border-b border-slate-200">
            <ol className="max-w-[1200px] mx-auto px-4 md:px-6 py-2.5 flex flex-wrap items-center gap-1 text-xs text-slate-500">
              <li>
                <a {...linkProps('home')} className="font-medium text-slate-600 hover:text-teal-800">
                  Ana Sayfa
                </a>
              </li>
              {PUBLIC_PAGE_SECTION[page] && (
                <li className="inline-flex items-center gap-1">
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden />
                  <span>{PUBLIC_PAGE_SECTION[page]}</span>
                </li>
              )}
              <li className="inline-flex items-center gap-1 min-w-0">
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden />
                <span aria-current="page" className="font-semibold text-teal-800 truncate">
                  {PUBLIC_PAGE_LABEL[page]}
                </span>
              </li>
            </ol>
          </nav>
        )}

        {page === 'hizli-liste' && quickListSlot}

        {/* HOME LANDING PAGE */}
        {page === 'home' && (
          <div>
            {/* One-sentence intro strip, then the two lanes side by side */}
            <section className="bg-gradient-to-b from-teal-50/80 to-white border-b border-slate-200">
              <div className="bg-teal-800 text-white">
                <p className="max-w-[1200px] mx-auto px-4 md:px-6 py-2.5 text-center text-sm font-medium" style={{ textWrap: 'balance' }}>
                  Vardiya ve nöbet listesini hesapsız tek tıkla oluşturun ya da ekip kurup aynı kurallarla her dönem yeni liste çıkarın.
                </p>
              </div>
              <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-6 sm:py-8">
                <div className="grid gap-4 md:grid-cols-2" data-testid="home-lanes">
                  <div className="bg-white border-2 border-teal-600 rounded-2xl p-5 sm:p-6 flex flex-col">
                    <div className="flex items-center gap-2 text-teal-800">
                      <Zap className="w-5 h-5" />
                      <h2 className="text-lg font-bold">Hızlı Liste Oluştur</h2>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      Hesap ve ekip gerekmez. Kişileri, dönemi, vardiya saatlerini ve kişi sayılarını yazın; boş çizelgede izin ve
                      raporları işaretleyin, adil listeyi tek tıkla doldurun.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600" aria-label="Çıktı biçimleri">
                      <span className="font-medium text-slate-700">Çıktı:</span>
                      {['Kopyala', 'Yazdır', 'PDF', 'CSV'].map((f) => (
                        <span key={f} className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200">
                          {f}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto pt-4 flex flex-wrap items-center gap-2">
                      <a
                        {...linkProps('hizli-liste')}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 px-4 py-2 rounded-lg"
                      >
                        Hemen başla <ArrowRight className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={startSample}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 px-4 py-2 rounded-lg"
                      >
                        <Wand2 className="w-4 h-4" /> Örnek Veri ile Doldur
                      </button>
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col">
                    <div className="flex items-center gap-2 text-slate-900">
                      <Users className="w-5 h-5 text-teal-700" />
                      <h2 className="text-lg font-bold">Ekip Alanı</h2>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      Ekip kodunuzla girin; kurallarınız saklansın, her dönem aynı düzenle yeni liste çıkarın.
                    </p>
                    <ul className="mt-3 space-y-1 text-xs text-slate-600">
                      <li className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-teal-700" /> Ekip kodu ile ortak çalışma alanı</li>
                      <li className="flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-teal-700" /> Fotoğraflı ekip mesajlaşması</li>
                      <li className="flex items-center gap-1.5"><ClipboardList className="w-3.5 h-3.5 text-teal-700" /> Yöneticiye özel çetele ve dengeleme</li>
                    </ul>
                    <div className="mt-auto pt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openAuth('login')}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 px-4 py-2 rounded-lg"
                      >
                        Ekip Alanına Gir <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openAuth('register')}
                        className="text-sm font-medium text-slate-700 hover:text-teal-800 underline underline-offset-4"
                      >
                        Yeni ekip kur
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Hero Section — Balanced 2-Column Split */}
            <section className="bg-white border-b border-slate-200">
              <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 sm:py-12 md:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-center space-y-5 sm:space-y-6">
                    <div className="text-xs font-medium text-teal-800">
                      Tamamen ücretsiz · Vardiyalı çalışılan tüm işyerleri için
                    </div>

                    <h1
                      className="font-bold tracking-tight text-slate-900 leading-[1.12]"
                      style={{
                        fontSize: 'clamp(1.85rem, 3.8vw, 3.35rem)',
                        textWrap: 'balance',
                      }}
                    >
                      Aylık vardiya ve nöbet çizelgesini adil, hızlı ve ücretsiz planlayın.
                    </h1>

                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-[54ch]">
                      Sağlık kuruluşlarından emniyet ve itfaiyeye, fabrikalardan enerji santrallerine, çağrı merkezlerinden havacılık ve konaklama işletmelerine kadar vardiya sistemiyle çalışan tüm ekipler için geliştirilmiş ücretsiz web ve mobil planlayıcıdır.
                    </p>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 pt-1">
                      <button
                        type="button"
                        onClick={() => openAuth('register')}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Ücretsiz Hesap Oluştur
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openAuth('login')}
                        className="w-full sm:w-auto text-center sm:text-left py-2 sm:py-0 text-sm font-medium text-slate-700 hover:text-teal-800 underline underline-offset-4 decoration-slate-300 hover:decoration-teal-700 transition-colors whitespace-nowrap"
                      >
                        Mevcut hesabımla giriş yap
                      </button>
                    </div>
                    <div className="pt-0.5">
                      <PWAInstallButton variant="outline" label="Uygulamayı Telefona İndir" />
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="h-full min-h-[210px] sm:min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <SafeEditorialImage
                        src={HERO_IMAGE}
                        alt="Aydınlık bir ofiste aylık vardiya çizelgesini planlayan ekip yöneticileri"
                        fallbackLabel="Otomatik Vardiya — Aylık Vardiya ve Nöbet Planlama"
                        className="w-full h-full object-cover aspect-[16/10] lg:aspect-auto"
                      />
                    </div>
                  </div>
                </div>

                {/* Quiet 4-column summary strip below hero */}
                <div className="mt-8 sm:mt-10 pt-6 sm:pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5 sm:gap-6">
                  <div>
                    <div className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                      0 TL
                    </div>
                    <div className="text-xs font-medium text-slate-600 mt-1">
                      Tamamen ücretsiz kullanım · Abonelik veya kart gerekmez
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                      50+
                    </div>
                    <div className="text-xs font-medium text-slate-600 mt-1">
                      Vardiyalı meslek grubu ve özel iş kolu desteği
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                      1–6
                    </div>
                    <div className="text-xs font-medium text-slate-600 mt-1">
                      Gündüz, gece, aracı ve özel tanımlı vardiya seçeneği
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold tracking-tight text-slate-900">
                      Esnek
                    </div>
                    <div className="text-xs font-medium text-slate-600 mt-1">
                      Kuruma göre uyarlanabilir denge ve dinlenme kuralları
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Clickable Topic Introductions (Bento Editorial Grid) */}
            <section className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 sm:py-14 md:py-16 space-y-6 sm:space-y-8">
              <div className="max-w-2xl space-y-2">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                  Vardiya planlamasını kolaylaştıran başlıklar
                </h2>
                <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                  Aşağıdaki her başlık ayrı bir bilgi sayfası açar. Sistemin saat hesabını, sektör desteğini, ekip talep yönetimini ve dinlenme kurallarını detaylı inceleyebilirsiniz.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                {TOPIC_ARTICLES.map((article, idx) => {
                  const isWide = idx === 0 || idx === 2;
                  return (
                    <button
                      key={article.id}
                      type="button"
                      onClick={() => go(article.id)}
                      className={`group text-left bg-white border border-slate-200 hover:border-teal-400 rounded-xl overflow-hidden transition-colors flex flex-col ${
                        isWide ? 'md:col-span-2' : 'md:col-span-1'
                      }`}
                    >
                      {article.featuredImage && (
                        <div className="h-44 sm:h-52 w-full overflow-hidden border-b border-slate-200 bg-slate-100">
                          <SafeEditorialImage
                            src={article.featuredImage}
                            alt={article.featuredImageAlt || article.title}
                            fallbackLabel={article.title}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          />
                        </div>
                      )}
                      <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="text-xs text-slate-500">
                            <span>{article.kicker}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{article.readTime}</span>
                          </div>
                          <h3 className="text-lg font-semibold text-slate-900 group-hover:text-teal-800 transition-colors leading-snug">
                            {article.title}
                          </h3>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {article.shortDesc}
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 pt-1">
                          <span>Sayfayı incele</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* How It Works — 3 Numbered Editorial Steps */}
            <section className="bg-white border-y border-slate-200">
              <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 sm:py-14 md:py-16 space-y-6 sm:space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="max-w-xl space-y-2">
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                      Nasıl çalışır?
                    </h2>
                    <p className="text-sm md:text-base text-slate-600">
                      Kurulum ve günlük kullanım karmaşık tablo bilgisi gerektirmez; üç adımda aylık listeniz hazırdır.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => go('rehber')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 hover:text-teal-950"
                  >
                    Detaylı kullanım rehberi
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 pt-2 border-t border-slate-200">
                  <div className="pt-4 sm:pt-6 space-y-2">
                    <div className="text-xs font-mono font-semibold text-teal-800">01</div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Ekibinizi kurun ve oturum kodunu paylaşın
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Yönetici hesabı açarken vardiya sayısını, saat aralıklarını, hafta içi ve bayram kadrosunu belirleyin. Size özel 6 haneli kodu çalışanlarınıza ileterek ekibinizi aynı ağda toplayın.
                    </p>
                  </div>
                  <div className="pt-4 sm:pt-6 space-y-2 border-t border-slate-100 md:border-t-0">
                    <div className="text-xs font-mono font-semibold text-teal-800">02</div>
                    <h3 className="text-base font-semibold text-slate-900">
                      İzin taleplerini toplayın ve otomatik dağıtın
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Çalışanlar takvimden yıllık izin, boşluk, nöbet veya gündüz çalışma talebi gönderir. Yıllık izin ve boşluklar ekip içinde görünür. Onayladığınız talepler otomatik olarak çizelgeye işlenir.
                    </p>
                  </div>
                  <div className="pt-4 sm:pt-6 space-y-2 border-t border-slate-100 md:border-t-0">
                    <div className="text-xs font-mono font-semibold text-slate-900">03</div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Düzenleyin, yazdırın ve ekiple paylaşın
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Yeni çizelge önce taslak olarak size görünür. Beğenmediğiniz hücreleri elle değiştirip yeniden dağıtabilirsiniz. Hazır olduğunda Çalışanlarla Paylaş tuşuyla ekibe açıp PDF veya CSV indirebilirsiniz.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Visible FAQ Section for Users & Search Crawlers */}
            <section className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 sm:py-14 md:py-16 space-y-6 sm:space-y-8">
              <div className="max-w-2xl space-y-2">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                  Sıkça sorulan sorular
                </h2>
                <p className="text-sm md:text-base text-slate-600">
                  Ücretsiz kullanım, sektör uyumluluğu, saat hesaplaması ve gizlilik hakkında merak edilenler.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                {FAQ_ITEMS.map((item) => (
                  <div key={item.q} className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-8">
                    <h3 className="md:col-span-5 text-sm md:text-base font-semibold text-slate-900 leading-snug">
                      {item.q}
                    </h3>
                    <p className="md:col-span-7 text-sm text-slate-600 leading-relaxed">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Calm Bottom Conversion Block */}
            <section className="max-w-[1200px] mx-auto px-4 md:px-6 pb-12 sm:pb-16">
              <div className="bg-teal-900 text-white rounded-xl p-6 sm:p-8 md:p-12 flex flex-col md:flex-row md:items-center md:justify-between gap-5 sm:gap-6">
                <div className="max-w-xl space-y-2">
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight">
                    Bir sonraki ayın çizelgesini dakikalar içinde hazırlayın.
                  </h2>
                  <p className="text-sm md:text-base text-teal-100 leading-relaxed">
                    Otomatik Vardiya tamamen ücretsizdir. Yönetici olarak ekibinizi kurabilir veya yöneticinizin oturum koduyla çalışan olarak katılabilirsiniz.
                  </p>
                </div>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => openAuth('register')}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-teal-950 bg-white hover:bg-teal-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Ücretsiz Başla
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* DEDICATED TOPIC ARTICLE PAGES */}
        {activeArticle && (
          <article className="max-w-[900px] mx-auto px-4 sm:px-6 py-7 sm:py-10 md:py-14 space-y-6 sm:space-y-8">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>{activeArticle.kicker}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.readTime}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">Güncelleme: {activeArticle.updatedAt}</span>
            </div>

            <header className="space-y-3 sm:space-y-4">
              <h1
                className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                {activeArticle.title}
              </h1>
              <p className="text-sm sm:text-base md:text-lg text-slate-600 leading-relaxed">
                {activeArticle.intro}
              </p>
            </header>

            {activeArticle.featuredImage && (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <SafeEditorialImage
                  src={activeArticle.featuredImage}
                  alt={activeArticle.featuredImageAlt || activeArticle.title}
                  fallbackLabel={activeArticle.title}
                  className="w-full max-h-[420px] object-cover"
                />
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 md:p-10 space-y-6 sm:space-y-8">
              {activeArticle.sections.map((sec) => (
                <section key={sec.heading} className="space-y-2.5 sm:space-y-3">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">{sec.heading}</h2>
                  {sec.paragraphs.map((p, i) => (
                    <p key={i} className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                      {p}
                    </p>
                  ))}
                </section>
              ))}

              {/* Extra structured profession list on sectors page */}
              {activeArticle.id === 'topic-sektorler' && (
                <section className="pt-6 border-t border-slate-200 space-y-5 sm:space-y-6">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    Desteklenen başlıca meslek ve birim grupları
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                    {SECTOR_GROUPS.map((grp) => (
                      <div key={grp.category} className="space-y-1.5 sm:space-y-2">
                        <h3 className="text-sm font-semibold text-teal-900">
                          {grp.category}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {grp.professions.join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500">
                    Listede yer almayan tüm vardiyalı iş kolları için yönetici kurulum ekranında “Diğer” seçeneğiyle kendi meslek veya birim adınızı serbestçe tanımlayabilirsiniz.
                  </p>
                </section>
              )}

              <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-sm text-slate-600">
                  Bu özelliği hemen kendi ekibinizde ücretsiz deneyebilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  Ücretsiz Hesap Oluştur
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Related topics */}
            <div className="space-y-3 pt-2">
              <h2 className="text-sm font-semibold text-slate-900">Diğer tanıtım başlıkları</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {TOPIC_ARTICLES.filter((t) => t.id !== activeArticle.id)
                  .slice(0, 4)
                  .map((rel) => (
                    <a
                      key={rel.id}
                      {...linkProps(rel.id)}
                      className="block text-left p-4 bg-white border border-slate-200 hover:border-teal-400 rounded-lg transition-colors"
                    >
                      <div className="text-[11px] text-slate-500">{rel.kicker}</div>
                      <div className="text-sm font-semibold text-slate-900 mt-1">{rel.title}</div>
                    </a>
                  ))}
              </div>
            </div>

            <AdSlot slotName="article-bottom" />
          </article>
        )}

        {/* GUIDE PAGE */}
        {page === 'rehber' && (
          <article className="max-w-[900px] mx-auto px-4 sm:px-6 py-7 sm:py-10 md:py-14 space-y-6 sm:space-y-8">

            <header className="space-y-3">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                Otomatik Vardiya Rehberi
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Hızlı liste ve ekip alanı için adım adım anlatım: dönem seçimi, kişi sayıları, ara vardiya, sonraki gün kuralı, boş çizelge ve elle düzenleme.
              </p>
            </header>

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 md:p-10 space-y-6 sm:space-y-8">
              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">1. Hızlı liste: hesapsız ve ekipsiz</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Ana sayfadaki “Hızlı Liste Oluştur” kartından başlayın. Kişileri virgülle ya da alt alta yazın, ardından “Vardiya programınız kaç günlük olacak?” sorusuna 1 Hafta, 2 Hafta, 1 Ay veya 3 Ay yanıtını verin. Haftalık listeler her zaman Pazartesi başlar, Pazar biter; aylık listeler ayın 1’inden son gününe kadar yazılır.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Denemek isterseniz “Örnek Veri ile Doldur” düğmesi on kişilik bir ekip, örnek vardiyalar ve birkaç izin ile rapor gününü tek tıkla doldurup listeyi oluşturur.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">2. Vardiyalar, kişi sayıları ve ara vardiya</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Gündüz ve Gece vardiyaları için başlangıç ve bitiş saatini, ayrıca o vardiyada her gün kaç kişinin çalışacağını yazın. Ek bir vardiya gerekiyorsa “+ Ara Vardiya Ekle” düğmesine basın; eklenen her ara vardiya için saat aralığı ve kişi sayısı sorulur. Gerekmeyen ara vardiyayı çöp kutusu simgesiyle kaldırabilirsiniz. Cumartesi, Pazar ve resmî tatillerde farklı sayıda kişi çalışacaksa “Hafta sonu kişi” alanını doldurun; boş bırakırsanız hafta içi sayısı kullanılır.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Formun üstünde toplam günlük ihtiyaç görünür. Bu sayı kişi sayısından fazlaysa uyarı verilir; günlük ihtiyaç karşılanamayan günler liste oluşturulduktan sonra ayrıca belirtilir.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">3. Sonraki gün kuralı</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Her vardiyanın altında “Sonraki gün için özel durum var mı?” sorusu bulunur. “Yok / Otomatik” seçilirse ertesi gün serbestçe dağıtılır. “Boş Gün” seçilirse o vardiyayı çalışan kişi ertesi gün boş kalır; gece nöbetinden sonra dinlenme günü böyle tanımlanır.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Listede tanımlı başka bir vardiyayı da seçebilirsiniz. Örneğin 16:00–00:00 (16-24) ara vardiyasından sonra ertesi gün 00:00–08:00 (24-08) vardiyası gelsin istiyorsanız ilk vardiyanın kuralına ikinci vardiyayı seçin; ikinci vardiyanın kuralını da “Boş Gün” yaparak zinciri tamamlayın. Kuralla yazılan hücreler çizelgede eğik yazıyla gösterilir.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  “En fazla kaç gün arka arkaya günaşırı nöbet tutulacak?” kutusuna bir sayı yazarsanız bir kişiye bu sayıdan uzun nöbet, boş, nöbet zinciri yazılmaz; boş bırakmak ya da 0 yazmak sınırsız demektir. Elle girdiğiniz izin ve rapor günleri her zaman korunur. Kural, elle girilmiş bir hücreyle çakışırsa liste yine oluşturulur ve çakışma uyarı olarak gösterilir.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">4. Boş çizelge ve elle düzenleme</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  “Boş Çizelgeyi Göster” ile önce boş tabloyu açın. Bir hücreye dokunduğunuzda İzin, Rapor, Boş, Not ya da tanımlı vardiyalardan birini seçebilirsiniz. Elle girilen hücreler küçük bir noktayla işaretlenir ve “Çizelgeyi Oluştur” ya da “Yeniden oluştur” dediğinizde değişmez.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  İzin, rapor ve not günleri kişinin zorunlu saatinden düşülür. Hafta sonu nöbetleri müsait günlere göre en fazla bir gün farkla dağıtılır; fazla çalışma sütunu her kişinin çalıştığı saatle zorunlu saati arasındaki farkı gösterir.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Çizelgenin üstündeki damga çubuğundan İzin, Rapor, Boş ya da bir vardiya seçtiğinizde hücrelere tek dokunuşla uygulanır. Bilgisayarda fareyle sürükleyerek ya da Shift+Tık ile bir aralık seçip damgaya basabilirsiniz; telefonda “Çoklu Seç” düğmesini açıp hücrelere dokunarak seçim yapın. “Satırı Kopyala” ve “Satıra Yapıştır” bir kişinin satırını diğerine aktarır, “Geri Al” (Ctrl+Z) son işlemi geri döndürür. Her vardiyanın, nöbet izninin ve boş günün “Kısa Ad / Etiket” alanını değiştirebilir ya da boş bırakabilirsiniz; “Saat Kodu (8/16/24/Boş)” şablonu vardiyaları saatleriyle gösterir. Kısa adlar yalnızca görünümü ve çıktıları değiştirir, kurallar ve hesaplar aynı kalır. Dağıtım; nöbet, mesai ve günaşırı nöbet sayılarını kişiler arasında en fazla 1 farkla tutmaya, günaşırı nöbetleri dönem içinde birbirinden uzak günlere yaymaya ve “En fazla kaç gün boş kalınabilir?” sınırına uymaya çalışır; tutturulamazsa liste yine oluşur ve kişi bazında uyarı gösterilir. Ekip çizelgesi de aynı motorla üretilir: Yönetici kurulumundaki vardiya kartlarında sonraki gün kuralı ve kısa ad, çizelgede damga, çoklu seçim ve Geri Al aynı şekilde çalışır.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">5. Dönem geçişi</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Liste oluşturulduktan sonra “Sonraki dönemi hazırla” bağlantısı bir sonraki haftayı ya da ayı açar. Önceki dönemin son günü kuralı olan bir vardiyada çalışan kişiler otomatik seçilir; böylece pazar gecesi nöbet tutan kişi pazartesi, ayın son günü nöbet tutan kişi de ayın 1’inde boş kalır. Bu seçimleri isim düğmeleriyle değiştirebilirsiniz.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Hazır listeyi Kopyala ile Excel’e ya da mesaja yapıştırabilir, Yazdır / PDF ile A4 yatay çıktı alabilir, Tabloyu İndir ile CSV dosyası indirebilirsiniz.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">6. Ekip alanı: yönetici hesabı ve kurulum</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Menüden “Ücretsiz Kaydol” seçeneğiyle Yönetici rolünü seçin, birim adınızı ve mesleğinizi yazın. İkinci adımda dönem uzunluğunu, vardiya sayısını, her vardiyanın saatini ve hafta içi ile özel gün kişi sayılarını girersiniz. Dinlenme düzeni, art arda nöbet sınırı ve en yüksek saat farkı da bu adımda belirlenir; hepsi daha sonra Profil ve Ayarlar ekranından değiştirilebilir.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Ekibiniz oluşturulduğunda size altı haneli bir oturum kodu verilir. Çalışanlar kayıt olurken Çalışan seçeneğini işaretleyip bu kodu girerek ekibe katılır.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">7. Talepler, otomatik dağıtım ve paylaşım</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Çalışanlar “Takvimden Talep Oluştur” ile birden fazla gün seçip Nöbet, Boşluk, Yıllık İzin veya Gündüz Çalışma talebi gönderir. Onaylanan talepler çizelgeye kilitli olarak işlenir ve dağıtımda korunur.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Otomatik Dağıt düğmesi seçili dönemi kurallara göre doldurur. Günlere tıklayarak güne özel kişi sayısı ya da idari izin tanımlayabilir, bitince “Çalışanlarla Paylaş” ile listeyi ekibe yayınlayabilirsiniz. Ekip Mesajları sekmesinden fotoğraflı mesaj gönderebilir, Çetele ekranında yükü takip edebilirsiniz.
                </p>
              </section>
            </div>

            <AdSlot slotName="guide-bottom" />
          </article>
        )}

        {/* ABOUT PAGE */}
        {page === 'hakkimizda' && (
          <article className="max-w-[900px] mx-auto px-4 sm:px-6 py-7 sm:py-10 md:py-14 space-y-6 sm:space-y-8">

            <header className="space-y-3">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                Hakkımızda
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Otomatik Vardiya, vardiyalı çalışan tüm ekiplerin aylık çizelgelerini adil, şeffaf ve tamamen ücretsiz biçimde hazırlayabilmesi için geliştirildi.
              </p>
            </header>

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 md:p-10 space-y-6">
              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">Neden Otomatik Vardiya?</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Hastaneler, polis merkezleri, itfaiye istasyonları, fabrikalar, çağrı merkezleri, enerji tesisleri ve ulaşım işletmelerinde aylık vardiya listesi hazırlamak çoğu zaman saatlerce süren tablo düzenlemeleri ve tekrar eden izin hesaplamaları anlamına gelir. Bir çalışanın diğerinden fazla hafta sonu nöbeti alması ya da çalışma saatlerinin dengesiz dağılması ekip içi motivasyonu doğrudan etkiler.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Amacımız, karmaşık ve ücretli kurumsal yazılımlara ihtiyaç bırakmadan hem küçük hem de orta ölçekli tüm vardiyalı işyerlerinin birkaç dakika içinde adil, okunaklı ve yazdırılabilir çizelge oluşturabilmesini sağlamaktır.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">Temel İlkelerimiz</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Tamamen Ücretsiz Erişim</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Temel vardiya dağıtımı, izin yönetimi, yazdırma ve Excel (CSV) çıktısı her işyeri için ücretsiz olarak sunulur.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Sektör Bağımsızlık</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Sadece sağlık alanına değil, 50’den fazla vardiya esaslı meslek grubuna ve özel birimlere uyarlanır.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Adil ve Kurallı Dağıtım</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Kurumunuzun belirlediği vardiya düzeni, saat farkı sınırı ve dinlenme tercihlerini otomatik gözetir.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Bilgisayarda ve Telefonda Sade Deneyim</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Yöneticiler bilgisayarda geniş tablo görünümüyle çalışır; çalışanlar telefonda dokunmatik takvim üzerinden kolayca talep gönderir.
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </article>
        )}

        {/* CONTACT PAGE */}
        {page === 'iletisim' && (
          <article className="max-w-[900px] mx-auto px-4 sm:px-6 py-7 sm:py-10 md:py-14 space-y-6 sm:space-y-8">

            <header className="space-y-3">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                İletişim
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Önerileriniz, sektörünüze özel vardiya talepleriniz, hata bildirimleriniz veya iş birliği sorularınız için bize ulaşabilirsiniz.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 items-start">
              <div className="md:col-span-5 space-y-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">İletişim Kanalları</h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Geri bildirimlerinizi doğrudan yandaki formdan iletebilirsiniz.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 space-y-3 text-sm">
                  <div>
                    <div className="text-xs text-slate-500">E-posta</div>
                    <div className="font-medium text-slate-900">iletisim@otomatikvardiya.com</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Konu Başlıkları</div>
                    <div className="text-slate-600">
                      Genel soru, özellik önerisi, kurum/ekip kurulumu desteği, reklam ve gizlilik bildirimleri.
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Desteklenen Çalışma Modelleri</div>
                    <div className="text-slate-600">
                      Web (masaüstü) ve mobil tarayıcı erişimi.
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                {contactSubmitted ? (
                  <div className="py-8 text-center space-y-3">
                    <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
                    <h2 className="text-lg font-semibold text-slate-900">
                      Mesajınız alındı
                    </h2>
                    <p className="text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
                      Teşekkür ederiz, <strong>{contactName}</strong>. Geri bildiriminiz bu oturumda kaydedildi. E-posta üzerinden de bize ulaşabilirsiniz.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setContactSubmitted(false);
                        setContactName('');
                        setContactEmail('');
                        setContactMessage('');
                      }}
                      className="mt-2 px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg"
                    >
                      Yeni mesaj yaz
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-700">Ad Soyad</span>
                      <input
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Adınız ve soyadınız"
                        className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-slate-700">E-posta Adresi</span>
                      <input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="ornek@eposta.com"
                        className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-slate-700">Konu</span>
                      <select
                        value={contactTopic}
                        onChange={(e) => setContactTopic(e.target.value)}
                        className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                      >
                        <option>Genel Soru</option>
                        <option>Özellik / Vardiya Önerisi</option>
                        <option>Teknik Destek / Hata Bildirimi</option>
                        <option>Reklam ve İş Birliği</option>
                        <option>Gizlilik ve Veri Talebi</option>
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-slate-700">Mesajınız</span>
                      <textarea
                        rows={4}
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Lütfen sorunuzu veya önerinizi kısaca yazın..."
                        className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600 resize-y"
                      />
                    </label>

                    {contactError && (
                      <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                        {contactError}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
                    >
                      Mesajı Gönder
                    </button>
                  </form>
                )}
              </div>
            </div>
          </article>
        )}

        {/* PRIVACY POLICY PAGE */}
        {page === 'gizlilik' && (
          <article className="max-w-[900px] mx-auto px-4 sm:px-6 py-7 sm:py-10 md:py-14 space-y-6 sm:space-y-8">

            <header className="space-y-3">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                Gizlilik Politikası
              </h1>
              <p className="text-xs text-slate-500">
                Son güncelleme: Aralık 2026
              </p>
            </header>

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 md:p-10 space-y-6 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">1. Genel Bilgilendirme</h2>
                <p>
                  Otomatik Vardiya olarak ziyaretçilerimizin ve kullanıcılarımızın gizliliğine saygı duyuyoruz. Bu Gizlilik Politikası, web sitemizi ziyaret ettiğinizde ve ücretsiz vardiya planlama aracımızı kullandığınızda verilerin nasıl işlendiğini ve çerez kullanımına ilişkin ilkelerimizi açıklar.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">2. Uygulama Verilerinin Saklanması</h2>
                <p>
                  Oluşturduğunuz kullanıcı hesapları, ekip oturum kodları, vardiya kuralları, çalışan isim listeleri, izin talepleri, aylık çizelgeler ve ekip içi mesajlar, farklı cihazlardan erişilebilmesi için bulut veritabanı hizmeti Supabase üzerinde saklanır. Şifreler açık metin olarak tutulmaz; yalnızca tek yönlü özetleri kaydedilir. Tarayıcınızda yalnızca oturumunuzu hatırlamak için hesap kimliğiniz saklanır.
                </p>
                <p>
                  Ekip verilerini, ilgili ekibin yöneticisi ve oturum koduyla katılıp onaylanan çalışanlar görür. Yöneticinin belirlediği ekip mesleği yalnızca yönetici profil ayarlarında görünür. Çıkış yaptığınızda tarayıcınızdaki oturum bilgisi silinir.
                </p>
                <p>
                  Hesabınızın veya ekibinizin sunucudaki kayıtlarının silinmesini istiyorsanız İletişim sayfasından bize yazabilirsiniz.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">3. Çerezler ve Üçüncü Taraf Reklam Hizmetleri</h2>
                <p>
                  Sitemizi ücretsiz tutabilmek amacıyla Google AdSense gibi üçüncü taraf reklam sağlayıcılarıyla çalışabiliriz. Bu hizmetler, sitemize veya diğer web sitelerine yaptığınız önceki ziyaretlere dayalı reklamlar sunmak için çerezler (cookie) ve benzeri teknolojiler kullanabilir.
                </p>
                <p>
                  Ziyaretçiler kişiselleştirilmiş reklam tercihlerini Google’ın Reklam Ayarları sayfasından yönetebilir veya tarayıcı ayarları üzerinden çerezleri devre dışı bırakabilir.
                </p>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Sitemizi ilk ziyaretinizde bir çerez tercihi penceresi gösterilir. “Yalnızca Gerekli” seçerseniz reklam ve ölçüm çerezleri kullanılmaz; reklam gösterilirse kişiselleştirilmemiş olur. Tercihinizi alt bilgideki “Çerez Tercihleri” bağlantısından istediğiniz zaman değiştirebilirsiniz. Reklamlar yalnızca yazı ve rehber bölümlerinin altında gösterilir; çizelge, hücre ve düğmelerin içinde ya da yanında reklam yer almaz.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">4. Güvenlik ve Şifre Kullanımı</h2>
                <p>
                  Hesap şifreleri en az 8 karakter uzunluğunda olmalıdır ve başka hizmetlerde kullandığınız şifrelerden farklı olmalıdır. Mevcut sürümde gerçek kişisel kimlik numarası, hasta verisi veya hassas kurumsal gizli bilgilerin uygulamaya ya da ekip mesajlarına girilmemesi önerilir.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">5. Çocukların Gizliliği</h2>
                <p>
                  Otomatik Vardiya, yetişkin çalışanlar ve ekip yöneticilerine yönelik bir iş planlama aracıdır ve 18 yaş altı bireylerden bilerek kişisel veri toplamaz.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">6. Politika Değişiklikleri ve İletişim</h2>
                <p>
                  Bu Gizlilik Politikası zaman zaman güncellenebilir. Güncel sürüm her zaman bu sayfada yayımlanır. Gizlilik ile ilgili sorularınız için İletişim sayfamızdan bize ulaşabilirsiniz.
                </p>
              </section>
            </div>
          </article>
        )}

        {/* TERMS OF USE PAGE */}
        {page === 'kullanim' && (
          <article className="max-w-[900px] mx-auto px-4 sm:px-6 py-7 sm:py-10 md:py-14 space-y-6 sm:space-y-8">

            <header className="space-y-3">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                Kullanım Koşulları
              </h1>
              <p className="text-xs text-slate-500">
                Son güncelleme: Aralık 2026
              </p>
            </header>

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 md:p-10 space-y-6 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">1. Hizmetin Kapsamı</h2>
                <p>
                  Otomatik Vardiya, vardiyalı çalışan işyerleri ve ekipler için geliştirilmiş ücretsiz bir aylık çizelge ve izin talep planlama aracıdır. Hizmet &ldquo;olduğu gibi&rdquo; sunulur ve düzenli olarak geliştirilir.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">2. Yasal Mevzuata Uygunluk ve Kullanıcı Sorumluluğu</h2>
                <p>
                  Otomatik dağıtım algoritması, yöneticinin girdiği vardiya süreleri, kişi sayıları, dinlenme ve izin kurallarını temel alarak taslak çizelge oluşturur. Üretilen her çizelgenin yürürlükteki iş kanunlarına, kurum içi yönergelere, toplu sözleşmelere ve resmi tatil kurallarına uygunluğunun son kontrolü ekip yöneticisine aittir.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">3. Fikri Mülkiyet ve Kabul Edilebilir Kullanım</h2>
                <p>
                  Sitenin arayüzü, özgün rehber metinleri ve hesaplama araçları Otomatik Vardiya’ya aittir. Kullanıcılar hizmeti yalnızca yasal ve kurumsal planlama amaçlarıyla kullanmayı kabul eder.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">4. Sorumluluk Sınırı</h2>
                <p>
                  Veriler bulut veritabanında saklansa da hizmet kesintisi, bağlantı sorunu veya teknik arızalar nedeniyle oluşabilecek veri kayıplarından Otomatik Vardiya sorumlu tutulamaz. Önemli çizelgelerin düzenli olarak CSV veya yazdırılabilir HTML/PDF olarak yedeklenmesi önerilir.
                </p>
              </section>
            </div>
          </article>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1">
            <a {...linkProps('home')} className="text-base font-bold tracking-tight text-slate-900">
              Otomatik <span className="text-teal-700">Vardiya</span>
            </a>
            <p className="text-xs text-slate-500">
              Vardiyalı çalışılan tüm işyerleri için ücretsiz aylık nöbet ve vardiya planlayıcı.
            </p>
          </div>

          <nav aria-label="Alt menü" className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-2 text-xs text-slate-600">
            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Araçlar</div>
              {(['hizli-liste', 'rehber'] as PublicPageId[]).map((id) => (
                <a key={id} {...linkProps(id)} className={`block hover:text-slate-900 ${isActive(id) ? 'text-teal-800 font-semibold' : ''}`}>
                  {PUBLIC_PAGE_LABEL[id]}
                </a>
              ))}
            </div>
            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Kurumsal</div>
              {(['topic-sektorler', 'hakkimizda', 'iletisim'] as PublicPageId[]).map((id) => (
                <a key={id} {...linkProps(id)} className={`block hover:text-slate-900 ${isActive(id) ? 'text-teal-800 font-semibold' : ''}`}>
                  {PUBLIC_PAGE_LABEL[id]}
                </a>
              ))}
            </div>
            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Yasal</div>
              {(['gizlilik', 'kullanim'] as PublicPageId[]).map((id) => (
                <a key={id} {...linkProps(id)} className={`block hover:text-slate-900 ${isActive(id) ? 'text-teal-800 font-semibold' : ''}`}>
                  {PUBLIC_PAGE_LABEL[id]}
                </a>
              ))}
              <button type="button" onClick={openConsentSettings} className="block text-left hover:text-slate-900">
                Çerez Tercihleri
              </button>
            </div>
          </nav>
        </div>
        <div className="border-t border-slate-100">
          <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-4 text-xs text-slate-500">
            © 2026 Otomatik Vardiya · Tüm hakları saklıdır.
          </div>
        </div>
      </footer>
      <ConsentBanner onOpenPrivacy={() => go('gizlilik')} />
    </div>
  );
};
