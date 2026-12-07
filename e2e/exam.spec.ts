import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => document.querySelectorAll('astro-island[ssr]').length === 0);
}

async function startPractice(page: Page, parts: string[], set = 'الفصول 1–3') {
  await open(page, '/exam/');
  await page.getByRole('radio', { name: new RegExp(set) }).click();
  // keep only the requested parts, in content order, without shuffling
  for (const label of ['الاختيار من متعدد', 'صح أو خطأ', 'التوصيل', 'أسئلة السيناريو', 'أسئلة الفهم والتحليل']) {
    if (!parts.includes(label)) await page.getByRole('button', { name: new RegExp(label) }).click();
  }
  await page.getByLabel('خلط ترتيب الأسئلة والخيارات').uncheck();
  await page.getByRole('button', { name: /^ابدأ/ }).click();
}

test('no answer or explanation is in the page before answering', async ({ page }) => {
  await open(page, '/exam/');
  const html = await page.content();
  expect(html).not.toContain('وليس إعداد الخطط الزمنية فقط');
  expect(html).not.toContain('سبب خطأ كل خيار');
});

test('practice MCQ: feedback, reason for the wrong choice, and a section link appear only after answering', async ({ page }) => {
  await startPractice(page, ['الاختيار من متعدد']);
  await expect(page.locator('.ex-fb')).toHaveCount(0);
  await page.getByRole('radio', { name: /إعداد الخطط الزمنية للمشروعات/ }).click();
  const fb = page.locator('.ex-fb');
  await expect(fb).toContainText('إجابة خاطئة؛ الصحيحة: (ب)');
  await expect(fb).toContainText('لماذا (أ) خاطئة؟');
  await expect(fb.getByRole('link', { name: /راجع القسم 1.2/ })).toHaveAttribute('href', /\/chapter\/1\/#s-1-2$/);
  // answer is locked
  await expect(page.getByRole('radio', { name: /تنسيق استخدام موارد/ })).toBeDisabled();
});

test('matching group (أ) by tapping, fully correct', async ({ page }) => {
  await startPractice(page, ['التوصيل']);
  const pairs: [string, string][] = [['1', 'ب'], ['2', 'د'], ['3', 'أ'], ['4', 'و'], ['5', 'ج'], ['6', 'هـ'], ['7', 'ح'], ['8', 'ز']];
  for (const [n, l] of pairs) {
    await page.getByRole('button', { name: new RegExp(`^التعريف ${l}`) }).click();
    await page.locator('.mq-slot').filter({ has: page.locator('.mq-n', { hasText: new RegExp(`^${n}$`) }) }).locator('.mq-target').click();
  }
  await page.getByRole('button', { name: 'تحقّق من التوصيل' }).click();
  await expect(page.locator('.ex-fb')).toContainText('8 من 8 صحيحة');
});

test('matching by keyboard only (Enter to pick a definition, Enter to place it)', async ({ page }) => {
  await startPractice(page, ['التوصيل']);
  await page.getByRole('button', { name: /^التعريف ب/ }).focus();
  await page.keyboard.press('Enter');                    // pick definition ب
  const slot1 = page.locator('.mq-slot').first().locator('.mq-target');
  await slot1.focus();
  await page.keyboard.press('Enter');                    // place it on term 1
  await expect(slot1).toContainText('ب');
});

test('scenario: model answer needs a written answer first; rubric ticks score', async ({ page }) => {
  await startPractice(page, ['أسئلة السيناريو']);
  const reveal = page.getByRole('button', { name: /اكشف نموذج الإجابة/ });
  await expect(reveal).toBeDisabled();
  await page.locator('.ex-write textarea').fill('الطلب يقترب من التخصيص الكامل ويعقّد الترقيات.');
  await reveal.click();
  await expect(page.getByRole('heading', { name: 'نموذج إجابة' })).toBeVisible();
  await page.locator('.ex-rubric input').first().check();
  await expect(page.getByText(/درجتك الذاتية: 1 من/)).toBeVisible();
});

test('simulation: timer, no feedback until the end, results by part and chapter with review topics', async ({ page }) => {
  await open(page, '/exam/');
  await page.getByRole('radio', { name: /محاكاة اختبار/ }).click();
  await page.getByRole('radio', { name: /الفصول 1–3/ }).click();
  for (const label of ['التوصيل', 'أسئلة السيناريو', 'أسئلة الفهم والتحليل']) await page.getByRole('button', { name: new RegExp(label) }).click();
  await page.getByRole('button', { name: /^ابدأ/ }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.locator('.ex-opt').first().click();
  await expect(page.locator('.ex-fb')).toHaveCount(0);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'إنهاء الاختبار' }).click();
  await expect(page.getByRole('heading', { name: /النتيجة: \d+ من 45/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'حسب الفصل' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'موضوعات تحتاج مراجعة' })).toBeVisible();
  // saved to progress
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('erp-course-progress-v1') ?? '{}'));
  expect(saved.exams?.length).toBe(1);
});

test('chapters 4–6: the filter picks 96_exam_4_6 questions; the key arrives only after answering', async ({ page }) => {
  const keyRequests: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/keys/')) keyRequests.push(r.url()); });
  await open(page, '/exam/');
  expect(await page.content()).not.toContain('بل تختار نظامًا» ستعتمد عليه، وتختار جهة');
  await expect(page.getByRole('radio', { name: /الفصول 4–6/ })).toContainText('45');
  await expect(page.getByRole('radio', { name: /الشامل/ })).toContainText('106');
  await startPractice(page, ['الاختيار من متعدد'], 'الفصول 4–6');
  await expect(page.locator('.ex-q')).toContainText('تتبنى مؤسسة نظام ERP');
  expect(keyRequests).toHaveLength(0);
  await page.getByRole('radio', { name: /اختيار نظام تعتمد عليه/ }).click();
  const fb = page.locator('.ex-fb');
  await expect(fb).toContainText('إجابة صحيحة');
  await expect(fb.getByRole('link', { name: /راجع القسم 4.1/ })).toHaveAttribute('href', /\/chapter\/4\/#s-4-1$/);
  expect(keyRequests).toHaveLength(1);
});

test('chapters 4–6 scenario: weighted marks (1.5 and 0.5) in the self-score', async ({ page }) => {
  await startPractice(page, ['أسئلة السيناريو'], 'الفصول 4–6');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: /التالي/ }).click();
  await page.locator('textarea').fill('Middleware بين المتجر وERP، وWAN لمركز التوزيع، وإكسترانت لشركة الشحن.');
  await page.getByRole('button', { name: /اكشف نموذج الإجابة/ }).click();
  await page.locator('.ex-rubric input').first().check();
  await expect(page.getByText('درجتك الذاتية: 1.5 من 5')).toBeVisible();
});

test('flashcards work with the keyboard only', async ({ page }) => {
  await open(page, '/flashcards/');
  const card = page.locator('.fc-card');
  await card.focus();
  await page.keyboard.press('Space');
  await expect(card).toHaveClass(/is-flipped/);
  await page.keyboard.press('2'); // «أراجعها» → moves to next card
  await expect(page.locator('.fc-pos')).toContainText(/البطاقة 2 من [0-9]+/);
  await page.getByRole('button', { name: /التي أراجعها فقط/ }).click();
  await expect(page.locator('.fc-pos')).toContainText('البطاقة 1 من 1');
});

test('shuffled options are lettered أ، ب، ج، د in display order, and feedback names the displayed letter', async ({ page }) => {
  await open(page, '/exam/');
  for (const label of ['صح أو خطأ', 'التوصيل', 'أسئلة السيناريو', 'أسئلة الفهم والتحليل']) await page.getByRole('button', { name: new RegExp(label) }).click();
  await page.getByRole('button', { name: /^ابدأ/ }).click();
  for (let i = 0; i < 5; i++) {
    const letters = await page.locator('.ex-opt .ex-letter').allTextContents();
    expect(letters).toEqual(['أ', 'ب', 'ج', 'د']);
    await page.locator('.ex-opt').first().click();
    const fb = page.locator('.ex-fb');
    await expect(fb).toBeVisible();
    const correctLetter = await page.locator('.ex-opt.is-correct .ex-letter').textContent();
    const verdict = await fb.locator('.ex-verdict').textContent();
    if (verdict!.includes('خاطئة')) expect(verdict).toContain(`الصحيحة: (${correctLetter})`);
    await expect(fb).toContainText(`لماذا (${correctLetter}) صحيحة؟`);
    await page.getByRole('button', { name: /التالي/ }).click();
  }
});

test('answer keys are fetched one question at a time, only after answering', async ({ page }) => {
  const keyRequests: string[] = [];
  const scripts: Promise<string>[] = [];
  page.on('request', (r) => { if (r.url().includes('/keys/')) keyRequests.push(r.url()); });
  page.on('response', (r) => { if (/\.m?js(\?|$)/.test(r.url())) scripts.push(r.text().catch(() => '')); });
  await startPractice(page, ['الاختيار من متعدد']);
  await page.waitForTimeout(500);
  expect(keyRequests).toHaveLength(0);
  await page.locator('.ex-opt').first().click();
  await expect(page.locator('.ex-fb')).toBeVisible();
  expect(keyRequests).toHaveLength(1);
  expect(keyRequests[0]).toMatch(/\/keys\/[0-9a-f]{24}\.json$/);
  // no script loaded by the page carries the key (a phrase from the first explanation)
  for (const body of await Promise.all(scripts)) expect(body).not.toContain('لا تعني إعداد الخطط فقط');
});
