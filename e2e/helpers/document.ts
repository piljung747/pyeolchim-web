import { expect, type Page } from '@playwright/test';

// 새로고침이나 전체 이동이 있었으면 이 표시가 사라진다
export async function markDocument(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.assign(window, { e2eSameDocument: true });
  });
}

export async function expectSameDocument(page: Page): Promise<void> {
  expect(await page.evaluate(() => 'e2eSameDocument' in window), '처음 연 문서 그대로다').toBe(true);
}
