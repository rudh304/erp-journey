import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

test('decision point: outcome and course concept appear only after choosing, and the choice is saved', async ({ page }) => {
  // decision points hydrate when visible, so wait for this one only
  await page.goto('/chapter/1/');
  const island = page.locator('astro-island', { hasText: 'سامي والفاتورة اليدوية' });
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr');
  const d = island.locator('.decision');
  await expect(d.locator('.dec-out')).toHaveCount(0);
  await d.getByRole('radio', { name: /قاعدة بيانات مشتركة/ }).click();
  const out = d.locator('.dec-out');
  await expect(out).toContainText('أفضل خيار');
  await expect(out).toContainText('المفهوم المقرر');
  await expect(out.getByRole('link', { name: /راجع القسم 1.12/ })).toHaveAttribute('href', /\/chapter\/1\/#s-1-12$/);
  await d.screenshot({ path: 'screenshots/decision-d1-1.png' });

  await open(page, '/progress/');
  await expect(page.locator('#pg-dec')).toContainText('1/14');
  await expect(page.locator('section', { has: page.locator('#pg-dec') }).locator('.pg-list')).toContainText('أفضل خيار');
});

test('progress: finishing sections fills the timeline; reset clears everything (keyboard only)', async ({ page }) => {
  await page.goto('/chapter/2/');
  for (const n of ['2.19', '2.20']) await page.locator(`[data-done="${n}"]`).click();
  await expect(page.locator('.timeline [data-station="mrp2"]')).toHaveClass(/done/);
  await expect(page.locator('.timeline [data-station="mrp2"]').first()).toBeVisible();

  await open(page, '/progress/');
  await expect(page.locator('[data-station="mrp2"]')).toHaveClass(/done/);
  await page.screenshot({ path: 'screenshots/progress-filled-1440.png', fullPage: true });
  await page.getByRole('button', { name: 'إعادة ضبط' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'نعم، احذفه' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('أُعيد ضبط التقدّم');
  await expect(page.locator('[data-station="mrp2"]')).not.toHaveClass(/done/);
});
