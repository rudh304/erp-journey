import { expect, test } from '@playwright/test';

/**
 * REDESIGN 1.2: multi-word Latin terms must keep their order inside Arabic text.
 * For every visible "MRP II" / "ERP II" on the page, the first word must sit to the LEFT of "II".
 */
const PAGES = ['/', '/story/', '/chapter/2/', '/chapter/3/', '/labs/', '/labs/mrp2/', '/map/', '/review/', '/progress/', '/exam/about/'];

for (const url of PAGES) {
  test(`"MRP II" / "ERP II" read left-to-right on ${url}`, async ({ page }) => {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const result = await page.evaluate(() => {
      const bad: string[] = [];
      let checked = 0;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
        for (const m of n.data.matchAll(/\b(MRP|ERP) II\b/g)) {
          const r1 = document.createRange(); r1.setStart(n, m.index!); r1.setEnd(n, m.index! + 3);
          const r2 = document.createRange(); r2.setStart(n, m.index! + 4); r2.setEnd(n, m.index! + 6);
          const a = r1.getClientRects()[0]; const b = r2.getClientRects()[0];
          if (!a || !b || a.width === 0) continue; // hidden
          if (Math.abs(a.top - b.top) > 4) continue; // wrapped between lines: order not comparable
          checked++;
          if (a.left > b.left) bad.push(`«${n.data.trim().slice(0, 70)}»`);
        }
      }
      return { bad, checked };
    });
    expect(result.bad).toEqual([]);
  });
}

test('document titles isolate Latin terms', async ({ page }) => {
  await page.goto('/chapter/2/');
  // U+2066 LRI … U+2069 PDI keep "MRP II" ordered in the browser tab, where HTML tags are not allowed
  const title = await page.title();
  expect(title).toMatch(/⁦[^⁩]*ERP[^⁩]*⁩/);
});
