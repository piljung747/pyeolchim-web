import { expect, test, type Page, type Response, type TestInfo } from '@playwright/test';

import {
  buildTestAccount,
  buildTestEmail,
  loginThroughScreen,
  logoutThroughScreen,
  signupWithEmailThroughScreen,
  socialSignupWithKakaoThroughScreen,
  type E2eAccount,
} from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import { waitForHydration } from './helpers/hydration';
import { MAILPIT_SKIP_REASON, isMailpitConfigured, readVerificationMail } from './helpers/mailpit';

const NEW_PASSWORD = 'e2e-pass-2';
const WRONG_VERIFICATION_CODE = '000000';

const API_PATH = {
  ISSUE: '/v1/auth/password-resets/email-verifications',
  CONFIRM: '/v1/auth/password-resets/email-verifications/confirm',
  RESET: '/v1/auth/password-resets',
  REFRESH: '/v1/auth/refresh',
} as const;

const ERROR_CODE = {
  SUCCESS: '000000',
  EMAIL_NOT_VERIFIED: '100006',
  LOGIN_CREDENTIALS_INVALID: '100007',
  EMAIL_REGISTERED_WITH_OTHER_SIGNUP_METHOD: '100015',
  PASSWORD_SAME_AS_CURRENT: '100017',
} as const;

const TEXT = {
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',
  VERIFICATION_CODE_MISMATCH: '인증번호가 맞지 않아요',
  VERIFICATION_CODE_ATTEMPTS_EXCEEDED: '5번 틀려서 이 번호는 쓸 수 없어요. 다시 받아 주세요',
  VERIFICATION_CODE_RESEND_TOO_SOON: '1분 뒤에 다시 받을 수 있어요',
  VERIFICATION_CODE_ISSUED: '가입된 이메일이면 인증번호를 보냈어요',
  KAKAO_SIGNUP_METHOD: '카카오로 가입된 이메일이에요. 카카오로 로그인해 주세요',
  EMAIL_NOT_VERIFIED: '이메일 인증을 다시 해 주세요',
  VERIFY_FIRST: '인증번호를 먼저 확인해 주세요',
  EMAIL_VERIFIED: '인증을 마쳤어요',
  PASSWORD_RULE: '영문과 숫자를 섞어 8~20자로, 띄어쓰기 없이 입력해 주세요',
  PASSWORD_MISMATCH: '비밀번호가 서로 달라요',
  PASSWORD_SAME_AS_CURRENT: '지금 쓰는 비밀번호와 다른 비밀번호를 입력해 주세요',
  PASSWORD_RESET_SUCCEEDED: '비밀번호를 바꿨어요. 다시 로그인해 주세요',
  PASSWORD_PLACEHOLDER_BEFORE_VERIFIED: '인증 후 입력할 수 있어요',
  PASSWORD_PLACEHOLDER: '8~20자',
} as const;

interface ApiResponse<T> {
  code: string;
  data: T | null;
}

const resetField = {
  email: (page: Page) => page.getByLabel('가입한 이메일', { exact: true }),
  verificationCode: (page: Page) => page.getByLabel('인증번호 6자리', { exact: true }),
  password: (page: Page) => page.getByLabel('새 비밀번호', { exact: true }),
  passwordConfirm: (page: Page) => page.getByLabel('새 비밀번호 확인', { exact: true }),
  confirm: (page: Page) => page.getByRole('button', { name: '확인', exact: true }),
  submit: (page: Page) => page.getByRole('button', { name: '바꾸기', exact: true }),
};

// 한 테스트의 뒷부분만 판정하지 못할 때 테스트 전체를 skip 하지 않고 그 구간을 표시한다
function markPartUnjudged(testInfo: TestInfo, reason: string): void {
  testInfo.annotations.push({ type: 'part-unjudged', description: reason });
}

function getVerifiedPartSkipReason(): string | null {
  if (!isBackendLive()) return BACKEND_SKIP_REASON;
  if (!isMailpitConfigured()) return MAILPIT_SKIP_REASON;
  return null;
}

async function readCode(response: Response): Promise<string> {
  return ((await response.json()) as ApiResponse<unknown>).code;
}

async function openPasswordReset(page: Page): Promise<void> {
  await page.goto('/password-reset');
  await waitForHydration(page);
}

async function issueThroughScreen(page: Page): Promise<Response> {
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.ISSUE));
  await page.getByRole('button', { name: /^(인증번호 받기|다시 받기)$/ }).click();
  return responsePromise;
}

async function confirmThroughScreen(page: Page, verificationCode: string): Promise<Response> {
  await resetField.verificationCode(page).fill(verificationCode);
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.CONFIRM));
  await resetField.confirm(page).click();
  return responsePromise;
}

// 가입 메일이 같은 주소로 먼저 와 있으므로 그 메일을 건너뛰고 재설정 메일을 읽는다
async function verifyEmailThroughScreen(page: Page, email: string, previousMessageId: string): Promise<Response> {
  await resetField.email(page).fill(email);
  const issued = await issueThroughScreen(page);
  expect(issued.status()).toBe(200);
  const { verificationCode } = await readVerificationMail(email, previousMessageId);
  expect((await confirmThroughScreen(page, verificationCode)).status()).toBe(200);
  await expect(page.getByText(TEXT.EMAIL_VERIFIED)).toBeVisible();
  return issued;
}

async function fillNewPassword(page: Page, password: string): Promise<void> {
  await resetField.password(page).fill(password);
  await resetField.passwordConfirm(page).fill(password);
}

async function submitThroughScreen(page: Page): Promise<Response> {
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.RESET));
  await resetField.submit(page).click();
  return responsePromise;
}

// 시드 계정의 비밀번호를 바꾸면 다른 테스트가 깨지므로 실행마다 새 계정을 만들고 비로그인 상태로 돌아간다
async function prepareAccount(page: Page, testInfo: TestInfo): Promise<{ account: E2eAccount; messageId: string }> {
  const account = buildTestAccount(testInfo);
  const messageId = await signupWithEmailThroughScreen(page, account);
  await logoutThroughScreen(page);
  return { account, messageId };
}

test('로그인 화면에서 비밀번호 재설정으로 간다', async ({ page }) => {
  await page.goto('/login');
  await waitForHydration(page);
  const forgot = page.getByRole('link', { name: '비밀번호를 잊었어요' });
  await expect(forgot).toHaveAttribute('href', '/password-reset');
  await forgot.click();

  await expect(page).toHaveURL((url) => url.pathname === '/password-reset');
  await expect(page.getByRole('heading', { name: '비밀번호 재설정' })).toBeVisible();
  await expect(resetField.email(page)).toBeVisible();
  await expect(page.getByRole('button', { name: '인증번호 받기', exact: true })).toBeVisible();
  await expect(resetField.verificationCode(page)).toBeVisible();
  await expect(resetField.password(page)).toBeVisible();
  await expect(resetField.passwordConfirm(page)).toBeVisible();
  await expect(resetField.submit(page)).toBeVisible();
});

test('인증번호 오류 문구가 가입과 같다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  await openPasswordReset(page);
  // 가입하지 않은 주소에도 서버는 어떤 번호와도 맞지 않는 기록을 만든다. 그래서 메일 없이 틀린 번호를 만든다
  await resetField.email(page).fill(buildTestEmail(testInfo));
  expect((await issueThroughScreen(page)).status()).toBe(200);
  await expect(page.getByRole('button', { name: '다시 받기', exact: true })).toBeDisabled();
  await expect(page.getByText(TEXT.VERIFICATION_CODE_RESEND_TOO_SOON)).toBeVisible();

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    expect((await confirmThroughScreen(page, WRONG_VERIFICATION_CODE)).status()).toBe(400);
    await expect(page.getByText(TEXT.VERIFICATION_CODE_MISMATCH)).toBeVisible();
  }
  expect((await confirmThroughScreen(page, WRONG_VERIFICATION_CODE)).status()).toBe(400);
  await expect(page.getByText(TEXT.VERIFICATION_CODE_ATTEMPTS_EXCEEDED)).toBeVisible();
  await expect(page.getByText(TEXT.VERIFICATION_CODE_MISMATCH)).toHaveCount(0);
});

test('가입 여부와 관계없이 같은 안내를 보인다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  await openPasswordReset(page);
  await expect(page.getByRole('heading', { name: '비밀번호 재설정' })).toBeVisible();
  await expect(page.getByText(TEXT.VERIFICATION_CODE_ISSUED)).toHaveCount(0);

  await resetField.email(page).fill(buildTestEmail(testInfo));
  const unregistered = await issueThroughScreen(page);
  expect(unregistered.status()).toBe(200);
  const unregisteredBody = (await unregistered.json()) as ApiResponse<unknown>;
  expect(unregisteredBody.code).toBe(ERROR_CODE.SUCCESS);
  await expect(page.getByText(TEXT.VERIFICATION_CODE_ISSUED)).toBeVisible();

  if (!isMailpitConfigured()) return markPartUnjudged(testInfo, `${MAILPIT_SKIP_REASON} — 가입된 이메일 구간 미판정`);
  const { account } = await prepareAccount(page, testInfo);
  await openPasswordReset(page);
  await resetField.email(page).fill(account.email);
  const registered = await issueThroughScreen(page);
  expect(registered.status()).toBe(unregistered.status());
  expect(await registered.json()).toEqual(unregisteredBody);
  await expect(page.getByText(TEXT.VERIFICATION_CODE_ISSUED)).toBeVisible();
});

test('소셜 가입 이메일은 그 방법으로 로그인하라고 한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.setTimeout(120_000);
  const email = buildTestEmail(testInfo);
  await socialSignupWithKakaoThroughScreen(page, email, testInfo);
  await logoutThroughScreen(page);

  await openPasswordReset(page);
  await resetField.email(page).fill(email);
  const issued = await issueThroughScreen(page);
  expect(issued.status()).toBe(409);
  expect(await readCode(issued)).toBe(ERROR_CODE.EMAIL_REGISTERED_WITH_OTHER_SIGNUP_METHOD);
  await expect(page.getByText(TEXT.KAKAO_SIGNUP_METHOD, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '인증번호 받기', exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: '다시 받기', exact: true })).toHaveCount(0);
  await expect(page.getByText(TEXT.VERIFICATION_CODE_ISSUED)).toHaveCount(0);
  await expect(page.getByText(/남음$/)).toHaveCount(0);
});

test('인증 전에는 새 비밀번호 칸이 비활성이다', async ({ page }, testInfo) => {
  await openPasswordReset(page);
  await expect(resetField.password(page)).toBeDisabled();
  await expect(resetField.password(page)).toHaveAttribute('placeholder', TEXT.PASSWORD_PLACEHOLDER_BEFORE_VERIFIED);
  await expect(resetField.passwordConfirm(page)).toBeDisabled();
  await expect(page.getByText(TEXT.VERIFY_FIRST)).toBeVisible();

  const missing = getVerifiedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 인증 뒤 활성 전환 미판정`);
  const { account, messageId } = await prepareAccount(page, testInfo);
  await openPasswordReset(page);
  await verifyEmailThroughScreen(page, account.email, messageId);
  await expect(resetField.password(page)).toBeEnabled();
  await expect(resetField.password(page)).toHaveAttribute('placeholder', TEXT.PASSWORD_PLACEHOLDER);
  await expect(resetField.passwordConfirm(page)).toBeEnabled();
  await expect(page.getByText(TEXT.VERIFY_FIRST)).toHaveCount(0);
});

test('규칙과 일치가 맞아야 바꾸기가 활성이다', async ({ page }, testInfo) => {
  await openPasswordReset(page);
  const submit = resetField.submit(page);
  await expect(submit).toBeDisabled();

  const missing = getVerifiedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 인증 뒤 규칙·일치 구간 미판정`);
  const { account, messageId } = await prepareAccount(page, testInfo);
  await openPasswordReset(page);
  await verifyEmailThroughScreen(page, account.email, messageId);
  await expect(submit).toBeDisabled();

  for (const invalidPassword of ['abcdefgh', '12345678', 'abc 12345', 'a1b2c3']) {
    await resetField.password(page).fill(invalidPassword);
    await resetField.password(page).blur();
    await expect(page.getByText(TEXT.PASSWORD_RULE)).toBeVisible();
    await expect(submit).toBeDisabled();
  }
  await resetField.password(page).fill(NEW_PASSWORD);
  await expect(page.getByText(TEXT.PASSWORD_RULE)).toHaveCount(0);

  await resetField.passwordConfirm(page).fill(`${NEW_PASSWORD}x`);
  await resetField.passwordConfirm(page).blur();
  await expect(page.getByText(TEXT.PASSWORD_MISMATCH)).toBeVisible();
  await expect(submit).toBeDisabled();

  await resetField.passwordConfirm(page).fill(NEW_PASSWORD);
  await expect(page.getByText(TEXT.PASSWORD_MISMATCH)).toHaveCount(0);
  await expect(submit).toBeEnabled();
});

test('비밀번호를 바꾸면 새 비밀번호로 로그인된다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(120_000);
  const { account, messageId } = await prepareAccount(page, testInfo);
  await openPasswordReset(page);
  await verifyEmailThroughScreen(page, account.email, messageId);
  await fillNewPassword(page, NEW_PASSWORD);

  const reset = await submitThroughScreen(page);
  expect(reset.status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await expect(page.getByText(TEXT.PASSWORD_RESET_SUCCEEDED, { exact: true })).toBeVisible();

  const oldLogin = await loginThroughScreen(page, account);
  expect(oldLogin.status()).toBe(401);
  expect(await readCode(oldLogin)).toBe(ERROR_CODE.LOGIN_CREDENTIALS_INVALID);
  const newLogin = await loginThroughScreen(page, { email: account.email, password: NEW_PASSWORD });
  expect(newLogin.status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
});

test('서버 오류에도 입력이 남는다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(120_000);
  const { account, messageId } = await prepareAccount(page, testInfo);
  await openPasswordReset(page);
  await verifyEmailThroughScreen(page, account.email, messageId);
  await fillNewPassword(page, NEW_PASSWORD);

  // 실서버로 5xx 를 만들 수단이 없어 바꾸기 요청 하나만 500 봉투로 바꾼다. 발급·확인은 실서버 응답이다
  await page.route(
    (url) => url.pathname === API_PATH.RESET,
    (route) => route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } }),
    { times: 1 }
  );
  expect((await submitThroughScreen(page)).status()).toBe(500);
  await expect(page.getByText(TEXT.REQ_FAILED, { exact: true })).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === '/password-reset');
  await expect(resetField.email(page)).toHaveValue(account.email);
  await expect(resetField.verificationCode(page)).not.toHaveValue('');
  await expect(resetField.password(page)).toHaveValue(NEW_PASSWORD);
  await expect(resetField.passwordConfirm(page)).toHaveValue(NEW_PASSWORD);
  await expect(page.getByText(TEXT.EMAIL_VERIFIED)).toBeVisible();
  await expect(resetField.submit(page)).toBeEnabled();
});

test('375 폭에서 가로 스크롤이 없다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openPasswordReset(page);
  await expect(page.getByRole('heading', { name: '비밀번호 재설정' })).toBeVisible();
  await expect(resetField.submit(page)).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, '/password-reset 의 가로 넘침(px)').toBe(0);
});

test('인증번호 확인은 가입과 같다', async ({ page }, testInfo) => {
  await openPasswordReset(page);
  const verificationCodeInput = resetField.verificationCode(page);
  const confirm = resetField.confirm(page);
  await expect(verificationCodeInput).toHaveAttribute('placeholder', '6자리');
  await expect(confirm).toBeDisabled();
  await verificationCodeInput.fill('12345');
  await expect(confirm).toBeDisabled();
  await verificationCodeInput.fill('12a3b4');
  await expect(verificationCodeInput).toHaveValue('1234');
  await expect(confirm).toBeDisabled();
  await verificationCodeInput.fill('482 913');
  await expect(verificationCodeInput).toHaveValue('482913');
  await expect(confirm).toBeEnabled();

  const missing = getVerifiedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 받기·확인 뒤 잠금 미판정`);
  const { account, messageId } = await prepareAccount(page, testInfo);
  await openPasswordReset(page);
  await resetField.email(page).fill(account.email);
  expect((await issueThroughScreen(page)).status()).toBe(200);
  const resend = page.getByRole('button', { name: '다시 받기', exact: true });
  await expect(resend).toBeVisible();
  await expect(page.getByText(/^\d{2}:\d{2} 남음$/)).toBeVisible();

  const { verificationCode } = await readVerificationMail(account.email, messageId);
  expect((await confirmThroughScreen(page, verificationCode)).status()).toBe(200);
  await expect(page.getByText(TEXT.EMAIL_VERIFIED)).toBeVisible();
  await expect(resetField.email(page)).toBeDisabled();
  await expect(verificationCodeInput).toBeDisabled();
  await expect(resend).toBeDisabled();
});

// 30분 경과는 e2e 로 만들 수 없어 다른 탭에서 같은 주소로 번호를 다시 받아 인증 기록을 새로 만들고, 인증이 풀린 바꾸기를 실서버로 만든다(주입 없음)
test('인증이 풀린 바꾸기는 다시 인증하라고 한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(180_000);
  const { account, messageId } = await prepareAccount(page, testInfo);
  await openPasswordReset(page);
  const issued = await verifyEmailThroughScreen(page, account.email, messageId);
  const issuedDtm = Date.now();
  const { data } = (await issued.json()) as ApiResponse<{ resendAvailableInSeconds: number }>;
  await fillNewPassword(page, NEW_PASSWORD);
  await expect(resetField.email(page)).toBeDisabled();

  const otherTab = await page.context().newPage();
  await openPasswordReset(otherTab);
  await resetField.email(otherTab).fill(account.email);
  await otherTab.waitForTimeout(Math.max(0, issuedDtm + (data!.resendAvailableInSeconds + 1) * 1000 - Date.now()));
  expect((await issueThroughScreen(otherTab)).status()).toBe(200);
  await otherTab.close();

  const reset = await submitThroughScreen(page);
  expect(reset.status()).toBe(400);
  expect(await readCode(reset)).toBe(ERROR_CODE.EMAIL_NOT_VERIFIED);
  await expect(page.getByText(TEXT.EMAIL_NOT_VERIFIED)).toBeVisible();
  await expect(resetField.email(page)).toBeEnabled();
  await expect(resetField.verificationCode(page)).toBeEnabled();
  await expect(resetField.password(page)).toBeDisabled();
  await expect(page).toHaveURL((url) => url.pathname === '/password-reset');
});

test('지금 비밀번호와 같으면 막는다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(120_000);
  const { account, messageId } = await prepareAccount(page, testInfo);
  await openPasswordReset(page);
  await verifyEmailThroughScreen(page, account.email, messageId);
  await fillNewPassword(page, account.password);

  const same = await submitThroughScreen(page);
  expect(same.status()).toBe(400);
  expect(await readCode(same)).toBe(ERROR_CODE.PASSWORD_SAME_AS_CURRENT);
  await expect(page.getByText(TEXT.PASSWORD_SAME_AS_CURRENT)).toBeVisible();
  await expect(page.getByText(TEXT.EMAIL_VERIFIED)).toBeVisible();
  await expect(resetField.email(page)).toBeDisabled();
  await expect(resetField.password(page)).toHaveValue(account.password);

  await resetField.password(page).fill(NEW_PASSWORD);
  await expect(page.getByText(TEXT.PASSWORD_SAME_AS_CURRENT)).toHaveCount(0);
  await resetField.passwordConfirm(page).fill(NEW_PASSWORD);
  expect((await submitThroughScreen(page)).status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
});

test('바꾸면 다른 브라우저의 로그인이 끝난다', async ({ page, browser, baseURL }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(120_000);
  const account = buildTestAccount(testInfo);
  const messageId = await signupWithEmailThroughScreen(page, account);

  // 쿠키를 나누지 않는 다른 브라우저 컨텍스트가 같은 계정의 비밀번호를 바꾼다
  const otherContext = await browser.newContext({ baseURL });
  try {
    const otherPage = await otherContext.newPage();
    await openPasswordReset(otherPage);
    await verifyEmailThroughScreen(otherPage, account.email, messageId);
    await fillNewPassword(otherPage, NEW_PASSWORD);
    expect((await submitThroughScreen(otherPage)).status()).toBe(200);
  } finally {
    await otherContext.close();
  }

  // 액세스 토큰은 메모리에만 있어 새로고침이 곧 리프레시다. 폐기된 리프레시는 401 과 쿠키 삭제를 받는다
  const refreshResponse = page.waitForResponse((response) => isPost(response, API_PATH.REFRESH));
  await page.reload();
  expect((await refreshResponse).status()).toBe(401);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await expect(page.getByRole('banner').getByRole('link', { name: '로그인' })).toBeVisible();
});
