import type { Response } from '@playwright/test';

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
