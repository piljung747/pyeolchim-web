import { expect, test, type Page, type Response, type TestInfo } from '@playwright/test';

import { MAILPIT_SKIP_REASON, isMailpitConfigured, readVerificationMail } from './helpers/mailpit';

const BACKEND_SKIP_REASON = '페어 백엔드 필요 (E2E_BACKEND=live 아님)';
const SEED_SKIP_REASON = '시드 계정 없음 (E2E_USER_EMAIL · E2E_USER_PASSWORD 미설정)';
const SESSION_STALE_SECONDS = 30;

const API_PATH = {
  ISSUE: '/v1/auth/email-verifications',
  CONFIRM: '/v1/auth/email-verifications/confirm',
  SIGNUP: '/v1/auth/signup',
  LOGIN: '/v1/auth/login',
  REFRESH: '/v1/auth/refresh',
  LOGOUT: '/v1/auth/logout',
  SESSION: '/v1/session/me',
} as const;

const TEXT = {
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',
  VERIFICATION_CODE_MISMATCH: '인증번호가 맞지 않아요',
  VERIFICATION_CODE_EXPIRED: '시간이 지났어요. 다시 받아 주세요',
  VERIFICATION_CODE_ATTEMPTS_EXCEEDED: '5번 틀려서 이 번호는 쓸 수 없어요. 다시 받아 주세요',
  VERIFICATION_CODE_RESEND_TOO_SOON: '1분 뒤에 다시 받을 수 있어요',
  EMAIL_ALREADY_REGISTERED: '이미 가입된 이메일이에요. 로그인해 주세요',
  EMAIL_NOT_VERIFIED: '이메일 인증을 다시 해 주세요',
  LOGIN_CREDENTIALS_INVALID: '이메일 또는 비밀번호가 맞지 않아요',
  LOGIN_LOCKED: '잠시 후 다시 시도해 주세요',
  VERIFY_FIRST: '인증번호를 먼저 확인해 주세요',
  EMAIL_VERIFIED: '인증을 마쳤어요',
  SUBMIT_REASON_AGREEMENTS: '필수 항목에 동의해 주세요',
  SIGNUP_SUCCEEDED: '가입했어요. 환영해요',
  UNKNOWN_RESULT_MESSAGE: '처리됐는지 확인하지 못했어요',
} as const;

interface E2eAccount {
  email: string;
  password: string;
  nickname: string;
}

interface ApiResponse<T> {
  code: string;
  data: T | null;
}

function isBackendLive(): boolean {
  return process.env.E2E_BACKEND === 'live';
}

function readSeedAccount(): { email: string; password: string } | null {
  const email = process.env.E2E_USER_EMAIL;
  const password = process.env.E2E_USER_PASSWORD;
  return email && password ? { email, password } : null;
}

// 병렬 워커가 같은 주소를 쓰면 다시 받기 제한·오입력 횟수·로그인 잠금이 서로 섞인다
function buildTestEmail(testInfo: TestInfo): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `e2e-${testInfo.workerIndex}-${Date.now()}-${random}@pyeolchim.local`;
}

function buildTestAccount(testInfo: TestInfo): E2eAccount {
  return { email: buildTestEmail(testInfo), password: 'e2e-pass-1', nickname: '이투이' };
}

// 한 테스트의 뒷부분만 판정하지 못할 때 테스트 전체를 skip 하지 않고 그 구간을 표시한다
function markPartUnjudged(testInfo: TestInfo, reason: string): void {
  testInfo.annotations.push({ type: 'part-unjudged', description: reason });
}

function getVerifiedPartSkipReason(): string | null {
  if (!isBackendLive()) return BACKEND_SKIP_REASON;
  if (!isMailpitConfigured()) return MAILPIT_SKIP_REASON;
  return null;
}

// 하이드레이션 전에 입력·클릭하면 React 상태가 비어 있거나 네이티브 폼 제출이 일어난다
async function waitForHydration(page: Page, selector = 'main'): Promise<void> {
  await page.waitForFunction((target) => {
    const element = document.querySelector(target);
    return element !== null && Object.keys(element).some((key) => key.startsWith('__reactFiber'));
  }, selector);
}

function isPost(response: Response, path: string): boolean {
  return response.request().method() === 'POST' && new URL(response.url()).pathname === path;
}

function countPosts(page: Page, path: string): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === path) count += 1;
  });
  return () => count;
}

function buildWrongVerificationCode(code: string): string {
  return String((Number(code) + 1) % 1_000_000).padStart(6, '0');
}

const signupField = {
  email: (page: Page) => page.getByLabel('이메일', { exact: true }),
  verificationCode: (page: Page) => page.getByLabel('인증번호 6자리'),
  password: (page: Page) => page.getByLabel('비밀번호', { exact: true }),
  nickname: (page: Page) => page.getByLabel('닉네임', { exact: true }),
  confirm: (page: Page) => page.getByRole('button', { name: '확인', exact: true }),
  submit: (page: Page) => page.getByRole('button', { name: '가입하기', exact: true }),
  allAgreed: (page: Page) => page.getByRole('checkbox', { name: '전체 동의' }),
};

async function openSignup(page: Page): Promise<void> {
  await page.goto('/signup');
  await waitForHydration(page);
}

async function issueVerificationCodeThroughScreen(page: Page): Promise<Response> {
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.ISSUE));
  await page.getByRole('button', { name: /^(인증번호 받기|다시 받기)$/ }).click();
  return responsePromise;
}

async function confirmVerificationCodeThroughScreen(page: Page, verificationCode: string): Promise<Response> {
  await signupField.verificationCode(page).fill(verificationCode);
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.CONFIRM));
  await signupField.confirm(page).click();
  return responsePromise;
}

async function verifyEmailThroughScreen(page: Page, email: string): Promise<Response> {
  await signupField.email(page).fill(email);
  const issued = await issueVerificationCodeThroughScreen(page);
  expect(issued.status()).toBe(200);
  const { verificationCode } = await readVerificationMail(email);
  expect((await confirmVerificationCodeThroughScreen(page, verificationCode)).status()).toBe(200);
  await expect(page.getByText(TEXT.EMAIL_VERIFIED)).toBeVisible();
  return issued;
}

async function fillProfileStep(page: Page, account: E2eAccount): Promise<void> {
  await signupField.password(page).fill(account.password);
  await signupField.nickname(page).fill(account.nickname);
  await signupField.allAgreed(page).click();
}

async function signupThroughScreen(page: Page, account: E2eAccount): Promise<void> {
  await openSignup(page);
  await verifyEmailThroughScreen(page, account.email);
  await fillProfileStep(page, account);
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await signupField.submit(page).click();
  expect((await responsePromise).status()).toBe(200);
}

async function loginThroughScreen(
  page: Page,
  credentials: { email: string; password: string }
): Promise<{ status: number; body: ApiResponse<{ accessExpiresInSeconds: number }> }> {
  await page.goto('/login');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(credentials.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(credentials.password);
  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  const response = await responsePromise;
  return { status: response.status(), body: await response.json() };
}

test('틀린 인증번호는 오류 문구를 보인다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const email = buildTestEmail(testInfo);
  await openSignup(page);
  await signupField.email(page).fill(email);

  // 발급하지 않은 주소의 확인은 서버가 살아 있는 번호 없음(만료와 같은 코드)으로 거부한다
  const expired = await confirmVerificationCodeThroughScreen(page, '123456');
  expect(expired.status()).toBe(400);
  const expiredCode = ((await expired.json()) as ApiResponse<null>).code;
  await expect(page.getByText(TEXT.VERIFICATION_CODE_EXPIRED)).toBeVisible();

  expect((await issueVerificationCodeThroughScreen(page)).status()).toBe(200);
  const wrongVerificationCode = isMailpitConfigured() ? buildWrongVerificationCode((await readVerificationMail(email)).verificationCode) : '000000';
  if (!isMailpitConfigured()) markPartUnjudged(testInfo, `${MAILPIT_SKIP_REASON} — 틀린 번호를 고정값으로 골랐다`);
  const mismatch = await confirmVerificationCodeThroughScreen(page, wrongVerificationCode);
  expect(mismatch.status()).toBe(400);
  expect(((await mismatch.json()) as ApiResponse<null>).code).not.toBe(expiredCode);
  await expect(page.getByText(TEXT.VERIFICATION_CODE_MISMATCH)).toBeVisible();
  await expect(page.getByText(TEXT.VERIFICATION_CODE_EXPIRED)).toHaveCount(0);
});

test('5번 틀리면 다시 받으라는 문구를 보인다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const email = buildTestEmail(testInfo);
  await openSignup(page);
  await signupField.email(page).fill(email);
  expect((await issueVerificationCodeThroughScreen(page)).status()).toBe(200);
  const wrongVerificationCode = isMailpitConfigured() ? buildWrongVerificationCode((await readVerificationMail(email)).verificationCode) : '000000';

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    expect((await confirmVerificationCodeThroughScreen(page, wrongVerificationCode)).status()).toBe(400);
    await expect(page.getByText(TEXT.VERIFICATION_CODE_MISMATCH)).toBeVisible();
  }
  const fifth = await confirmVerificationCodeThroughScreen(page, wrongVerificationCode);
  expect(fifth.status()).toBe(400);
  await expect(page.getByText(TEXT.VERIFICATION_CODE_ATTEMPTS_EXCEEDED)).toBeVisible();
  await expect(page.getByText(TEXT.VERIFICATION_CODE_MISMATCH)).toHaveCount(0);
});

test('이미 가입된 이메일은 가입할 수 없다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const seed = readSeedAccount();
  test.skip(seed === null, SEED_SKIP_REASON);
  await openSignup(page);
  await signupField.email(page).fill(seed!.email);

  const issued = await issueVerificationCodeThroughScreen(page);
  expect(issued.status()).toBe(409);
  await expect(page.getByText(TEXT.EMAIL_ALREADY_REGISTERED)).toBeVisible();
  await expect(signupField.password(page)).toBeDisabled();
});

// 30분 경과는 e2e 로 만들 수 없고 이메일 칸도 잠기므로, 다른 탭에서 같은 주소로 번호를 다시 받아 인증이 풀린 제출을 실서버로 만든다
test('인증이 풀린 가입 제출은 다시 인증하라고 한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(150_000);
  const account = buildTestAccount(testInfo);
  await openSignup(page);
  const issued = await verifyEmailThroughScreen(page, account.email);
  const issuedDtm = Date.now();
  const { data } = (await issued.json()) as ApiResponse<{ resendAvailableInSeconds: number }>;
  await fillProfileStep(page, account);
  await expect(signupField.email(page)).toBeDisabled();

  const otherTab = await page.context().newPage();
  await openSignup(otherTab);
  await signupField.email(otherTab).fill(account.email);
  await otherTab.waitForTimeout(Math.max(0, issuedDtm + (data!.resendAvailableInSeconds + 1) * 1000 - Date.now()));
  expect((await issueVerificationCodeThroughScreen(otherTab)).status()).toBe(200);
  await otherTab.close();

  const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await signupField.submit(page).click();
  const response = await responsePromise;
  expect(response.status()).toBe(400);
  expect(((await response.json()) as ApiResponse<null>).code).toBe('100006');
  await expect(page.getByText(TEXT.EMAIL_NOT_VERIFIED)).toBeVisible();
  await expect(signupField.email(page)).toBeEnabled();
  await expect(signupField.verificationCode(page)).toBeEnabled();
  await expect(page).toHaveURL((url) => url.pathname === '/signup');
});

test('가입 응답이 끊기면 다시 확인으로 이어 간다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  const account = buildTestAccount(testInfo);
  await openSignup(page);
  await verifyEmailThroughScreen(page, account.email);
  await fillProfileStep(page, account);

  // 응답을 잃는 상황은 실서버로 만들 수 없다. 서버에는 실제로 보내 가입을 처리시키고 브라우저에는 응답을 주지 않는다
  let deliveredToServer = 0;
  await page.route(
    `**${API_PATH.SIGNUP}`,
    async (route) => {
      await route.fetch();
      deliveredToServer += 1;
      await route.abort('failed');
    },
    { times: 1 }
  );
  await signupField.submit(page).click();

  const retry = page.getByRole('button', { name: '다시 확인' });
  await expect(page.getByText(TEXT.UNKNOWN_RESULT_MESSAGE, { exact: true })).toBeVisible();
  await expect(retry).toBeVisible();
  expect(deliveredToServer).toBe(1);
  await expect(signupField.password(page)).toBeDisabled();
  await expect(signupField.nickname(page)).toBeDisabled();
  for (const checkbox of await page.getByRole('checkbox').all()) {
    await expect(checkbox).toBeDisabled();
  }
  await page.waitForTimeout(3500);
  await expect(retry).toBeVisible();

  const retried = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await retry.click();
  expect((await retried).status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
});

test('틀린 자격증명은 같은 문구로 실패한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const unknown = await loginThroughScreen(page, { email: buildTestEmail(testInfo), password: 'wrong-pass-1' });
  expect(unknown.status).toBe(401);
  await expect(page.getByText(TEXT.LOGIN_CREDENTIALS_INVALID)).toBeVisible();

  if (!isMailpitConfigured()) {
    return markPartUnjudged(testInfo, `${MAILPIT_SKIP_REASON} — 틀린 비밀번호 구간 미판정`);
  }
  const account = buildTestAccount(testInfo);
  await signupThroughScreen(page, account);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await page.context().clearCookies();

  const wrongPassword = await loginThroughScreen(page, { email: account.email, password: 'wrong-pass-1' });
  expect(wrongPassword.status).toBe(unknown.status);
  expect(wrongPassword.body.code).toBe(unknown.body.code);
  await expect(page.getByText(TEXT.LOGIN_CREDENTIALS_INVALID)).toBeVisible();
});

test('5번 틀리면 잠시 뒤에 다시 하라고 한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  // 시드 계정을 잠그면 병렬 워커의 다른 테스트가 함께 실패하므로 가입되지 않은 새 주소로 잠근다
  const first = await loginThroughScreen(page, { email: buildTestEmail(testInfo), password: 'wrong-pass-1' });
  expect(first.status).toBe(401);
  const submit = page.getByRole('button', { name: '로그인', exact: true });

  for (let attempt = 2; attempt <= 4; attempt += 1) {
    const responsePromise = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
    await submit.click();
    expect((await responsePromise).status()).toBe(401);
  }
  await expect(page.getByText(TEXT.LOGIN_CREDENTIALS_INVALID)).toBeVisible();

  const fifthPromise = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await submit.click();
  const fifth = await fifthPromise;
  expect(fifth.status()).toBe(429);
  await expect(page.getByText(TEXT.LOGIN_LOCKED)).toBeVisible();
  await expect(page.getByText(TEXT.LOGIN_CREDENTIALS_INVALID)).toHaveCount(0);
});

test('필수 항목이 빠지면 가입하기가 비활성이다', async ({ page }, testInfo) => {
  await openSignup(page);
  const submit = signupField.submit(page);
  await expect(submit).toBeDisabled();
  await expect(page.getByText(TEXT.VERIFY_FIRST)).toHaveCount(1);
  await expect(page.getByText(TEXT.SUBMIT_REASON_AGREEMENTS)).toHaveCount(0);

  const missing = getVerifiedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 인증 뒤 구간 미판정`);
  const account = buildTestAccount(testInfo);
  await verifyEmailThroughScreen(page, account.email);
  await signupField.password(page).fill(account.password);
  await signupField.nickname(page).fill(account.nickname);
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(TEXT.SUBMIT_REASON_AGREEMENTS);

  await page.getByRole('checkbox', { name: '[필수] 만 14세 이상이에요' }).click();
  await page.getByRole('checkbox', { name: '[필수] 이용약관' }).click();
  await expect(submit).toBeDisabled();
  await expect(page.getByText(TEXT.SUBMIT_REASON_AGREEMENTS)).toBeVisible();

  await signupField.allAgreed(page).click();
  for (const checkbox of await page.getByRole('checkbox').all()) {
    await expect(checkbox).toBeChecked();
  }
  await expect(page.getByRole('checkbox')).toHaveCount(5);
  await expect(submit).toBeEnabled();
  await expect(page.getByText(TEXT.SUBMIT_REASON_AGREEMENTS)).toHaveCount(0);
});

test('인증 전에는 아래 칸이 비활성이다', async ({ page }, testInfo) => {
  await openSignup(page);
  const currentStep = page.getByRole('list', { name: '가입 단계' }).locator('[aria-current="step"]');
  await expect(currentStep).toHaveText('1 이메일 인증');
  await expect(signupField.password(page)).toBeDisabled();
  await expect(signupField.nickname(page)).toBeDisabled();
  await expect(page.getByRole('checkbox')).toHaveCount(5);
  for (const checkbox of await page.getByRole('checkbox').all()) {
    await expect(checkbox).toBeDisabled();
  }
  await expect(page.getByText(TEXT.VERIFY_FIRST)).toBeVisible();

  const missing = getVerifiedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 인증 뒤 활성 전환 미판정`);
  await verifyEmailThroughScreen(page, buildTestEmail(testInfo));
  await expect(signupField.password(page)).toBeEnabled();
  await expect(signupField.nickname(page)).toBeEnabled();
  for (const checkbox of await page.getByRole('checkbox').all()) {
    await expect(checkbox).toBeEnabled();
  }
  await expect(currentStep).toHaveText('2 정보 입력');
  await expect(page.getByText(TEXT.VERIFY_FIRST)).toHaveCount(0);
});

test('인증번호 6자리를 넣어야 확인할 수 있다', async ({ page }, testInfo) => {
  await openSignup(page);
  const verificationCodeInput = signupField.verificationCode(page);
  const confirm = signupField.confirm(page);
  await expect(confirm).toBeDisabled();
  await verificationCodeInput.fill('12345');
  await expect(confirm).toBeDisabled();
  await verificationCodeInput.fill('12a3b4');
  await expect(verificationCodeInput).toHaveValue('1234');
  await expect(confirm).toBeDisabled();
  await verificationCodeInput.fill('482 913');
  await expect(verificationCodeInput).toHaveValue('482913');
  await expect(confirm).toBeEnabled();
  await verificationCodeInput.fill('1234567');
  await expect(verificationCodeInput).toHaveValue('123456');
  await expect(confirm).toBeEnabled();

  const missing = getVerifiedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 확인 뒤 잠금 미판정`);
  await verifyEmailThroughScreen(page, buildTestEmail(testInfo));
  await expect(signupField.email(page)).toBeDisabled();
  await expect(verificationCodeInput).toBeDisabled();
  await expect(page.getByText(TEXT.EMAIL_VERIFIED)).toBeVisible();
});

test('인증번호를 받으면 다시 받기는 1분 동안 비활성이다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  await openSignup(page);
  await signupField.email(page).fill(buildTestEmail(testInfo));
  await expect(page.getByRole('button', { name: '다시 받기' })).toHaveCount(0);

  const issued = await issueVerificationCodeThroughScreen(page);
  expect(issued.status()).toBe(200);
  const { data } = (await issued.json()) as ApiResponse<{ resendAvailableInSeconds: number }>;
  expect(data!.resendAvailableInSeconds).toBeGreaterThan(2);

  const reissue = page.getByRole('button', { name: '다시 받기' });
  await expect(reissue).toBeDisabled();
  await expect(page.getByRole('button', { name: '인증번호 받기' })).toHaveCount(0);
  await expect(page.getByText(TEXT.VERIFICATION_CODE_RESEND_TOO_SOON)).toBeVisible();

  const remaining = page.getByText(/^\d{2}:\d{2} 남음$/);
  await expect(remaining).toBeVisible();
  const before = await remaining.textContent();
  await expect(remaining).not.toHaveText(before ?? '', { timeout: 3000 });
  await expect(reissue).toBeDisabled();
});

test('인증번호 시간이 지나면 만료 문구가 보인다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  // 5분을 기다릴 수 없어 실서버가 발급한 응답의 남은 초만 줄인다. 서버의 만료 판정은 백엔드 테스트가 본다
  await page.route(
    `**${API_PATH.ISSUE}`,
    async (route) => {
      const response = await route.fetch();
      const body = (await response.json()) as ApiResponse<{ expiresInSeconds: number }>;
      await route.fulfill({ response, json: { ...body, data: { ...body.data, expiresInSeconds: 3 } } });
    },
    { times: 1 }
  );
  await openSignup(page);
  await signupField.email(page).fill(buildTestEmail(testInfo));
  expect((await issueVerificationCodeThroughScreen(page)).status()).toBe(200);
  await signupField.verificationCode(page).fill('123456');
  await expect(page.getByText(/^00:0[0-3] 남음$/)).toBeVisible();
  await expect(signupField.confirm(page)).toBeEnabled();

  await expect(page.getByText(TEXT.VERIFICATION_CODE_EXPIRED)).toBeVisible({ timeout: 6000 });
  await expect(page.getByText(/남음$/)).toHaveCount(0);
  await expect(signupField.confirm(page)).toBeDisabled();
});

test('입력 규칙에 맞지 않으면 칸 아래 문구가 보인다', async ({ page }, testInfo) => {
  await openSignup(page);
  const email = signupField.email(page);
  await email.fill('not-an-email');
  await email.blur();
  await expect(page.getByText('이메일 주소를 확인해 주세요')).toBeVisible();
  await email.fill('someone@pyeolchim.local');
  await expect(page.getByText('이메일 주소를 확인해 주세요')).toHaveCount(0);

  const missing = getVerifiedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 비밀번호·닉네임 구간 미판정`);
  await verifyEmailThroughScreen(page, buildTestEmail(testInfo));
  const passwordRule = '영문과 숫자를 섞어 8~20자로, 띄어쓰기 없이 입력해 주세요';
  for (const invalidPassword of ['abcdefgh', '12345678', 'abc 12345', 'a1b2c3']) {
    await signupField.password(page).fill(invalidPassword);
    await signupField.password(page).blur();
    await expect(page.getByText(passwordRule)).toBeVisible();
  }
  await signupField.password(page).fill('abc!12345');
  await expect(page.getByText(passwordRule)).toHaveCount(0);
  await expect(page.getByText('영문과 숫자를 섞어 8~20자, 특수문자 가능')).toBeVisible();

  for (const invalidNickname of ['가', '닉네임 띄움', '열세글자가넘는닉네임입니다']) {
    await signupField.nickname(page).fill(invalidNickname);
    await signupField.nickname(page).blur();
    await expect(page.getByText('2~12자로 입력해 주세요')).toBeVisible();
  }
  await signupField.nickname(page).fill('이투이');
  await expect(page.getByText('2~12자로 입력해 주세요')).toHaveCount(0);
  await expect(page.getByText('모임에서 불릴 이름이에요')).toBeVisible();
});

test('이메일 인증 뒤 가입하면 로그인된 채 홈에 도착한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  const account = buildTestAccount(testInfo);

  await signupThroughScreen(page, account);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByText(TEXT.SIGNUP_SUCCEEDED, { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: `${account.nickname} 님` })).toBeVisible();
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
});

test('로그인 화면에서 가입 화면으로 간다', async ({ page }) => {
  await page.goto('/login');
  await waitForHydration(page);
  await expect(page.getByText('같이 읽을 사람을 만나러 가요')).toBeVisible();
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await expect(page.getByLabel('이메일', { exact: true })).toBeVisible();
  await expect(page.getByLabel('비밀번호', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '로그인', exact: true })).toBeVisible();

  await page.getByRole('link', { name: '이메일로 가입하기' }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/signup');
  await expect(page.getByRole('heading', { name: '가입하기' })).toBeVisible();
});

test('입력 전에는 로그인 버튼이 비활성이다', async ({ page }) => {
  await page.goto('/login');
  await waitForHydration(page);
  const submit = page.getByRole('button', { name: '로그인', exact: true });

  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription('이메일과 비밀번호를 입력해 주세요');
  await page.getByLabel('이메일', { exact: true }).fill('someone@pyeolchim.local');
  await expect(submit).toBeDisabled();
  await page.getByLabel('비밀번호', { exact: true }).fill('anything-1');
  await expect(submit).toBeEnabled();
  await expect(page.getByText('이메일과 비밀번호를 입력해 주세요')).toHaveCount(0);
});

test('처리 중에는 버튼을 다시 누를 수 없다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  // 실서버 응답이 빨라 처리 중 구간을 볼 수 없으므로 브라우저 네트워크에 지연만 건다. 응답은 실서버 것 그대로다
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 1500,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });

  await page.goto('/login');
  await waitForHydration(page);
  const loginCount = countPosts(page, API_PATH.LOGIN);
  await page.getByLabel('이메일', { exact: true }).fill(buildTestEmail(testInfo));
  await page.getByLabel('비밀번호', { exact: true }).fill('wrong-pass-1');
  const loginSubmit = page.getByRole('button', { name: '로그인', exact: true });
  const loginResponse = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await loginSubmit.click();
  await expect(loginSubmit).toHaveAttribute('aria-busy', 'true');
  await expect(loginSubmit).toBeDisabled();
  await expect(page.getByLabel('이메일', { exact: true })).toBeDisabled();
  await loginSubmit.click({ force: true });
  await loginResponse;
  expect(loginCount()).toBe(1);

  await openSignup(page);
  const issueCount = countPosts(page, API_PATH.ISSUE);
  const email = buildTestEmail(testInfo);
  await signupField.email(page).fill(email);
  const issueButton = page.getByRole('button', { name: '인증번호 받기' });
  const issueResponse = page.waitForResponse((response) => isPost(response, API_PATH.ISSUE));
  await issueButton.click();
  await expect(issueButton).toHaveAttribute('aria-busy', 'true');
  await expect(issueButton).toBeDisabled();
  await expect(signupField.email(page)).toBeDisabled();
  await expect(signupField.verificationCode(page)).toBeDisabled();
  await issueButton.click({ force: true });
  await issueResponse;
  expect(issueCount()).toBe(1);

  if (!isMailpitConfigured()) return markPartUnjudged(testInfo, `${MAILPIT_SKIP_REASON} — [가입하기] 구간 미판정`);
  const { verificationCode } = await readVerificationMail(email);
  expect((await confirmVerificationCodeThroughScreen(page, verificationCode)).status()).toBe(200);
  await fillProfileStep(page, buildTestAccount(testInfo));
  const signupCount = countPosts(page, API_PATH.SIGNUP);
  const submit = signupField.submit(page);
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await submit.click();
  await expect(submit).toHaveAttribute('aria-busy', 'true');
  await expect(signupField.password(page)).toBeDisabled();
  await expect(signupField.nickname(page)).toBeDisabled();
  await submit.click({ force: true });
  await signupResponse;
  expect(signupCount()).toBe(1);
});

test('서버 오류에도 입력이 남는다', async ({ page }, testInfo) => {
  // 실서버로 5xx 를 만들 수단이 없어 이 요청 하나만 500 봉투로 바꾼다
  await page.route(
    `**${API_PATH.LOGIN}`,
    (route) => route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } }),
    { times: 1 }
  );
  await page.goto('/login');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill('someone@pyeolchim.local');
  await page.getByLabel('비밀번호', { exact: true }).fill('anything-1');
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  await expect(page.getByText(TEXT.REQ_FAILED, { exact: true })).toBeVisible();
  await expect(page.getByLabel('이메일', { exact: true })).toHaveValue('someone@pyeolchim.local');
  await expect(page.getByLabel('비밀번호', { exact: true })).toHaveValue('anything-1');
  await expect(page).toHaveURL((url) => url.pathname === '/login');

  const missing = getVerifiedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 가입 구간 미판정`);
  const account = buildTestAccount(testInfo);
  await openSignup(page);
  await verifyEmailThroughScreen(page, account.email);
  await fillProfileStep(page, account);
  // 실서버로 5xx 를 만들 수단이 없어 이 요청 하나만 500 봉투로 바꾼다
  await page.route(
    `**${API_PATH.SIGNUP}`,
    (route) => route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } }),
    { times: 1 }
  );
  await signupField.submit(page).click();
  await expect(page.getByText(TEXT.REQ_FAILED, { exact: true })).toBeVisible();
  await expect(signupField.email(page)).toHaveValue(account.email);
  await expect(signupField.password(page)).toHaveValue(account.password);
  await expect(signupField.nickname(page)).toHaveValue(account.nickname);
  await expect(signupField.allAgreed(page)).toBeChecked();
  await expect(signupField.submit(page)).toBeEnabled();
});

test('로그인 뒤 원래 화면으로 돌아간다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const seed = readSeedAccount();
  test.skip(seed === null, SEED_SKIP_REASON);

  await page.goto('/?from=e2e');
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/?from=e2e');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(seed!.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(seed!.password);
  const loginResponse = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  expect((await loginResponse).status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/' && url.search === '?from=e2e');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

  await page.context().clearCookies();
  expect((await loginThroughScreen(page, seed!)).status).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/' && url.search === '');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
});

test('만료 뒤 머문 화면이 복구된다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const seed = readSeedAccount();
  test.skip(seed === null, SEED_SKIP_REASON);
  test.setTimeout(180_000);
  const login = await loginThroughScreen(page, seed!);
  expect(login.status).toBe(200);
  const accessExpiresInSeconds = login.body.data?.accessExpiresInSeconds ?? Number.POSITIVE_INFINITY;
  test.skip(accessExpiresInSeconds > 60, `액세스 TTL 이 길어 만료를 만들 수 없다 (accessExpiresInSeconds=${accessExpiresInSeconds})`);
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

  const refreshCount = countPosts(page, API_PATH.REFRESH);
  await page.waitForTimeout((Math.max(accessExpiresInSeconds, SESSION_STALE_SECONDS) + 2) * 1000);
  const recovered = page.waitForResponse(
    (response) => new URL(response.url()).pathname === API_PATH.SESSION && response.status() === 200
  );
  // 다시 보이게 된 화면이 낡은 세션을 다시 불러오는 시점을 만든다
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
  await recovered;

  expect(refreshCount()).toBe(1);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
});

test('만료 뒤 새로고침이 로그인 상태로 복구된다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const seed = readSeedAccount();
  test.skip(seed === null, SEED_SKIP_REASON);
  expect((await loginThroughScreen(page, seed!)).status).toBe(200);
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

  // 액세스 토큰은 메모리에만 있어 새로고침이 곧 액세스 만료 상태다
  const refreshCount = countPosts(page, API_PATH.REFRESH);
  await page.reload();
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
  expect(refreshCount()).toBe(1);
});

test('리프레시가 죽으면 루프 없이 비로그인으로 수렴한다', async ({ page, context }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const seed = readSeedAccount();
  test.skip(seed === null, SEED_SKIP_REASON);
  expect((await loginThroughScreen(page, seed!)).status).toBe(200);
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
  expect((await context.cookies()).some((cookie) => cookie.name === 'session_marker')).toBe(true);
  await context.addCookies([
    { name: 'refresh_token', value: 'e2e-dead-refresh-token', domain: 'localhost', path: '/v1/auth' },
  ]);

  let documentRequests = 0;
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documentRequests += 1;
  });
  const refreshResponse = page.waitForResponse((response) => isPost(response, API_PATH.REFRESH));
  await page.goto('/');
  expect((await refreshResponse).status()).toBe(401);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await page.waitForTimeout(3000);

  expect(documentRequests).toBeLessThanOrEqual(2);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await expect(page.getByRole('banner').getByRole('link', { name: '로그인' })).toBeVisible();
  expect((await context.cookies()).some((cookie) => cookie.name === 'session_marker')).toBe(false);
});

test('로그아웃하면 보호 화면이 닫힌다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const seed = readSeedAccount();
  test.skip(seed === null, SEED_SKIP_REASON);
  expect((await loginThroughScreen(page, seed!)).status).toBe(200);
  const logout = page.getByRole('button', { name: '로그아웃' });
  await expect(logout).toBeVisible();

  const logoutResponse = page.waitForResponse((response) => isPost(response, API_PATH.LOGOUT));
  await logout.click();
  expect((await logoutResponse).status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await expect(page.getByRole('banner').getByRole('link', { name: '로그인' })).toBeVisible();

  await page.goto('/');
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/');
});

test('375 폭에서 가로 스크롤이 없다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const [path, title] of [
    ['/login', '로그인'],
    ['/signup', '가입하기'],
  ] as const) {
    await page.goto(path);
    await waitForHydration(page);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow, `${path} 의 가로 넘침(px)`).toBe(0);
  }
});

test('첫 주소는 로그인 상태에 따라 갈린다', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/');
  await expect(page.getByRole('banner').getByRole('link', { name: '펼침' })).toHaveAttribute('href', '/');

  const seed = readSeedAccount();
  if (!isBackendLive()) return markPartUnjudged(testInfo, `${BACKEND_SKIP_REASON} — 로그인 뒤 구간 미판정`);
  if (seed === null) return markPartUnjudged(testInfo, `${SEED_SKIP_REASON} — 로그인 뒤 구간 미판정`);

  const sessionResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === API_PATH.SESSION && response.status() === 200
  );
  expect((await loginThroughScreen(page, seed)).status).toBe(200);
  const { data } = (await (await sessionResponse).json()) as ApiResponse<{ nickname: string }>;
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('heading', { name: `${data!.nickname} 님` })).toBeVisible();
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

  await page.getByRole('banner').getByRole('link', { name: '펼침' }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('heading', { name: `${data!.nickname} 님` })).toBeVisible();
});
