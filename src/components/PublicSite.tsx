import React, { useState } from 'react';
import {
  ChevronRight,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Dices,
  Users,
} from 'lucide-react';
import {
  BLOG_POSTS,
  FAQ_ITEMS,
  HERO_IMAGE,
  PUBLIC_PAGE_LABEL,
  PUBLIC_PAGE_PARENT,
  PUBLIC_PAGE_PATHS,
  PUBLIC_PAGE_SECTION,
  PublicPageId,
  SECTOR_GROUPS,
  SITE_ARTICLES,
  TOPIC_ARTICLES,
  TopicArticle,
} from '../data/publicContent';

/** True for a URL that points at the site's own home (so it routes in-app). */
function isHomeUrl(url: string): boolean {
  const bare = url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
  return bare === 'otomatikvardiya.com' || url === '/' || url === '';
}

/**
 * Renders the lightweight inline markers used in editorial/blog copy: **bold** → <strong>,
 * *italic* → <em>, `brand` → a quietly emphasised span, and [text](url) → a link (routed
 * in-app when it points at the site's home, otherwise a safe new-tab external link).
 * Topic articles carry no markers, so this is a no-op for them. `onHome` navigates home.
 */
function renderInline(text: string, onHome?: () => void): React.ReactNode {
  const parts = text.split(/(\*\*\[[^\]]+\]\([^)]+\)\*\*|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    const boldLink = /^\*\*\[([^\]]+)\]\(([^)]+)\)\*\*$/.exec(part);
    if (boldLink) {
      return (
        <strong key={i} className="font-semibold">
          {renderMdLink(boldLink[1], boldLink[2], i, onHome)}
        </strong>
      );
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) return renderMdLink(link[1], link[2], i, onHome);
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return <strong key={i} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    if (/^\*[^*\n]+\*$/.test(part)) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    if (/^`[^`]+`$/.test(part)) {
      return <span key={i} className="font-medium text-slate-900">{part.slice(1, -1)}</span>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderMdLink(label: string, url: string, key: number, onHome?: () => void): React.ReactNode {
  const cls = 'text-teal-800 font-medium underline underline-offset-2 hover:text-teal-950';
  if (isHomeUrl(url)) {
    return (
      <a
        key={key}
        href="/"
        className={cls}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          onHome?.();
        }}
      >
        {label}
      </a>
    );
  }
  return (
    <a key={key} href={url} target="_blank" rel="noopener noreferrer" className={cls}>
      {label}
    </a>
  );
}
import { PWAInstallButton } from './PWAInstallButton';
import { AdSlot } from './AdSlot';
import { ConsentBanner, openConsentSettings } from './ConsentBanner';

interface PublicSiteProps {
  page: PublicPageId;
  onNavigate: (page: PublicPageId) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  /** Opens the /kura draw-wheel page. */
  onOpenKura: () => void;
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
  /** Hero image is above the fold → load eagerly; editorial thumbnails stay lazy. */
  priority?: boolean;
  width?: number;
  height?: number;
}> = ({ src, alt, className = '', fallbackLabel, priority = false, width, height }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return <FallbackMedia label={fallbackLabel} className={className} />;
  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      // @ts-expect-error fetchpriority is a valid HTML attribute not yet in React's types
      fetchpriority={priority ? 'high' : undefined}
      decoding="async"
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
  onOpenKura,
  quickListSlot,
}) => {
  /** Real link to /kura that navigates in place on a normal click. */
  const kuraLinkProps = {
    href: '/kura',
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      onOpenKura();
    },
  };

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState('Genel Soru');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const go = (target: PublicPageId) => {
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

  const openAuth = (mode: 'login' | 'register') => {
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

  const activeArticle: TopicArticle | undefined =
    TOPIC_ARTICLES.find((a) => a.id === page) ??
    BLOG_POSTS.find((a) => a.id === page) ??
    SITE_ARTICLES.find((a) => a.id === page);
  const isBlogArticle = activeArticle ? page.startsWith('blog-') : false;
  /** Inline markdown (bold/italic/brand/links) with in-app links routed to home. */
  const inlineMd = (t: string) => renderInline(t, () => go('home'));

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0F172A]">
      {/* Top bar: the wordmark and one secondary button. Other pages are in the footer. */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-4">
          <a
            {...linkProps('home')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            data-testid="brand"
          >
            Otomatik <span className="text-teal-700">Vardiya</span>
          </a>
          <div className="flex items-center gap-2 shrink-0">
            <a
              {...kuraLinkProps}
              data-testid="kura-nav"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-teal-800 bg-white border border-teal-300 hover:bg-teal-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Dices className="w-4 h-4" aria-hidden />
              Kura
            </a>
            <button
              type="button"
              onClick={() => openAuth('login')}
              data-testid="team-login"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold text-teal-800 bg-white border border-teal-300 hover:bg-teal-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Users className="w-4 h-4" aria-hidden />
              <span className="hidden sm:inline">Ekip Girişi</span>
              <span className="sm:hidden">Giriş</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {page !== 'home' && page !== 'hizli-liste' && (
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
                  {PUBLIC_PAGE_PARENT[page] ? (
                    <a {...linkProps(PUBLIC_PAGE_PARENT[page]!)} className="font-medium text-slate-600 hover:text-teal-800">
                      {PUBLIC_PAGE_SECTION[page]}
                    </a>
                  ) : (
                    <span>{PUBLIC_PAGE_SECTION[page]}</span>
                  )}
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
                      <a
                        {...linkProps('hizli-liste')}
                        data-testid="hero-quick-list"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Hızlı Liste Yap
                        <ArrowRight className="w-4 h-4" />
                      </a>
                      <a
                        {...kuraLinkProps}
                        data-testid="hero-kura"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-teal-800 bg-white border border-teal-300 hover:bg-teal-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Dices className="w-4 h-4" aria-hidden />
                        Kura Çek
                      </a>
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
                        priority
                        width={1376}
                        height={768}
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

            {/* Bloglar — sektör sektör pratik yazılar (home) */}
            <section className="bg-white border-y border-slate-200">
              <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-10 sm:py-14 md:py-16 space-y-6 sm:space-y-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="max-w-xl space-y-2">
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                      Bloglar
                    </h2>
                    <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                      Sağlıktan güvenliğe, fabrikadan perakendeye vardiya ve nöbet listesi hazırlamaya dair sektör sektör pratik yazılar.
                    </p>
                  </div>
                  <a
                    {...linkProps('blog')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 hover:text-teal-950"
                  >
                    Tümünü Gör
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>

                {[0, 3, 6].map((start) => (
                  <React.Fragment key={start}>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                      {BLOG_POSTS.slice(start, start + 3).map((post) => (
                        <a
                          key={post.id}
                          {...linkProps(post.id)}
                          className="group text-left bg-white border border-slate-200 hover:border-teal-400 rounded-xl overflow-hidden transition-colors flex flex-col"
                        >
                          {post.featuredImage && (
                            <div className="h-40 w-full overflow-hidden border-b border-slate-200 bg-slate-100">
                              <SafeEditorialImage
                                src={post.featuredImage}
                                alt={post.featuredImageAlt || post.title}
                                fallbackLabel={post.title}
                                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                              />
                            </div>
                          )}
                          <div className="p-4 sm:p-5 flex-1 flex flex-col gap-2">
                            <div className="text-xs text-slate-500">
                              <span>{post.kicker}</span>
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              <span>{post.readTime}</span>
                            </div>
                            <h3 className="text-base font-semibold text-slate-900 group-hover:text-teal-800 transition-colors leading-snug">
                              {post.title}
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">{post.shortDesc}</p>
                          </div>
                        </a>
                      ))}
                    </div>
                    {/* Küçük reklam/AdSense slotu (placeholder; VITE_AD_SLOTS=on değilse hiçbir şey çizmez) */}
                    <AdSlot placement="blog-arasi" />
                  </React.Fragment>
                ))}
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
                {inlineMd(activeArticle.intro)}
              </p>
              {activeArticle.introExtra?.map((p, i) => (
                <p key={i} className="text-sm sm:text-base md:text-lg text-slate-600 leading-relaxed">
                  {inlineMd(p)}
                </p>
              ))}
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

            {activeArticle.summary && (
              <aside className="bg-teal-50/70 border border-teal-200/80 rounded-xl p-4 sm:p-6 space-y-3">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-teal-900">
                  <CheckCircle2 className="w-4 h-4 text-teal-700" aria-hidden />
                  Kısa Cevap
                </div>
                <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                  {inlineMd(activeArticle.summary.text)}
                </p>
                {activeArticle.summary.steps && activeArticle.summary.steps.length > 0 && (
                  <ol className="list-decimal list-inside space-y-1.5 text-sm sm:text-[15px] text-slate-700 marker:text-teal-700 marker:font-semibold">
                    {activeArticle.summary.steps.map((step, i) => (
                      <li key={i} className="leading-relaxed">{inlineMd(step)}</li>
                    ))}
                  </ol>
                )}
              </aside>
            )}

            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 md:p-10 space-y-6 sm:space-y-8">
              {activeArticle.sections.map((sec, si) => (
                <section key={si} className="space-y-2.5 sm:space-y-3">
                  {sec.heading && (
                    sec.level === 3 ? (
                      <h3 className="text-base sm:text-lg font-semibold text-slate-900">{sec.heading}</h3>
                    ) : (
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900">{sec.heading}</h2>
                    )
                  )}
                  {sec.paragraphs.map((p, i) => (
                    <p key={i} className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                      {inlineMd(p)}
                    </p>
                  ))}
                  {sec.bullets && sec.bullets.length > 0 && (
                    sec.ordered ? (
                      <ol className="list-decimal pl-5 space-y-1.5 text-sm sm:text-[15px] text-slate-700">
                        {sec.bullets.map((b, i) => (
                          <li key={i} className="leading-relaxed">
                            {inlineMd(b)}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-[15px] text-slate-700">
                        {sec.bullets.map((b, i) => (
                          <li key={i} className="leading-relaxed">
                            {inlineMd(b)}
                          </li>
                        ))}
                      </ul>
                    )
                  )}
                  {sec.quote && sec.quote.length > 0 && (
                    <blockquote className="border-l-4 border-teal-300 bg-slate-50 rounded-r-lg px-4 py-3 space-y-1 text-sm sm:text-[15px] text-slate-700">
                      {sec.quote.map((line, i) =>
                        line === '' ? (
                          <div key={i} className="h-2" aria-hidden="true" />
                        ) : (
                          <p key={i} className="leading-relaxed">
                            {inlineMd(line)}
                          </p>
                        )
                      )}
                    </blockquote>
                  )}
                  {sec.table && (
                    <div className="overflow-x-auto -mx-1 sm:mx-0">
                      <table className="w-full text-sm sm:text-[15px] text-slate-700 border border-slate-200 rounded-lg border-separate border-spacing-0">
                        <thead>
                          <tr>
                            {sec.table.headers.map((h, i) => (
                              <th
                                key={i}
                                scope="col"
                                className="text-left font-semibold text-slate-900 bg-slate-50 px-3 py-2.5 border-b border-slate-200 align-top"
                              >
                                {inlineMd(h)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sec.table.rows.map((row, ri) => (
                            <tr key={ri} className="even:bg-slate-50/40">
                              {row.map((cell, ci) => (
                                <td
                                  key={ci}
                                  className="px-3 py-2.5 border-b border-slate-100 align-top leading-relaxed"
                                >
                                  {inlineMd(cell)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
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

              {activeArticle.secondaryImage && (
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <SafeEditorialImage
                    src={activeArticle.secondaryImage}
                    alt={activeArticle.secondaryImageAlt || activeArticle.title}
                    fallbackLabel={activeArticle.title}
                    className="w-full max-h-[380px] object-cover"
                  />
                </div>
              )}

              {activeArticle.internalLinks && activeArticle.internalLinks.length > 0 && (
                <section className="pt-6 border-t border-slate-200 space-y-3">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">İlgili sayfalar</h2>
                  <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                    Bu konuyu uygulamaya dökmek için faydalı araç ve rehberler:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeArticle.internalLinks.map((id) => (
                      <a
                        key={id}
                        {...linkProps(id)}
                        className="block text-left p-4 bg-white border border-slate-200 hover:border-teal-400 rounded-lg transition-colors"
                      >
                        <div className="text-sm font-semibold text-slate-900">{PUBLIC_PAGE_LABEL[id]}</div>
                      </a>
                    ))}
                  </div>
                </section>
              )}

              <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-sm text-slate-600">
                  {isBlogArticle
                    ? 'Anlatılan dengeyi hemen Hızlı Liste ekranında ücretsiz deneyebilirsiniz.'
                    : 'Bu özelliği hemen kendi ekibinizde ücretsiz deneyebilirsiniz.'}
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

            {/* Related topics / other blog posts */}
            <div className="space-y-3 pt-2">
              <h2 className="text-sm font-semibold text-slate-900">
                {isBlogArticle ? 'Diğer blog yazıları' : 'Diğer tanıtım başlıkları'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(isBlogArticle ? BLOG_POSTS : TOPIC_ARTICLES)
                  .filter((t) => t.id !== activeArticle.id)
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
              {isBlogArticle && (
                <a
                  {...linkProps('blog')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-950 pt-1"
                >
                  Tüm blog yazıları
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

          </article>
        )}

        {/* BLOG INDEX PAGE */}
        {page === 'blog' && (
          <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-7 sm:py-10 md:py-14 space-y-6 sm:space-y-8">
            <header className="space-y-3 max-w-2xl">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                Blog
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Sağlık, güvenlik, itfaiye ve enerji sektörlerinde vardiya ve nöbet listesi hazırlamaya dair pratik yazılar. Her yazı, sahadaki gerçek sorunları ve bunları adil bir çizelgeyle çözmenin yollarını anlatır.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {BLOG_POSTS.map((post) => (
                <a
                  key={post.id}
                  {...linkProps(post.id)}
                  className="group text-left bg-white border border-slate-200 hover:border-teal-400 rounded-xl overflow-hidden transition-colors flex flex-col"
                >
                  {post.featuredImage && (
                    <div className="h-44 sm:h-48 w-full overflow-hidden border-b border-slate-200 bg-slate-100">
                      <SafeEditorialImage
                        src={post.featuredImage}
                        alt={post.featuredImageAlt || post.title}
                        fallbackLabel={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                  )}
                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="text-xs text-slate-500">
                        <span>{post.kicker}</span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span>{post.readTime}</span>
                      </div>
                      <h2 className="text-lg font-semibold text-slate-900 group-hover:text-teal-800 transition-colors leading-snug">
                        {post.title}
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">{post.shortDesc}</p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 pt-1">
                      <span>Yazıyı oku</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </a>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-teal-50/60 border border-teal-200/80 rounded-xl p-4 sm:p-6">
              <p className="text-sm text-slate-700">
                Okuduğunuz düzeni kendi ekibinizde denemek ister misiniz? Hesapsız Hızlı Liste ile saniyeler içinde taslak çıkarın.
              </p>
              <a
                {...linkProps('hizli-liste')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Hızlı Liste Yap
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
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

              <section className="pt-6 border-t border-slate-200 space-y-3">
                <h2 className="text-xl font-bold text-slate-900">Konu anlatımları ve kurallar</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Haftalık izin, yıllık izin, fazla mesai ve sektöre göre liste hazırlama konularını ayrı rehberlerde bulabilirsiniz:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(['rehber-haftalik-izin', 'rehber-yillik-mesai', 'rehber-liste-hazirlama', 'sss'] as PublicPageId[]).map((id) => (
                    <a
                      key={id}
                      {...linkProps(id)}
                      className="block text-left p-4 bg-white border border-slate-200 hover:border-teal-400 rounded-lg transition-colors"
                    >
                      <div className="text-sm font-semibold text-slate-900">{PUBLIC_PAGE_LABEL[id]}</div>
                    </a>
                  ))}
                </div>
              </section>
            </div>

          </article>
        )}

        {/* FAQ PAGE */}
        {page === 'sss' && (
          <article className="max-w-[900px] mx-auto px-4 sm:px-6 py-7 sm:py-10 md:py-14 space-y-6 sm:space-y-8">
            <header className="space-y-3">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                Sıkça Sorulan Sorular
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Otomatik Vardiya’nın ücret, kullanım alanı, haftalık izin, fazla mesai ve veri saklama konularında en çok sorulan sorularının kısa yanıtları.
              </p>
            </header>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {FAQ_ITEMS.map((item) => (
                <div key={item.q} className="p-4 sm:p-6 space-y-2">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">{item.q}</h2>
                  <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-teal-50/60 border border-teal-200/80 rounded-xl p-4 sm:p-6">
              <p className="text-sm text-slate-700">Başka bir sorunuz mu var? Rehber sayfasında adım adım anlatımları bulabilirsiniz.</p>
              <a
                {...linkProps('rehber')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Rehbere Git
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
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

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">Ürün Nasıl Ortaya Çıktı?</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Otomatik Vardiya, basit bir sorundan doğdu: her ay aynı tabloyu elle doldurmak, aynı izin hesabını yeniden yapmak ve ay sonunda “kim ne kadar çalıştı” tartışmasıyla uğraşmak. Bunu Excel makrolarıyla çözmeye çalışan çok kişi var; ama her kurumun kuralı farklı olunca o makrolar kısa sürede karmaşıklaşıyor. Biz de kuralları sabit bir dosyaya gömmek yerine, her işyerinin kendi düzenini birkaç ayarla kurabildiği bir araç yapmayı tercih ettik.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">Neden “Tek Doğru Şablon” Yok?</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Hazır bir vardiya şablonu ilk bakışta çekici görünür, ama sahada çabuk çatlar. Bir hastanenin gece nöbeti düzeniyle bir mağazanın hafta sonu yoğunluğu, bir fabrikanın üçlü vardiyasıyla bir çağrı merkezinin pik saat kadrosu aynı kalıba sığmaz. Bu yüzden vardiya sayısını, saat aralıklarını, kadroyu, saat farkı sınırını ve dinlenme kurallarını siz belirlersiniz; sistem sizi tek bir doğruya zorlamaz, sizin tanımladığınız doğruyu uygular.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">Veri ve Gizlilik Yaklaşımımız</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Hesapsız Hızlı Liste tarayıcınızda çalışır; sayfayı kapattığınızda o veri sizde kalmaz. Ekip kullandığınızda hesaplar, çizelgeler ve talepler bulut veritabanında saklanır ki aynı hesapla farklı cihazlardan girebilesiniz. Şifreler açık metin olarak tutulmaz. Topladığımız bilgiyi reklam amacıyla satmayız; kayıtlarınızın silinmesini İletişim sayfasından isteyebilirsiniz. Ayrıntılar Gizlilik Politikası sayfasında yer alır.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl font-bold text-slate-900">Bize Nasıl Ulaşırsınız?</h2>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  Sektörünüze özel bir vardiya ihtiyacı, bir hata bildirimi ya da öneriniz varsa dinlemek isteriz; gelen talepler ürünün yön verdiği asıl kaynak. İletişim sayfasındaki formdan ya da iletisim@otomatikvardiya.com adresinden bize yazabilirsiniz.
                </p>
                <a
                  {...linkProps('iletisim')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-950"
                >
                  İletişim sayfasına git
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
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

      {/* Ad spot (c): above the footer. Renders nothing unless VITE_AD_SLOTS=on. */}
      <AdSlot placement="footer-ustu" />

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
              {(['hizli-liste', 'araclar', 'topic-adalet', 'rehber', 'blog', 'sss'] as PublicPageId[]).map((id) => (
                <a key={id} {...linkProps(id)} className={`block hover:text-slate-900 ${isActive(id) ? 'text-teal-800 font-semibold' : ''}`}>
                  {id === 'topic-adalet' ? 'Özellikler' : id === 'araclar' ? 'Tüm Araçlar' : PUBLIC_PAGE_LABEL[id]}
                </a>
              ))}
              <PWAInstallButton variant="menu" label="Uygulamayı Telefona İndir" />
            </div>
            <div className="space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Kurumsal</div>
              {(['kullanim-alanlari', 'topic-sektorler', 'hakkimizda', 'iletisim'] as PublicPageId[]).map((id) => (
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
