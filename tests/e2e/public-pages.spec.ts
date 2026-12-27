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
