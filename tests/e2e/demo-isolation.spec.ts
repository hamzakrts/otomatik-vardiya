import { test, expect, Page } from '@playwright/test';

/**
 * Örnek (demo) accounts must stay fully local: no Supabase request at all, the draft
 * resets on reload, and Çıkış / Hesap Değiştir lands on the team login screen (/giris).
 */

/** Records every Supabase HTTP request and realtime websocket opened on the page. */
function trackSupabase(page: Page): string[] {
  const hits: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('supabase')) hits.push(`${r.method()} ${r.url()}`);
  });
  page.on('websocket', (ws) => {
    if (ws.url().includes('supabase')) hits.push(`WS ${ws.url()}`);
  });
  return hits;
}

async function openDemo(page: Page, panel: 'Yönetici Paneli' | 'Çalışan Paneli') {
  await page.goto('/giris', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Giriş Yap' })).toBeVisible();
  await page.getByRole('button', { name: new RegExp(panel) }).click();
}

/** On mobile the side nav is behind a hamburger; open it so nav/logout items are clickable. */
async function openNav(page: Page) {
  const menu = page.getByRole('button', { name: 'Menüyü aç' });
  if (await menu.isVisible().catch(() => false)) await menu.click();
}

test.describe('demo (örnek) isolation', () => {
  test('manager demo: 12 members, delete, reload resets draft, zero Supabase', async ({ page }) => {
    const hits = trackSupabase(page);
    await openDemo(page, 'Yönetici Paneli');

    // Manager workspace is up.
    await openNav(page);
    await page.getByRole('button', { name: 'Ekip Listesi' }).click();
    await expect(page.getByRole('heading', { name: /Ekip Listesi \(12\)/ })).toBeVisible();

    // Delete the first member via the confirm dialog.
    await page.getByRole('button', { name: 'Çıkar', exact: true }).first().click();
    const modal = page.locator('div.max-w-sm:has(button:has-text("Vazgeç"))');
    await expect(modal.getByRole('heading', { name: 'Çalışanı ekipten çıkar' })).toBeVisible();
    await modal.getByRole('button', { name: 'Çıkar', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Ekip Listesi \(11\)/ })).toBeVisible();

    // Reload: no session is persisted, so the draft is gone and the login screen returns.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Giriş Yap' })).toBeVisible();

    // Sign in again → the sample team is back to a clean 12 (deletion never persisted).
    await page.getByRole('button', { name: /Yönetici Paneli/ }).click();
    await openNav(page);
    await page.getByRole('button', { name: 'Ekip Listesi' }).click();
    await expect(page.getByRole('heading', { name: /Ekip Listesi \(12\)/ })).toBeVisible();

    expect(hits, `Supabase istekleri olmamalı, görülenler: ${hits.join(' | ')}`).toHaveLength(0);
  });

  test('employee demo signs in locally with zero Supabase', async ({ page }) => {
    const hits = trackSupabase(page);
    await openDemo(page, 'Çalışan Paneli');

    // Logged in: the login form is gone.
    await expect(page.getByRole('heading', { name: 'Giriş Yap' })).toBeHidden();
    await expect(page.getByRole('button', { name: /Yönetici Paneli/ })).toHaveCount(0);

    expect(hits, `Supabase istekleri olmamalı, görülenler: ${hits.join(' | ')}`).toHaveLength(0);
  });

  test('Çıkış / Hesap Değiştir returns to the team login screen', async ({ page }) => {
    await openDemo(page, 'Yönetici Paneli');
    await openNav(page);
    await page.getByRole('button', { name: /Çıkış/ }).first().click();

    await expect(page).toHaveURL(/\/giris$/);
    await expect(page.getByRole('heading', { name: 'Giriş Yap' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Yönetici Paneli/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Çalışan Paneli/ })).toBeVisible();
  });
});
