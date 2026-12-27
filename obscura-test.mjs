import { chromium, expect, test as base } from '@playwright/test';
import { getObscuraInfo } from './playwright.obscura.mjs';

// QUAN TRỌNG: `use.connectOptions` của Playwright Test dùng browserType.connect() —
// bị treo vô hạn khi bắt tay CDP với Obscura. Fixture bên dưới dùng connectOverCDP().
// Test mới: import { test, expect } từ "./obscura-test.mjs"
// (hoặc "../obscura-test.mjs" trong tests/), KHÔNG import trực tiếp từ "@playwright/test".
export const test = base.extend({
  browser: [
    async ({}, use) => {
      const { wsEndpoint } = await getObscuraInfo();
      const browser = await chromium.connectOverCDP(wsEndpoint, { timeout: 30_000 });
      await use(browser);
      await browser.close().catch(() => {});
    },
    { scope: 'worker', timeout: 0 },
  ],
  context: [
    async ({ browser }, use) => {
      const { httpPort } = await getObscuraInfo();
      // baseURL là tuỳ chọn client-side của Playwright (không gọi CDP) — an toàn với Obscura.
      const context = await browser.newContext({ baseURL: `http://127.0.0.1:${httpPort}/` });
      await use(context);
      await context.close().catch(() => {});
    },
    { scope: 'test' },
  ],
});

export { expect };

/** URL tuyệt đối tới site đang test, ví dụ: await siteUrl('/info.html'). */
export async function siteUrl(p = '/') {
  const { httpPort } = await getObscuraInfo();
  return `http://127.0.0.1:${httpPort}${p}`;
}
