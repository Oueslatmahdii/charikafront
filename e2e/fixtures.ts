/**
 * Every test is a different visitor: it gets its own client IP (sent as
 * X-Forwarded-For, forwarded by our server to the API), so the backend's
 * per-IP rate limits (e.g. 10 registrations / 10 min) apply per test, like
 * they would per real user — not to the whole suite at once.
 */
import { test as base } from "@playwright/test";

export * from "@playwright/test";

function randomIp(): string {
  const n = () => Math.floor(Math.random() * 254) + 1;
  return `10.${n()}.${n()}.${n()}`;
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.setExtraHTTPHeaders({ "X-Forwarded-For": randomIp() });
    await provide(page);
  },
});
