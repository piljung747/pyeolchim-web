import type { Response } from '@playwright/test';

export const BACKEND_SKIP_REASON = '페어 백엔드 필요 (E2E_BACKEND=live 아님)';

export function isBackendLive(): boolean {
  return process.env.E2E_BACKEND === 'live';
}

export function isPost(response: Response, path: string): boolean {
  return response.request().method() === 'POST' && new URL(response.url()).pathname === path;
}
