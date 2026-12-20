import type { Page } from '@playwright/test';

// 하이드레이션 전에 입력·클릭하면 React 상태가 비어 있거나 네이티브 폼 제출이 일어난다
export async function waitForHydration(page: Page, selector = 'main'): Promise<void> {
  await page.waitForFunction((target) => {
    const element = document.querySelector(target);
    return element !== null && Object.keys(element).some((key) => key.startsWith('__reactFiber'));
  }, selector);
}
