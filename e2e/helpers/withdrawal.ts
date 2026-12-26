import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import { requestByApi, type ClubTestAccount } from './club';

export const WITHDRAWAL_API_PATH = '/v1/accounts/me/withdrawal';

// 탈퇴하면 그 계정의 모든 세션이 끝나므로 다른 컨텍스트에 열어 둔 화면도 다음 요청부터 401 을 받는다
export async function withdrawAccountByApi(apiPage: Page, testAccount: ClubTestAccount): Promise<void> {
  await requestByApi(apiPage, testAccount, 'POST', WITHDRAWAL_API_PATH, { withdrawReqId: randomUUID() });
}
