import { expect, type Page, type Response, type TestInfo } from '@playwright/test';

import { isPost } from './backend';
import { submitFakeSocialProvider } from './fake-social-provider';
import { waitForHydration } from './hydration';
import { readVerificationMail } from './mailpit';

const API_PATH = {
  ISSUE: '/v1/auth/email-verifications',
  CONFIRM: '/v1/auth/email-verifications/confirm',
  SIGNUP: '/v1/auth/signup',
  LOGIN: '/v1/auth/login',
  LOGOUT: '/v1/auth/logout',
  KAKAO_AUTHORIZATION: '/v1/auth/social/kakao/authorization',
  KAKAO_LOGIN: '/v1/auth/social/kakao/login',
  SOCIAL_SIGNUP: '/v1/auth/social/signup',
} as const;

const SOCIAL_SIGNUP_REQUIRED_CODE = '100014';

export interface E2eAccount {
  email: string;
  password: string;
  nickname: string;
}

// 병렬 워커가 같은 주소를 쓰면 다시 받기 제한·오입력 횟수·로그인 잠금이 서로 섞인다
export function buildTestEmail(testInfo: TestInfo): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `e2e-${testInfo.workerIndex}-${Date.now()}-${random}@pyeolchim.local`;
}

export function buildTestAccount(testInfo: TestInfo): E2eAccount {
  return { email: buildTestEmail(testInfo), password: 'e2e-pass-1', nickname: '이투이' };
}

// 같은 주소로 온 다음 인증 메일을 읽을 때 이 메일을 건너뛰도록 가입 메일의 ID 를 돌려준다
export async function signupWithEmailThroughScreen(page: Page, account: E2eAccount): Promise<string> {
  await page.goto('/signup');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(account.email);
  const issueResponse = page.waitForResponse((response) => isPost(response, API_PATH.ISSUE));
  await page.getByRole('button', { name: '인증번호 받기', exact: true }).click();
  expect((await issueResponse).status()).toBe(200);
  const { messageId, verificationCode } = await readVerificationMail(account.email);
  await page.getByLabel('인증번호 6자리').fill(verificationCode);
  const confirmResponse = page.waitForResponse((response) => isPost(response, API_PATH.CONFIRM));
  await page.getByRole('button', { name: '확인', exact: true }).click();
  expect((await confirmResponse).status()).toBe(200);
  await page.getByLabel('비밀번호', { exact: true }).fill(account.password);
  await page.getByLabel('닉네임', { exact: true }).fill(account.nickname);
  await page.getByRole('checkbox', { name: '전체 동의' }).click();
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  expect((await signupResponse).status()).toBe(200);
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
  return messageId;
}

export async function socialSignupWithKakaoThroughScreen(page: Page, email: string, testInfo: TestInfo): Promise<void> {
  await page.goto('/login');
  await waitForHydration(page);
  const authorizationResponse = page.waitForResponse((response) => isPost(response, API_PATH.KAKAO_AUTHORIZATION));
  await page.getByRole('button', { name: '카카오 로그인', exact: true }).click();
  expect((await authorizationResponse).status()).toBe(200);
  const loginResponse = page.waitForResponse((response) => isPost(response, API_PATH.KAKAO_LOGIN));
  await submitFakeSocialProvider(page, 'approve', {
    providerUserId: `e2e-social-${testInfo.workerIndex}-${Date.now()}`,
    email,
    name: '소셜이투이',
  });
  expect(((await (await loginResponse).json()) as { code: string }).code).toBe(SOCIAL_SIGNUP_REQUIRED_CODE);
  await expect(page).toHaveURL((url) => url.pathname === '/signup' && url.searchParams.get('variant') === 'social');
  await waitForHydration(page);
  await page.getByRole('checkbox', { name: '전체 동의' }).click();
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SOCIAL_SIGNUP));
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  expect((await signupResponse).status()).toBe(200);
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
}

export async function logoutThroughScreen(page: Page): Promise<void> {
  const logoutResponse = page.waitForResponse((response) => isPost(response, API_PATH.LOGOUT));
  await page.getByRole('banner').getByRole('button', { name: / 님$/ }).click();
  await page.getByRole('menuitem', { name: '로그아웃' }).click();
  expect((await logoutResponse).status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
}

export async function loginThroughScreen(page: Page, credentials: { email: string; password: string }): Promise<Response> {
  await page.goto('/login');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(credentials.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(credentials.password);
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  return responsePromise;
}
