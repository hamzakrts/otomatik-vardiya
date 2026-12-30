import {
  BLOG_POSTS,
  FAQ_ITEMS,
  PUBLIC_PAGE_LABEL,
  PUBLIC_PAGE_PARENT,
  PUBLIC_PAGE_PATHS,
  PUBLIC_PAGE_SECTION,
  PublicPageId,
  SITE_ARTICLES,
  TOPIC_ARTICLES,
} from '../data/publicContent';

/**
 * Keeps per-page SEO tags in step with the client-side route: <title>, meta description,
 * canonical, Open Graph / Twitter tags and a JSON-LD structured-data block. Public pages
 * are real paths, so each one a crawler opens gets the right head without a framework.
 */

const SITE = 'https://otomatikvardiya.com';
const OG_IMAGE = `${SITE}/src/assets/images/hero_shift_planning_1797788433401.jpg`;
const JSONLD_ID = 'ov-structured-data';

function ensureMeta(attr: 'name' | 'property', key: string): HTMLMetaElement {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  return el;
}

function ensureLink(rel: string): HTMLLinkElement {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  return el;
}

/** Absolute URL for a public path (home collapses to the bare domain + "/"). */
export function canonicalUrl(path: string): string {
  return `${SITE}${path === '/' ? '/' : path}`;
}

function buildStructuredData(pageId: PublicPageId | null): object | null {
  // Home: the app itself + the site, so search engines know what the domain is.
  if (pageId === 'home') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${SITE}/#website`,
          url: `${SITE}/`,
          name: 'Otomatik Vardiya',
          inLanguage: 'tr-TR',
          publisher: { '@id': `${SITE}/#org` },
        },
        {
          '@type': 'Organization',
          '@id': `${SITE}/#org`,
          name: 'Otomatik Vardiya',
          url: `${SITE}/`,
          logo: `${SITE}/pwa-512x512.png`,
          email: 'iletisim@otomatikvardiya.com',
        },
        {
          '@type': 'SoftwareApplication',
          name: 'Otomatik Vardiya',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web, Android, iOS',
          inLanguage: 'tr-TR',
          url: `${SITE}/`,
          description:
            'Ücretsiz vardiya ve nöbet listesi oluşturma; çakışan boşluk talepleri için kura çarkı ve fazla mesai hesabı. Vardiyalı çalışılan tüm işyerleri için aylık planlama.',
          featureList: [
            'Aylık vardiya ve nöbet listesi oluşturma',
            'Çakışan boşluk talepleri için kura çarkı',
            'Fazla mesai ve saat farkı dengeleme',
            'Oturum kodlu ekip yönetimi ve talep toplama',
          ],
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' },
        },
      ],
    };
  }

  // SSS: FAQ rich result.
  if (pageId === 'sss') {
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    };
  }

  // Blog index: a Blog collection with a breadcrumb back to home.
  if (pageId === 'blog') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Blog',
          '@id': `${SITE}${PUBLIC_PAGE_PATHS.blog}#blog`,
          name: 'Otomatik Vardiya Blog',
          url: canonicalUrl(PUBLIC_PAGE_PATHS.blog),
          inLanguage: 'tr-TR',
          publisher: { '@id': `${SITE}/#org` },
          blogPost: BLOG_POSTS.map((post) => ({
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.shortDesc,
            url: canonicalUrl(PUBLIC_PAGE_PATHS[post.id]),
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${SITE}/` },
            { '@type': 'ListItem', position: 2, name: 'Blog', item: canonicalUrl(PUBLIC_PAGE_PATHS.blog) },
          ],
        },
      ],
    };
  }

  // Guide / topic / blog / tool / use-case articles: Article + a breadcrumb back to the hub or home.
  const article =
    TOPIC_ARTICLES.find((a) => a.id === pageId) ??
    BLOG_POSTS.find((a) => a.id === pageId) ??
    SITE_ARTICLES.find((a) => a.id === pageId);
  if (article && pageId) {
    const path = PUBLIC_PAGE_PATHS[pageId];
    const parent = PUBLIC_PAGE_PARENT[pageId];
    const crumbs = [
      { name: 'Ana Sayfa', item: `${SITE}/` },
      ...(parent
        ? [
            {
              name: PUBLIC_PAGE_SECTION[pageId] ?? PUBLIC_PAGE_LABEL[parent],
              item: canonicalUrl(PUBLIC_PAGE_PATHS[parent]),
            },
          ]
        : []),
      { name: PUBLIC_PAGE_LABEL[pageId], item: canonicalUrl(path) },
    ];
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: article.title,
          description: article.shortDesc,
          inLanguage: 'tr-TR',
          image: article.featuredImage ? `${SITE}${article.featuredImage}` : OG_IMAGE,
          dateModified: article.updatedAt,
          mainEntityOfPage: canonicalUrl(path),
          author: { '@type': 'Organization', name: 'Otomatik Vardiya' },
          publisher: {
            '@type': 'Organization',
            name: 'Otomatik Vardiya',
            logo: { '@type': 'ImageObject', url: `${SITE}/pwa-512x512.png` },
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: crumbs.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: c.name,
            item: c.item,
          })),
        },
      ],
    };
  }

  return null;
}

function applyStructuredData(pageId: PublicPageId | null): void {
  const data = buildStructuredData(pageId);
  let script = document.getElementById(JSONLD_ID) as HTMLScriptElement | null;
  if (!data) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = JSONLD_ID;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function applySeo(opts: {
  title: string;
  description: string;
  canonicalPath: string;
  pageId: PublicPageId | null;
}): void {
  const url = canonicalUrl(opts.canonicalPath);
  document.title = opts.title;

  ensureMeta('name', 'description').content = opts.description;
  ensureLink('canonical').href = url;

  ensureMeta('property', 'og:title').content = opts.title;
  ensureMeta('property', 'og:description').content = opts.description;
  ensureMeta('property', 'og:url').content = url;
  ensureMeta('name', 'twitter:title').content = opts.title;
  ensureMeta('name', 'twitter:description').content = opts.description;

  applyStructuredData(opts.pageId);
}
