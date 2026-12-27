import { test, expect, Page } from '@playwright/test';

/**
 * Hızlı Liste (no-account quick scheduler): weekly mandatory-hours presets (40/45/48/Diğer),
 * per-person weekly-leave count (1/2/Rastgele) and type (Hafta içi/Hafta sonu/Rastgele), and
 * that a schedule is actually produced. Exercises ShiftRulesEditor + scheduler + quickList.
 */

const CSV_BUTTON = 'Tabloyu İndir (CSV)';

async function fillSampleAndGenerate(page: Page) {
  await page.getByRole('button', { name: 'Örnek Veri ile Doldur' }).click();
  await page.getByRole('button', { name: 'Çizelgeyi Oluştur' }).click();
  await expect(page.getByRole('button', { name: CSV_BUTTON })).toBeVisible();
}

/** The per-person weekly-leave controls live inside a collapsed <details>; open it first. */
async function openLeaveSection(page: Page) {
  await page.getByText('Haftalık izin günü sayısı ve izin tipi (kişiye özel)').click();
}

test.describe('Hızlı Liste', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/hizli-liste', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Hızlı Liste Oluştur' })).toBeVisible();
  });

  test('weekly mandatory-hours presets 40/45/48 are selectable', async ({ page }) => {
    for (const label of ['40 saat', '45 saat', '48 saat']) {
      const radio = page.getByRole('radio', { name: label });
      await radio.click();
      await expect(radio).toHaveAttribute('aria-checked', 'true');
    }
  });

  test('"Diğer" reveals a custom weekly-hours input and still generates', async ({ page }) => {
    await page.getByRole('radio', { name: 'Diğer' }).click();
    const custom = page.getByLabel('Haftalık zorunlu çalışma süresi (saat)');
    await expect(custom).toBeVisible();
    await custom.fill('50');
    await fillSampleAndGenerate(page);
  });

  test('generates a schedule with sample data', async ({ page }) => {
    await fillSampleAndGenerate(page);
    // Output-only controls confirm a schedule was produced.
    await expect(page.getByRole('button', { name: 'Yazdır / Sade Görünüm' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kuralları Düzenle' })).toBeVisible();
  });

  test('weekly-leave count (2) and type (Hafta sonu) combination regenerates', async ({ page }) => {
    await page.getByRole('button', { name: 'Örnek Veri ile Doldur' }).click();
    await openLeaveSection(page);

    const countSelect = page.locator('select[aria-label$="haftalık izin günü sayısı"]').first();
    const typeSelect = page.locator('select[aria-label$="izin tipi"]').first();
    await expect(countSelect).toBeVisible();

    await countSelect.selectOption('2');
    await typeSelect.selectOption('weekend');
    await expect(countSelect).toHaveValue('2');
    await expect(typeSelect).toHaveValue('weekend');

    await page.getByRole('button', { name: 'Çizelgeyi Oluştur' }).click();
    await expect(page.getByRole('button', { name: CSV_BUTTON })).toBeVisible();
  });

  test('weekly-leave count (1) with type Hafta içi regenerates', async ({ page }) => {
    await page.getByRole('button', { name: 'Örnek Veri ile Doldur' }).click();
    await openLeaveSection(page);
    const countSelect = page.locator('select[aria-label$="haftalık izin günü sayısı"]').first();
    const typeSelect = page.locator('select[aria-label$="izin tipi"]').first();
    await countSelect.selectOption('1');
    await typeSelect.selectOption('weekday');
    await page.getByRole('button', { name: 'Çizelgeyi Oluştur' }).click();
    await expect(page.getByRole('button', { name: CSV_BUTTON })).toBeVisible();
  });
});
