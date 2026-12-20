import { randomUUID } from 'node:crypto';

import { expect, type Page, type TestInfo } from '@playwright/test';

import { buildTestAccount, signupWithEmailThroughScreen, type E2eAccount } from './account';
import { isPost } from './backend';

const API_PATH = {
  SIGNUP: '/v1/auth/signup',
  LOGIN: '/v1/auth/login',
  CLUBS: '/v1/clubs',
} as const;

export interface ClubTestAccount {
  account: E2eAccount;
  apiOrigin: string;
}

interface ApiEnvelope<T> {
  code: string;
  data: T;
}

// 모임 참여 수는 계정마다 따로 세므로 테스트마다 새 계정을 만든다. API 주소는 화면이 실제로 부른 가입 응답에서 읽는다
export async function signupClubTestAccountThroughScreen(page: Page, testInfo: TestInfo): Promise<ClubTestAccount> {
  const account = buildTestAccount(testInfo);
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await signupWithEmailThroughScreen(page, account);
  return { account, apiOrigin: new URL((await signupResponse).url()).origin };
}

async function loginByApi(page: Page, testAccount: ClubTestAccount): Promise<string> {
  const response = await page.request.post(`${testAccount.apiOrigin}${API_PATH.LOGIN}`, {
    data: { email: testAccount.account.email, password: testAccount.account.password },
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  expect(response.status()).toBe(200);
  return ((await response.json()) as ApiEnvelope<{ accessToken: string }>).data.accessToken;
}

// 참여 수 상한을 화면으로 채우면 테스트 하나가 모임 열 개를 만드는 시간을 쓴다. 상한 판정만 보려고 만들기 API 를 직접 부른다
export async function registerClubsByApi(page: Page, testAccount: ClubTestAccount, count: number): Promise<void> {
  const accessToken = await loginByApi(page, testAccount);
  for (let index = 1; index <= count; index += 1) {
    const response = await page.request.post(`${testAccount.apiOrigin}${API_PATH.CLUBS}`, {
      data: {
        clubRegisterReqId: randomUUID(),
        visibility: 'PRIVATE',
        clubName: `이투이 모임 ${index}`,
        introduction: null,
        meetingMethod: 'OFFLINE',
        sidoName: null,
        sigunguName: null,
        maxMemberCount: 20,
        joinApprovalEnabled: false,
        joinQuestion: null,
        chatEnabled: false,
        openChatUri: null,
        regularSchedule: null,
        representativeImage: { defaultImageId: 1, fileId: null },
        coverImage: { defaultImageId: 1, fileId: null },
      },
      headers: { 'X-Requested-With': 'XMLHttpRequest', Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status(), `모임 ${index} 만들기 응답`).toBe(200);
  }
}
