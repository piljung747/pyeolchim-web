import type { Page, Response } from '@playwright/test';

export const BACKEND_SKIP_REASON = '페어 백엔드 필요 (E2E_BACKEND=live 아님)';

export interface ApiResponse<T> {
  code: string;
  data: T;
}

export const CSRF_HEADERS = { 'X-Requested-With': 'XMLHttpRequest' } as const;

export const buildHeaders = (accessToken: string) => ({ ...CSRF_HEADERS, Authorization: `Bearer ${accessToken}` });

export function isBackendLive(): boolean {
  return process.env.E2E_BACKEND === 'live';
}

export function isPost(response: Response, path: string): boolean {
  return response.request().method() === 'POST' && new URL(response.url()).pathname === path;
}

// 지난해 일시나 표지 주소처럼 실서버로 만들 수 없는 칸만 바꾸고 나머지는 받은 응답 그대로 둔다
export async function replaceGetData<T>(page: Page, path: string, replace: (data: T) => T): Promise<void> {
  await page.route(
    (url) => url.pathname === path,
    async (route) => {
      if (route.request().method() !== 'GET') return route.fallback();
      const response = await route.fetch();
      if (!response.ok()) return route.fulfill({ response });
      const body = (await response.json()) as ApiResponse<T>;
      await route.fulfill({ response, json: { ...body, data: replace(body.data) } });
    }
  );
}
