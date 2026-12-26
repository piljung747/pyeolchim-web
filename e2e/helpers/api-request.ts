import type { Page } from '@playwright/test';

// 화면을 열기 전에 불러야 첫 요청부터 잡힌다
export function recordApiPaths(page: Page): string[] {
  const apiPathList: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() !== 'OPTIONS' && pathname.startsWith('/v1/')) apiPathList.push(pathname);
  });
  return apiPathList;
}
