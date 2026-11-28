import { expect, test } from '@playwright/test';

/**
 * PLAN.md §10.5: identifiers, calculations and section numbers must render LTR inside Arabic text.
 * Every text occurrence of each sample, on every page that has it, must sit in an LTR-direction element.
 */
const SAMPLES = ['SO-2026-025', 'PO-RF-101-01', '4,645 + 810 = 5,455', '1,410 − 1,350 = 60'];
const PAGES = ['/', '/story/', '/chapter/1/', '/chapter/2/', '/chapter/3/', '/review/', '/review/quick/', '/labs/erp-event/', '/labs/erp2/', '/labs/mrp2/', '/exam/about/'];

for (const url of PAGES) {
  test(`LTR isolation on ${url}`, async ({ page }) => {
    await page.goto(url);
    const bad = await page.evaluate((samples) => {
      const out: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement!;
        if (el.closest('script, style, [hidden]')) continue;
        for (const s of samples) {
          if (n.textContent!.includes(s) && getComputedStyle(el).direction !== 'ltr') out.push(`${s} in «${n.textContent!.trim().slice(0, 80)}»`);
        }
      }
      return out;
    }, SAMPLES);
    expect(bad).toEqual([]);
  });
}

test('«2.22 ERP وسلسلة القيمة»: the number sits at the start (right) of the heading', async ({ page }) => {
  await page.goto('/chapter/2/');
  const h = page.locator('#s-2-22-t');
  await expect(h).toContainText('ERP وسلسلة القيمة');
  const num = await h.locator('.section-num').boundingBox();
  const term = await h.getByText('ERP', { exact: true }).boundingBox();
  expect(num!.x).toBeGreaterThan(term!.x + term!.width - 1);
  expect(await h.locator('.section-num').evaluate((e) => getComputedStyle(e).direction)).toBe('ltr');
});
