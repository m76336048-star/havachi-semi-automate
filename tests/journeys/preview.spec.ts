import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

const diagnostics = new WeakMap<Page, { unexpected: string[]; errors: string[] }>();

test.beforeEach(async ({ context, page, baseURL }) => {
  if (!baseURL) throw new Error('Set baseURL to the local fixture preview');
  const origin = new URL(baseURL).origin;
  const unexpected: string[] = [];
  const errors: string[] = [];
  diagnostics.set(page, { unexpected, errors });

  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const assetType = /^(document|stylesheet|script|image|font)$/;
    if (
      url.origin === origin &&
      request.method() === 'GET' &&
      assetType.test(request.resourceType()) &&
      !url.search
    ) {
      await route.continue();
    } else {
      unexpected.push(request.resourceType());
      await route.abort();
    }
  });
  await page.routeWebSocket('**/*', (socket) => {
    unexpected.push('websocket');
    socket.close();
  });
  page.on('pageerror', (error) => errors.push(error.name));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push('console error');
  });

  await page.addInitScript(() => {
    const probe = { deviceRequests: 0, statuses: [] as string[] };
    Object.defineProperty(window, '__previewTestProbe', { value: probe });
    function denied() {
      probe.deviceRequests += 1;
      throw new Error('Unexpected device location request');
    }
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: denied, watchPosition: denied },
    });
    new MutationObserver(() => {
      const status = document.querySelector('[role="status"]')?.textContent?.trim();
      if (status) probe.statuses.push(status);
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });

  await page.goto('/');
  await expect(page.getByRole('textbox', { name: 'نام شهر' })).toBeVisible();
});

test.afterEach(({ page }) => {
  const result = diagnostics.get(page);
  if (!result) return;
  expect.soft(result.unexpected, 'network activity outside local static assets').toEqual([]);
  expect.soft(result.errors, 'browser errors').toEqual([]);
});

type TestProbe = { deviceRequests: number; statuses: string[] };

declare global {
  interface Window {
    __previewTestProbe?: TestProbe;
  }
}

async function readProbe(page: Page): Promise<TestProbe> {
  return page.evaluate(() => {
    const probe = window.__previewTestProbe;
    if (!probe) throw new Error('Missing browser test probe');
    return probe;
  });
}

async function tabTo(page: Page, target: Locator) {
  for (let step = 0; step < 12; step += 1) {
    if (await target.evaluate((node) => node === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

test('T-S01 selects the second city by keyboard and clears the fixture reading', async ({
  page,
  context,
}) => {
  const input = page.getByRole('textbox', { name: 'نام شهر' });
  const startingUrl = page.url();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByText(/پیش‌نمایش آفلاین|داده‌های نمونه/).first()).toBeVisible();

  await input.focus();
  await input.pressSequentially('بهار');
  await page.keyboard.press('Enter');
  const first = page.getByRole('button', { name: /بهار.*همدان/ });
  const second = page.getByRole('button', { name: /بهار.*فارس/ });
  await expect(first).toBeVisible();
  await expect(second).toBeVisible();
  await expect(page.getByText('09:30', { exact: true })).toBeHidden();

  await tabTo(page, second);
  await page.clock.install({ time: new Date('2030-01-01T09:30:00Z') });
  await page.clock.pauseAt(new Date('2030-01-01T09:30:01Z'));
  await page.keyboard.press('Enter');
  const selectedHeading = page.getByRole('heading', { name: /بهار/ });
  await expect(selectedHeading).toBeFocused();
  await expect(page.getByRole('status')).toContainText('در حال بارگذاری دما…');
  await page.clock.runFor(500);
  const card = page.getByRole('region', { name: /بهار/ });
  const reading = card.getByText(/^23\s*°C$/);
  const timestamp = card.getByText('09:30', { exact: true });
  await expect(reading).toBeVisible();
  await expect(timestamp).toBeVisible();
  await expect(selectedHeading).toBeFocused();
  const status = page.getByRole('status');
  await expect
    .poll(async () =>
      (await status.textContent())?.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ''),
    )
    .toMatch(/(?=.*23\s*°C)(?=.*09:30)/s);
  const probe = await readProbe(page);
  expect(probe.statuses).toEqual(expect.arrayContaining(['در حال جستجو…', 'در حال بارگذاری دما…']));
  expect(probe.deviceRequests).toBe(0);
  expect(page.url()).toBe(startingUrl);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);

  const clear = page.getByRole('button', { name: 'پاک کردن' });
  await page.keyboard.press('Tab');
  await expect(clear).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(reading).toBeHidden();
  await expect(timestamp).toBeHidden();

  await page.reload();
  await expect(input).toHaveValue('');
  await expect(timestamp).toBeHidden();
  expect((await readProbe(page)).deviceRequests).toBe(0);
});

test('empty input, no matches and retry are distinct accessible states', async ({ page }) => {
  const input = page.getByRole('textbox', { name: 'نام شهر' });
  const submit = page.getByRole('button', { name: 'جستجو', exact: true });
  const status = page.getByRole('status');
  await submit.click();
  await expect(status).toContainText('نام شهر باید بین ۱ تا ۱۰۰ نویسه باشد.');
  await expect(input).toBeEditable();

  await input.fill('شهرِ آزمون ناموجود');
  await submit.click();
  await expect(status).toContainText('شهری پیدا نشد.');
  await expect(input).toBeEditable();
  await expect(page.getByRole('button', { name: 'تلاش دوباره' })).toBeHidden();

  await input.fill('خطا');
  await submit.click();
  const retry = page.getByRole('button', { name: 'تلاش دوباره' });
  await expect(retry).toBeVisible();
  await expect(status).toContainText('جستجو انجام نشد.');
  await expect(page.getByText('Simulated fixture search failure')).toBeHidden();
  await retry.press('Enter');
  await expect(page.getByRole('button', { name: /تهران/ })).toBeVisible();
  await expect(retry).toBeHidden();
  expect((await readProbe(page)).deviceRequests).toBe(0);
});

test('editing the query discards pending results and obsolete retry actions', async ({ page }) => {
  await page.clock.install({ time: new Date('2030-01-01T09:30:00Z') });
  await page.clock.pauseAt(new Date('2030-01-01T09:30:01Z'));
  const input = page.getByRole('textbox', { name: 'نام شهر' });
  const status = page.getByRole('status');
  const oldResults = page.getByRole('button', { name: /بهار.*(?:همدان|فارس)/ });
  const retry = page.getByRole('button', { name: 'تلاش دوباره' });

  await input.fill('بهار');
  await input.press('Enter');
  await expect(status).toContainText('در حال جستجو…');
  await input.fill('شیراز');
  await page.clock.runFor(500);
  await expect(oldResults).toHaveCount(0);
  await expect(status).not.toContainText('در حال جستجو…');
  await expect(input).toHaveValue('شیراز');

  await input.fill('خطا');
  await input.press('Enter');
  await page.clock.runFor(500);
  await expect(retry).toBeVisible();
  await input.fill('شیراز');
  await page.clock.runFor(500);
  await expect(retry).toBeHidden();
  await expect(status).not.toContainText('جستجو انجام نشد.');

  await input.press('Enter');
  await page.clock.runFor(500);
  await expect(page.getByRole('button', { name: /شیراز.*فارس/ })).toBeVisible();
  await expect(oldResults).toHaveCount(0);
  await expect(retry).toBeHidden();
});

test('the RTL journey fits a 320px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const input = page.getByRole('textbox', { name: 'نام شهر' });
  await input.fill('شیراز');
  await input.press('Enter');
  await page.getByRole('button', { name: /شیراز.*فارس/ }).click();
  const card = page.getByRole('region', { name: /شیراز/ });
  await expect(card.getByText(/^24\s*°C$/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'پاک کردن' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await readProbe(page)).deviceRequests).toBe(0);
});
