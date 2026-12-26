import { expect, type Page, type Response, type TestInfo } from '@playwright/test';

import { markPartUnjudged } from './annotation';
import { isPost } from './backend';
import { submitFakeSocialProvider } from './fake-social-provider';
import { expectServiceIntroduction } from './first-screen';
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
const SHORT_ACCESS_TTL_SECONDS = 60;
const REQUIRED_AGREEMENT_COUNT = 3;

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

// 세션을 받은 헤더만 프로필을 그린다. 768 미만은 프로필이 숨으므로 그 폭에서는 부르지 않는다
export async function expectLoggedIn(page: Page, nickname?: string): Promise<void> {
  const profile = page.getByRole('banner').getByRole('button', {
    name: nickname === undefined ? / 님$/ : `${nickname} 님`,
    exact: true,
  });
  await expect(profile).toBeVisible();
}

export interface SignupAgreementOptions {
  isEmailNotificationAgreed?: boolean;
}

async function agreeSignupTerms(page: Page, isEmailNotificationAgreed: boolean): Promise<void> {
  if (isEmailNotificationAgreed) return page.getByRole('checkbox', { name: '전체 동의' }).click();
  const requiredAgreements = page.getByRole('checkbox', { name: /^\[필수\]/ });
  await expect(requiredAgreements).toHaveCount(REQUIRED_AGREEMENT_COUNT);
  for (const agreement of await requiredAgreements.all()) await agreement.click();
  await expect(page.getByRole('checkbox', { name: '[선택] 이메일로 알림 받기', exact: true })).not.toBeChecked();
}

// 같은 주소로 온 다음 인증 메일을 읽을 때 이 메일을 건너뛰도록 가입 메일의 ID 를 돌려준다
export async function signupWithEmailThroughScreen(
  page: Page,
  account: E2eAccount,
  { isEmailNotificationAgreed = true }: SignupAgreementOptions = {}
): Promise<string> {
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
  await agreeSignupTerms(page, isEmailNotificationAgreed);
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  expect((await signupResponse).status()).toBe(200);
  await expectLoggedIn(page);
  return messageId;
}

export async function socialSignupWithKakaoThroughScreen(
  page: Page,
  email: string,
  testInfo: TestInfo,
  {
    providerUserId = `e2e-social-${testInfo.workerIndex}-${Date.now()}`,
    isEmailNotificationAgreed = true,
  }: SignupAgreementOptions & { providerUserId?: string } = {}
): Promise<void> {
  await page.goto('/login');
  await waitForHydration(page);
  const authorizationResponse = page.waitForResponse((response) => isPost(response, API_PATH.KAKAO_AUTHORIZATION));
  await page.getByRole('button', { name: '카카오 로그인', exact: true }).click();
  expect((await authorizationResponse).status()).toBe(200);
  const loginResponse = page.waitForResponse((response) => isPost(response, API_PATH.KAKAO_LOGIN));
  await submitFakeSocialProvider(page, 'approve', {
    providerUserId,
    email,
    name: '소셜이투이',
  });
  expect(((await (await loginResponse).json()) as { code: string }).code).toBe(SOCIAL_SIGNUP_REQUIRED_CODE);
  await expect(page).toHaveURL((url) => url.pathname === '/signup' && url.searchParams.get('variant') === 'social');
  await waitForHydration(page);
  await agreeSignupTerms(page, isEmailNotificationAgreed);
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SOCIAL_SIGNUP));
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  expect((await signupResponse).status()).toBe(200);
  await expectLoggedIn(page);
}

// 보호 화면이 아니면 로그아웃해도 그 화면에 남으므로 이동은 부르는 쪽이 본다
export async function submitLogout(page: Page): Promise<void> {
  const logoutResponse = page.waitForResponse((response) => isPost(response, API_PATH.LOGOUT));
  await page.getByRole('banner').getByRole('button', { name: / 님$/ }).click();
  await page.getByRole('menuitem', { name: '로그아웃' }).click();
  expect((await logoutResponse).status()).toBe(200);
}

export async function logoutThroughScreen(page: Page): Promise<void> {
  await submitLogout(page);
  await expectServiceIntroduction(page);
}

// 로그아웃한 자리에서 다시 로그인하는 시험이 문서를 새로 열지 않게 헤더의 링크로 간다
export async function openLoginThroughHeader(page: Page): Promise<void> {
  await page.getByRole('banner').getByRole('link', { name: '로그인', exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await expect(page.getByLabel('비밀번호', { exact: true })).toBeVisible();
}

// 문서를 새로 열면 안 되는 시험이 쓴다
export async function submitLogin(page: Page, credentials: { email: string; password: string }): Promise<Response> {
  await page.getByLabel('이메일', { exact: true }).fill(credentials.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(credentials.password);
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  return responsePromise;
}

export async function loginThroughScreen(page: Page, credentials: { email: string; password: string }): Promise<Response> {
  await page.goto('/login');
  await waitForHydration(page);
  return submitLogin(page, credentials);
}

// 짧은 액세스 TTL 로 띄운 백엔드에서만 만료를 기다릴 수 있다. 긴 TTL 이면 0 을 돌려주고 그 구간을 미판정으로 표시한다
export async function readAccessExpiryWaitMs(testInfo: TestInfo, login: Response): Promise<number> {
  const { data } = (await login.json()) as { data: { accessExpiresInSeconds: number } };
  if (data.accessExpiresInSeconds <= SHORT_ACCESS_TTL_SECONDS) return (data.accessExpiresInSeconds + 2) * 1000;
  markPartUnjudged(testInfo, `액세스 TTL 이 길어 만료 대기 구간 미판정 (accessExpiresInSeconds=${data.accessExpiresInSeconds})`);
  return 0;
}

// 기다리지 못하는 긴 TTL 이면 전체 이동이나 새로고침이 메모리 토큰을 잃는 경우만 본다
export async function waitForAccessExpired(page: Page, testInfo: TestInfo, login: Response): Promise<void> {
  await page.waitForTimeout(await readAccessExpiryWaitMs(testInfo, login));
}
