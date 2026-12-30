import { test, expect, Page } from '@playwright/test';

/**
 * Public marketing/guide pages: each real path must render its own unique SEO head
 * (title, meta description, canonical), a single H1, and the right JSON-LD. Runs on
 * desktop and mobile via the two Playwright projects.
 */

const PAGES = [
  { path: '/', titlePart: 'Otomatik Vardiya', canonical: 'https://otomatikvardiya.com/' },
  { path: '/hizli-liste', titlePart: 'Hızlı Liste', canonical: 'https://otomatikvardiya.com/hizli-liste' },
  { path: '/rehber', titlePart: 'Rehber', canonical: 'https://otomatikvardiya.com/rehber' },
  {
    path: '/rehber/haftalik-izin-ve-vardiya-kurallari',
    titlePart: 'Haftalık İzin',
    canonical: 'https://otomatikvardiya.com/rehber/haftalik-izin-ve-vardiya-kurallari',
  },
  { path: '/sss', titlePart: 'Sıkça Sorulan', canonical: 'https://otomatikvardiya.com/sss' },
  { path: '/hakkimizda', titlePart: 'Hakkımızda', canonical: 'https://otomatikvardiya.com/hakkimizda' },
  { path: '/blog', titlePart: 'Blog', canonical: 'https://otomatikvardiya.com/blog' },
  {
    path: '/blog/ebe-hemsire-vardiya-ve-nobet-listesi',
    titlePart: 'Ebe ve Hemşire',
    canonical: 'https://otomatikvardiya.com/blog/ebe-hemsire-vardiya-ve-nobet-listesi',
  },
  {
    path: '/blog/petrol-ofisi-calisanlari-vardiya-sistemi',
    titlePart: 'Petrol Ofisi',
    canonical: 'https://otomatikvardiya.com/blog/petrol-ofisi-calisanlari-vardiya-sistemi',
  },
  { path: '/araclar', titlePart: 'Araçlar', canonical: 'https://otomatikvardiya.com/araclar' },
  {
    path: '/araclar/mesai-ve-ozel-durum',
    titlePart: 'Fazla Mesai',
    canonical: 'https://otomatikvardiya.com/araclar/mesai-ve-ozel-durum',
  },
  {
    path: '/kullanim-alanlari',
    titlePart: 'Kullanım Alanları',
    canonical: 'https://otomatikvardiya.com/kullanim-alanlari',
  },
  {
    path: '/kullanim-alanlari/ozel-guvenlik-12-24-vardiya',
    titlePart: 'Özel Güvenlik',
    canonical: 'https://otomatikvardiya.com/kullanim-alanlari/ozel-guvenlik-12-24-vardiya',
  },
] as const;

const BLOG_POST_PATHS = [
  '/blog/ebe-hemsire-vardiya-ve-nobet-listesi',
  '/blog/anestezi-ekibi-ameliyathane-shift-planlama',
  '/blog/polis-merkezi-devriye-vardiya-duzeni',
  '/blog/itfaiye-istasyonu-vardiya-devri-koordinasyon',
  '/blog/petrol-ofisi-calisanlari-vardiya-sistemi',
  '/blog/acil-servis-triyaj-vardiya-sistemi-ve-nobet-listesi',
  '/blog/vardiya-sisteminde-haftalik-calisma-saati-izin-ve-fazla-mesai-hesabi',
  '/blog/vardiya-yonetiminde-devir-teslim-kidem-dengesi-ve-shift-modeli',
  '/blog/vardiya-degisim-sablonlari-shift-sozlugu-ve-hizli-liste-rehberi',
  '/blog/vardiya-listesi-olusturma-rehberi-duzen-ve-guncelleme',
  '/blog/fabrika-vardiya-sistemi-uclu-shift-ve-liste-duzeni',
  '/blog/cagri-merkezi-vardiya-duzeni-pik-saat-ve-shift-rotasyonu',
  '/blog/fastfood-vardiya-sistemi-kapanis-shift-ve-liste',
  '/blog/giyim-magazacilik-vardiya-plani-hafta-sonu-shift-ve-liste',
  '/blog/ozel-guvenlik-vardiya-sistemi-12-24-shift-ve-liste',
  '/blog/ayni-gune-bosluk-talebi-kura-carki',
] as const;

async function jsonLd(page: Page): Promise<any | null> {
  const txt = await page.locator('#ov-structured-data').textContent().catch(() => null);
  return txt ? JSON.parse(txt) : null;
}

test.describe('public pages SEO', () => {
  for (const p of PAGES) {
    test(`${p.path} renders unique head + single H1`, async ({ page }) => {
      await page.goto(p.path, { waitUntil: 'networkidle' });

      await expect(page).toHaveTitle(new RegExp(p.titlePart));

      const desc = await page.locator('meta[name="description"]').getAttribute('content');
      expect(desc, 'meta description present').toBeTruthy();
      expect((desc ?? '').length).toBeGreaterThan(30);

      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical).toBe(p.canonical);

      // Open Graph title/url kept in step with the route.
      const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
      expect(ogTitle).toBeTruthy();

      await expect(page.locator('h1')).toHaveCount(1);
    });
  }

  test('home exposes SoftwareApplication structured data', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const data = await jsonLd(page);
    const types = (data?.['@graph'] ?? []).map((n: any) => n['@type']);
    expect(types).toContain('WebSite');
    expect(types).toContain('SoftwareApplication');
  });

  test('SSS exposes a FAQPage with questions', async ({ page }) => {
    await page.goto('/sss', { waitUntil: 'networkidle' });
    const data = await jsonLd(page);
    expect(data?.['@type']).toBe('FAQPage');
    expect(Array.isArray(data?.mainEntity)).toBeTruthy();
    expect(data.mainEntity.length).toBeGreaterThanOrEqual(5);
  });

  test('guide article exposes Article + BreadcrumbList', async ({ page }) => {
    await page.goto('/rehber/haftalik-izin-ve-vardiya-kurallari', { waitUntil: 'networkidle' });
    const data = await jsonLd(page);
    const types = (data?.['@graph'] ?? []).map((n: any) => n['@type']);
    expect(types).toContain('Article');
    expect(types).toContain('BreadcrumbList');
  });

  test('every blog post returns 200, single H1 + Article/BreadcrumbList', async ({ page }) => {
    for (const path of BLOG_POST_PATHS) {
      const res = await page.goto(path, { waitUntil: 'networkidle' });
      expect(res?.status(), `${path} returns 200`).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      const data = await jsonLd(page);
      const types = (data?.['@graph'] ?? []).map((n: any) => n['@type']);
      expect(types, `${path} has Article`).toContain('Article');
      expect(types, `${path} has BreadcrumbList`).toContain('BreadcrumbList');
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical).toBe(`https://otomatikvardiya.com${path}`);
    }
  });

  test('blog index links to every post and exposes Blog structured data', async ({ page }) => {
    await page.goto('/blog', { waitUntil: 'networkidle' });
    const data = await jsonLd(page);
    const types = (data?.['@graph'] ?? []).map((n: any) => n['@type']);
    expect(types).toContain('Blog');
    for (const path of BLOG_POST_PATHS) {
      await expect(page.locator(`a[href="${path}"]`).first()).toBeVisible();
    }
  });

  test('blog post renders a comparison table', async ({ page }) => {
    await page.goto('/blog/ebe-hemsire-vardiya-ve-nobet-listesi', { waitUntil: 'networkidle' });
    await expect(page.locator('table').first()).toBeVisible();
    await expect(page.locator('table thead th').first()).toContainText('Kontrol Kalemi');
  });

  test('template post renders blockquote shift-change templates', async ({ page }) => {
    await page.goto('/blog/vardiya-degisim-sablonlari-shift-sozlugu-ve-hizli-liste-rehberi', {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('blockquote').first()).toBeVisible();
    await expect(page.locator('blockquote').first()).toContainText('Vardiya Değişim Talebi');
  });

  test('home shows a Bloglar section linking to /blog', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Bloglar', exact: true })).toBeVisible();
    await expect(page.locator('a[href="/blog"]').first()).toBeVisible();
  });

  test('titles are unique across pages', async ({ page }) => {
    const titles: string[] = [];
    for (const p of PAGES) {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveTitle(new RegExp(p.titlePart));
      titles.push(await page.title());
    }
    expect(new Set(titles).size).toBe(titles.length);
  });
});
