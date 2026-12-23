import type { Page } from '@playwright/test';

const KAKAO_SDK_URI_GLOB = '**/kakao_js_sdk/**';

// 키를 넣은 환경에서는 실제 SDK 가 공유 창을 열거나 시험이 심은 대역을 덮어쓴다. 키가 없으면 스크립트를 부르지 않아 끊을 요청도 없다
export async function abortKakaoSdk(page: Page): Promise<() => boolean> {
  let isAborted = false;
  await page.route(KAKAO_SDK_URI_GLOB, (route) => {
    isAborted = true;
    return route.abort('failed');
  });
  return () => isAborted;
}
