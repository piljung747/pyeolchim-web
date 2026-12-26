import type { Page } from '@playwright/test';

export interface ToastHist {
  messageList: string[];
  shownDtm: number;
}

// 토스트는 3초 뒤에 닫혀 하나씩 기다리면 놓치거나 겹친 것을 모른다. 다음에 여는 문서부터 적으므로 화면을 열기 전에 부른다
export async function collectToastHist(page: Page): Promise<() => Promise<ToastHist[]>> {
  await page.addInitScript(() => {
    const toastHistList: { messageList: string[]; shownDtm: number }[] = [];
    let previousKey = '[]';
    new MutationObserver(() => {
      const messageList = [...document.querySelectorAll('[data-toast-viewport] li')].map(
        (element) => element.textContent ?? ''
      );
      const key = JSON.stringify(messageList);
      if (key === previousKey) return;
      previousKey = key;
      if (messageList.length > 0) toastHistList.push({ messageList, shownDtm: Date.now() });
    }).observe(document, { childList: true, subtree: true, characterData: true });
    Object.assign(window, { e2eToastHistList: toastHistList });
  });
  return () =>
    page.evaluate(() => (window as unknown as { e2eToastHistList: ToastHist[] }).e2eToastHistList);
}
