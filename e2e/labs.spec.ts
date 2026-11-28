import { expect, test, type Page } from '@playwright/test';

/** Navigate and wait until every React island has hydrated (Astro drops the `ssr` attribute). */
async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

test('MRP lab: defaults match 2.18, edits recompute, digits stay Western', async ({ page }) => {
  await open(page, '/labs/mrp/');
  await expect(page.getByText('القيم الافتراضية مطابقة للقسم 2.18')).toBeVisible();
  const field = page.locator('#oh-HD-101');
  await expect(field).toHaveValue('30');
  // planned orders, week 2: handles 20
  const w2 = page.locator('section', { has: page.getByRole('heading', { name: /للأسبوع الثاني/ }) });
  await expect(w2.getByRole('row', { name: /HD-101/ })).toContainText('20');
  await page.getByRole('button', { name: /رصيد المقابض/ }).click();
  await expect(w2.getByRole('row', { name: /HD-101/ })).toContainText('30');
  await expect(page.getByText('غيّرت القيم')).toBeVisible();
  // Arabic-Indic digits are accepted and normalised
  await field.fill('٣٠');
  await expect(w2.getByRole('row', { name: /HD-101/ })).toContainText('20');
});

test('MRP II lab: 4,645 + 810 = 5,455 and the four alternatives', async ({ page }) => {
  await open(page, '/labs/mrp2/');
  await expect(page.locator('.financing')).toContainText('4,645 + 810 = 5,455');
  await page.getByRole('radio', { name: /تأجيل 3 مكاتب/ }).click();
  await expect(page.locator('.alt-out')).toContainText('عدم تحمل تكلفة إضافية');
  await expect(page.locator('.alt-out')).toContainText('يتأخر 3 مكاتب');
  // number agreement in computed text (REDESIGN 1.3)
  await expect(page.locator('#m2c2')).toContainText('15 مكتبًا');
  await expect(page.locator('.financing')).toContainText('ريالًا');
  await page.getByRole('radio', { name: /Subcontracting/ }).click();
  await expect(page.locator('.alt-out')).toContainText('لا رقم في المقرر');
  await page.getByRole('radio', { name: /Overtime/ }).click();
  await expect(page.locator('.alt-out')).toContainText('810');
});

test('ERP event: all seven departments light up; silo comparison', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/labs/erp-event/');
  await page.getByRole('button', { name: /اعتماد أمر البيع/ }).click();
  await expect(page.locator('.dept.is-on')).toHaveCount(7);
  await expect(page.getByText('لكن التكامل ما زال يتركز داخل المصنع')).toBeVisible();
  await page.getByRole('button', { name: /بيئة الصوامع/ }).click();
  await expect(page.getByText('تكرار البيانات، وتأخر التحديث')).toBeVisible();
});

test('ERP II: alternate supplier costs 1,410 − 1,350 = 60; customer portal has 7 statuses', async ({ page }) => {
  await open(page, '/labs/erp2/');
  await page.getByRole('radio', { name: /المورد البديل/ }).click();
  await expect(page.getByText('1,410 − 1,350 = 60')).toBeVisible();
  await page.getByRole('tab', { name: 'بوابة العملاء' }).click();
  await expect(page.locator('.stepper li')).toHaveCount(7);
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: /تقدّم الطلب/ }).click();
  await expect(page.getByText('ما يراه العميل الآن: تم التسليم')).toBeVisible();
});

test('transition matcher: high failure cost and no capacity for big bang → Parallel', async ({ page }) => {
  await open(page, '/labs/transition/');
  const answer = async (q: RegExp, yes: boolean) =>
    page.locator('.q', { hasText: q }).getByRole('radio', { name: yes ? 'نعم' : 'لا' }).click();
  await answer(/أكثر من فرع/, false);
  await answer(/خسائر فشل/, true);
  await answer(/أدنى قدر من الإرباك/, false);
  await answer(/الموعد ضيق/, false);
  await answer(/اختبارات قوية/, false);
  await answer(/نظامين معًا/, true);
  await expect(page.getByRole('heading', { name: /الطريقة المقترحة: المقاربة المتوازية/ })).toBeVisible();
});

test('PM triangle: raising scope unbalances it and quotes 3.32', async ({ page }) => {
  await open(page, '/labs/triangle/');
  const scope = page.locator('#pm-scope');
  await scope.focus();
  await page.keyboard.press('ArrowRight'); // in RTL the arrow direction may vary; set the value directly too
  await scope.fill('5');
  await expect(page.locator('.pm-svg')).toHaveClass(/is-bad/);
  await expect(page.getByText('زيادة النطاق: إذا أضفنا وظائف جديدة')).toBeVisible();
  await page.getByRole('button', { name: 'بزيادة الوقت' }).click();
  await expect(page.locator('.pm-svg')).toHaveClass(/is-ok/);
});
