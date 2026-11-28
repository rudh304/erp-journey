/**
 * Screenshot pages at 390px and 1440px in light and dark mode.
 * Usage: tsx scripts/shoot.ts <baseUrl> <outDir> <path> [<path> ...]
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const [base, out, ...paths] = process.argv.slice(2);
const exe = process.env.CHROMIUM_PATH || undefined;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: exe });
for (const p of paths) {
  for (const width of [390, 1440]) {
    for (const scheme of ['light', 'dark'] as const) {
      const page = await browser.newPage({ viewport: { width, height: width < 500 ? 844 : 900 }, colorScheme: scheme, deviceScaleFactor: 1 });
      await page.goto(base + p, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const name = `${p.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') || 'home'}-${width}-${scheme}.png`;
      await page.screenshot({ path: path.join(out, name), fullPage: true });
      // report horizontal overflow (RTL layout bugs show up here)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      console.log(name, overflow > 0 ? `HORIZONTAL OVERFLOW ${overflow}px` : 'ok');
      await page.close();
    }
  }
}
await browser.close();
