import { expect, test } from '@playwright/test';
import { DEDICATION } from '../src/data/dedication';

test('dedication: keyboard only — Tab to the button, Enter opens, Esc closes, focus returns', async ({ page }) => {
  await page.goto('/glossary/');
  const btn = page.getByRole('button', { name: 'رسالة إلى الشعبة' });
  await expect(btn).toHaveAttribute('title', 'رسالة إلى الشعبة');
  let reached = false;
  for (let i = 0; i < 25 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await btn.evaluate((b) => b === document.activeElement);
  }
  expect(reached).toBe(true);
  await page.keyboard.press('Enter');
  const dlg = page.getByRole('dialog', { name: DEDICATION.title });
  await expect(dlg).toBeVisible();
  // the text is the data file's, verbatim
  for (const p of DEDICATION.paragraphs) await expect(dlg).toContainText(p);
  await expect(dlg).toContainText(DEDICATION.highlight);
  await expect(dlg.locator('.ded-name')).toHaveText(DEDICATION.name);
  await expect(dlg.locator('.ded-heart')).toHaveAttribute('fill', 'currentColor');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(btn).toBeFocused();
});

test('dedication: does not open by itself in automated browsers', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(1500);
  await expect(page.locator('dialog.dedication')).not.toHaveAttribute('open');
});

test('dedication: opens by itself once on the first home visit, then only from the button', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  await page.goto('/');
  const dlg = page.locator('dialog.dedication');
  await expect(dlg).toHaveAttribute('open', '', { timeout: 4000 });
  await page.getByRole('button', { name: 'إغلاق' }).last().click();
  await expect(dlg).not.toHaveAttribute('open');
  expect(await page.evaluate((k) => localStorage.getItem(k), DEDICATION.seenKey)).toBe('1');
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(dlg).not.toHaveAttribute('open');
  // other pages never open it by themselves
  await page.evaluate((k) => localStorage.removeItem(k), DEDICATION.seenKey);
  await page.goto('/glossary/');
  await page.waitForTimeout(1500);
  await expect(page.locator('dialog.dedication')).not.toHaveAttribute('open');
});
