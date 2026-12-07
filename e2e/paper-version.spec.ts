import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

/** The site keeps only the interactive exam: no wording from the printed book anywhere, and old links redirect. */
const PAPER_WORDS = ['المحادثة', 'الشات', 'سأصحح', 'أرسل إجاباتك', 'ورقة الإجابة', 'في الورقة', 'هذا الكتاب', 'للطباعة'];

test('no printed-book wording in any built page', () => {
  const dist = path.resolve('dist');
  const pages = (fs.readdirSync(dist, { recursive: true }) as string[]).filter((f) => f.endsWith('.html'));
  expect(pages.length).toBeGreaterThan(20);
  const found: string[] = [];
  for (const f of pages) {
    const text = fs.readFileSync(path.join(dist, f), 'utf8');
    for (const w of PAPER_WORDS) if (text.includes(w)) found.push(`${f}: ${w}`);
  }
  expect(found).toEqual([]);
});

for (const url of ['/exam/about', '/exam/about/']) {
  test(`${url} redirects to /exam/`, async ({ page }) => {
    await page.goto(url);
    await expect(page).toHaveURL(/\/exam\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('الاختبار التدريبي الشامل');
  });
}

test('the exam page explains how to use it, in the site’s own terms', async ({ page }) => {
  await page.goto('/exam/');
  const box = page.locator('#exam-howto');
  await expect(box).toContainText('طريقة استخدام الاختبار');
  await expect(box.locator('li')).toHaveCount(6); // + choosing the chapters (1–3 / 4–6 / الشامل)
  await expect(page.getByRole('link', { name: /للطباعة/ })).toHaveCount(0);
});
