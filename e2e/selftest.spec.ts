import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

test('self-test mode: the answer appears only after «اكشف الجواب», then self-marking scores it', async ({ page }) => {
  await open(page, '/selftest/');
  await page.getByLabel('عدد الأسئلة').selectOption('10');
  await page.getByRole('button', { name: /^ابدأ/ }).click();
  await expect(page.locator('.ex-fb')).toHaveCount(0);
  for (let i = 0; i < 10; i++) {
    await page.getByRole('button', { name: 'اكشف الجواب' }).click();
    await expect(page.locator('.ex-fb')).toContainText('الجواب من المحتوى');
    await page.getByRole('button', { name: i % 2 ? 'لم أعرفه' : 'عرفته' }).click();
  }
  await expect(page.getByRole('heading', { level: 2 })).toContainText('عرفتَ 5 من 10');
  await expect(page.getByRole('button', { name: /أعد ما لم أعرفه/ })).toBeVisible();

  // what was not known now shows on the review page
  await open(page, '/review/');
  await expect(page.locator('#rf-self')).toBeVisible();
  await expect(page.locator('#rf-self + ul li')).toHaveCount(5);
});

test('simulation mode: timer, written answers, model answers only at grading', async ({ page }) => {
  await open(page, '/selftest/');
  await page.getByRole('radio', { name: /محاكاة اختبار/ }).click();
  await page.getByLabel('عدد الأسئلة').selectOption('10');
  await page.getByRole('button', { name: /^ابدأ/ }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByLabel('اكتب جوابك').fill('جواب تجريبي');
  await expect(page.locator('.ex-fb')).toHaveCount(0);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'إنهاء وتصحيح' }).click();
  await expect(page.locator('.st-grade > li')).toHaveCount(10);
  await expect(page.locator('.st-mine').first()).toContainText('جواب تجريبي');
  await page.getByRole('radio', { name: 'عرفته' }).first().click();
  await page.getByRole('button', { name: 'احسب النتيجة' }).click();
  await expect(page.getByRole('heading', { level: 2 })).toContainText('عرفتَ 1 من 10');
});

test('review page: thread of ideas first, with links into the chapters', async ({ page }) => {
  await open(page, '/review/');
  const steps = page.locator('.rv-part:not(.rv-phase2) ol.thread > li');
  await expect(steps).toHaveCount(7);
  await expect(page.locator('.rv-phase2 ol.thread > li')).toHaveCount(3); // chapters 4–6: choose, build, extend
  await expect(steps.first().locator('.thread-refs a').first()).toHaveAttribute('href', /\/chapter\/1\/#s-1-/);
  await expect(page.getByRole('link', { name: /ب\. جدول المصطلحات/ })).toHaveAttribute('href', /\/glossary\/$/);
});
