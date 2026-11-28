import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const p = await b.newPage();
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 600)); });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 600)));
await p.goto(process.argv[2]);
await p.waitForTimeout(3000);
console.log('islands still ssr:', await p.evaluate(() => document.querySelectorAll('astro-island[ssr]').length));
await b.close();
