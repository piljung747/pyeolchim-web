import { expect, type Page, type Response, type TestInfo } from '@playwright/test';

import { readVerificationCode } from './mailpit';

export interface E2eAccount {
  email: string;
  password: string;
  nickname: string;
}

export const SEED_SKIP_REASON = '시드 계정 없음 (E2E_USER_EMAIL · E2E_USER_PASSWORD 미설정)';

export function isBackendLive(): boolean {
  return process.env.E2E_BACKEND === 'live';
}

export function readSeedAccount(): { email: string; password: string } | null {
  const email = process.env.E2E_USER_EMAIL;
  const password = process.env.E2E_USER_PASSWORD;
  return email && password ? { email, password } : null;
}

// 병렬 워커가 같은 주소를 쓰면 다시 받기 제한·오입력 횟수가 서로 섞인다
export function buildTestEmail(testInfo: TestInfo): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `e2e-${testInfo.workerIndex}-${Date.now()}-${random}@pyeolchim.local`;
}

export function buildTestAccount(testInfo: TestInfo): E2eAccount {
  return { email: buildTestEmail(testInfo), password: 'e2e-pass-1', nickname: '이투이' };
}

// 한 테스트의 뒷부분만 판정하지 못할 때 skip 대신 그 구간을 표시한다
export function markPartUnjudged(testInfo: TestInfo, reason: string): void {
  testInfo.annotations.push({ type: 'part-unjudged', description: reason });
}

// 하이드레이션 전에 입력·클릭하면 React 상태가 비어 있거나 네이티브 폼 제출이 일어난다
export async function waitForHydration(page: Page, selector = 'main'): Promise<void> {
  await page.waitForFunction((target) => {
    const element = document.querySelector(target);
    return element !== null && Object.keys(element).some((key) => key.startsWith('__reactFiber'));
  }, selector);
}

function isPost(response: Response, path: string): boolean {
  return response.request().method() === 'POST' && new URL(response.url()).pathname === path;
}

export async function loginThroughScreen(
  page: Page,
  credentials: { email: string; password: string }
): Promise<{ status: number; body: { code: string; data: { accessExpiresInSeconds: number } | null } }> {
  await page.goto('/login');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(credentials.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(credentials.password);
  const responsePromise = page.waitForResponse((response) => isPost(response, '/v1/auth/login'));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  const response = await responsePromise;
  return { status: response.status(), body: await response.json() };
}

export async function issueVerificationCodeThroughScreen(page: Page, email: string): Promise<Response> {
  await page.getByLabel('이메일', { exact: true }).fill(email);
  const responsePromise = page.waitForResponse((response) => isPost(response, '/v1/auth/email-verifications'));
  await page.getByRole('button', { name: '인증번호 받기' }).click();
  return responsePromise;
}

export async function confirmVerificationCodeThroughScreen(page: Page, verificationCode: string): Promise<Response> {
  await page.getByLabel('인증번호 6자리').fill(verificationCode);
  const responsePromise = page.waitForResponse((response) =>
    isPost(response, '/v1/auth/email-verifications/confirm')
  );
  await page.getByRole('button', { name: '확인', exact: true }).click();
  return responsePromise;
}

export async function verifyEmailThroughScreen(page: Page, email: string): Promise<void> {
  expect((await issueVerificationCodeThroughScreen(page, email)).status()).toBe(200);
  const verificationCode = await readVerificationCode(email);
  expect((await confirmVerificationCodeThroughScreen(page, verificationCode)).status()).toBe(200);
  await expect(page.getByText('인증을 마쳤어요')).toBeVisible();
}

export async function signupThroughScreen(page: Page, account: E2eAccount): Promise<void> {
  await page.goto('/signup');
  await waitForHydration(page);
  await verifyEmailThroughScreen(page, account.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(account.password);
  await page.getByLabel('닉네임', { exact: true }).fill(account.nickname);
  await page.getByRole('checkbox', { name: '전체 동의' }).click();
  const responsePromise = page.waitForResponse((response) => isPost(response, '/v1/auth/signup'));
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  expect((await responsePromise).status()).toBe(200);
}
