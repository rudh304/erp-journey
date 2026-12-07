import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}
const task = (page: Page, title: RegExp) => page.locator('section.kit-task', { has: page.getByRole('heading', { name: title }) });

test('حاسبة المقاييس: a mistake is diagnosed, then the full lab is solved and saved to progress', async ({ page }) => {
  await open(page, '/labs/metrics/');
  const calc = task(page, /احسب المقاييس/);
  // the guide's own case: 20 days, 90%, 5 days, 95%, 5% — first with the days subtracted the wrong way
  for (const [id, v] of [['cash', '-20'], ['fill', '90'], ['lead', '5'], ['onTime', '95'], ['logistics', '5']]) await page.locator(`#calc-${id}`).fill(v);
  await calc.getByRole('button', { name: 'تحقّق' }).click();
  await expect(calc.locator('.kit-diag').first()).toContainText('طرحت الأيام بالعكس');
  await expect(calc.locator('.kit-field.is-ok')).toHaveCount(4);
  await calc.getByRole('button', { name: /أعد المحاولة/ }).click();
  await page.locator('#calc-cash').fill('20');
  await calc.getByRole('button', { name: 'تحقّق' }).click();
  await expect(calc.locator('.kit-field.is-ok')).toHaveCount(5);

  const kind = task(page, /كفاءة أم استجابة/);
  const answers: [RegExp, string][] = [
    [/التكلفة اللوجستية كنسبة/, 'مقاييس الكفاءة'], [/تكلفة التوزيع/, 'مقاييس الكفاءة'], [/الربح التشغيلي/, 'مقاييس الكفاءة'],
    [/زمن معالجة طلب العميل/, 'مقاييس الاستجابة'], [/زمن الرد على استفسارات/, 'مقاييس الاستجابة'],
  ];
  for (const [text, bin] of answers) await kind.locator('li', { hasText: text }).getByRole('radio', { name: bin }).click();
  await kind.getByRole('button', { name: 'تحقّق' }).click();
  await expect(kind.locator('.kit-items > li.is-ok')).toHaveCount(5);
  await expect(page.locator('.lab-result').last()).toContainText('أنهيت المختبر. النتيجة: 10 / 10');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('erp-course-progress-v1') ?? '{}'));
  expect(saved.labs?.metrics).toMatchObject({ best: 10, max: 10, attempts: 1 });
});

test('لجنة الاختيار: TCO on another period is diagnosed; the lowest TCO is not the cheapest license', async ({ page }) => {
  await open(page, '/labs/selection/');
  const t = task(page, /احسب TCO/);
  await page.locator('#tco-t0').fill('314000'); // the vendor's own total (3 years, no training)
  await page.locator('#tco-t1').fill('365000');
  await page.locator('#tco-t2').fill('340000');
  await t.getByRole('button', { name: 'تحقّق' }).click();
  await expect(t.locator('.kit-diag')).toContainText('الفترة نفسها');
  await t.getByRole('button', { name: /أعد المحاولة/ }).click();
  await page.locator('#tco-t0').fill('440000');
  await t.getByRole('button', { name: 'تحقّق' }).click();
  await expect(t.locator('.kit-field.is-ok')).toHaveCount(3);

  const best = task(page, /أي عرض تختار اللجنة/);
  await best.getByRole('radio', { name: 'المورد أ' }).click();
  await best.getByRole('button', { name: 'تحقّق' }).click();
  await expect(best.locator('.kit-diag')).toContainText('الأرخص ترخيصًا ليس بالضرورة الأقل تكلفة إجمالية');
  await best.getByRole('button', { name: /أعد المحاولة/ }).click();
  await best.getByRole('radio', { name: 'المورد ج' }).click();
  await best.getByRole('button', { name: 'تحقّق' }).click();
  await expect(best.locator('.ex-opt.is-correct')).toContainText('المورد ج');

  // hints cost a point each, and a new case is marked «حالة تدريبية»
  const steps = task(page, /رتّب الخطوات العشر/);
  await steps.getByRole('button', { name: /تلميح 1 من 3/ }).click();
  await expect(steps.locator('.kit-hints li')).toHaveCount(1);
  await page.getByRole('button', { name: 'حالة جديدة' }).click();
  await expect(page.getByText('حالة تدريبية').first()).toBeVisible();
});

test('غرفة التكامل: tap-to-classify works by keyboard and shows the section to review', async ({ page }) => {
  await open(page, '/labs/integration/');
  const t = task(page, /JDBC أم Middleware/);
  const first = t.locator('.kit-items > li').first();
  await first.getByRole('radio').first().focus();
  await page.keyboard.press('Enter');
  for (const li of await t.locator('.kit-items > li').all()) await li.getByRole('radio', { name: /JDBC/ }).click();
  await t.getByRole('button', { name: 'تحقّق' }).click();
  await expect(t.locator('.kit-diag a').first()).toHaveAttribute('href', /\/chapter\/5\/#s-5-24$/);
});
