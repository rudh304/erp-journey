import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test('mobile: bottom tab bar navigates, tools sheet works with the keyboard', async ({ page }) => {
  await page.goto('/chapter/2/');
  const bar = page.getByRole('navigation', { name: 'التنقل الرئيسي (الجوال)' });
  await expect(bar).toBeVisible();
  await expect(page.locator('.main-nav')).toBeHidden();
  await expect(bar.getByRole('link', { name: 'الفصول' })).toHaveAttribute('aria-current', 'page');
  // every tab is a comfortable touch target
  for (const box of await bar.locator('.tab').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))) {
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }

  const tools = bar.getByRole('button', { name: 'الأدوات' });
  await tools.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'الأدوات' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('link')).toHaveCount(15); // 6 chapters + 9 tools
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(tools).toBeFocused();

  await tools.click();
  await sheet.getByRole('link', { name: /القاموس/ }).click();
  await expect(page).toHaveURL(/\/glossary\/?$/);
  await expect(page.getByRole('navigation', { name: 'التنقل الرئيسي (الجوال)' }).getByRole('button', { name: 'الأدوات' })).toHaveAttribute('aria-current', 'page');
});

test('desktop: no tab bar, header navigation visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('.tabbar')).toBeHidden();
  await expect(page.locator('.main-nav')).toBeVisible();
});
