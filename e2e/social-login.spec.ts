import { expect, test, type Page, type Response, type TestInfo } from '@playwright/test';

import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import {
  submitFakeSocialProvider,
  type FakeSocialProviderAction,
  type FakeSocialProviderFormValues,
} from './helpers/fake-social-provider';
import { waitForHydration } from './helpers/hydration';
import { MAILPIT_SKIP_REASON, isMailpitConfigured, readVerificationMail } from './helpers/mailpit';

const SOCIAL_FLOW_TIMEOUT_MS = 120_000;
const NO_MESSAGE_WAIT_DURATION_MS = 500;

const SOCIAL_BUTTON = {
  kakao: '카카오 로그인',
  naver: '네이버 로그인',
  google: 'Google로 로그인',
} as const;

type ProviderSegment = keyof typeof SOCIAL_BUTTON;

const API_PATH = {
  SOCIAL_AUTHORIZATION: (provider: ProviderSegment) => `/v1/auth/social/${provider}/authorization`,
  SOCIAL_LOGIN: (provider: ProviderSegment) => `/v1/auth/social/${provider}/login`,
  SOCIAL_SIGNUP: '/v1/auth/social/signup',
  ISSUE: '/v1/auth/email-verifications',
  CONFIRM: '/v1/auth/email-verifications/confirm',
  SIGNUP: '/v1/auth/signup',
  REFRESH: '/v1/auth/refresh',
  LOGOUT: '/v1/auth/logout',
} as const;

const ERROR_CODE = {
  SUCCESS: '000000',
  SOCIAL_PROVIDER_FAILED: '100011',
  SOCIAL_LOGIN_CANCELLED: '100012',
  SOCIAL_EMAIL_NOT_PROVIDED: '100013',
  SOCIAL_SIGNUP_REQUIRED: '100014',
  EMAIL_REGISTERED_WITH_OTHER_SIGNUP_METHOD: '100015',
} as const;

const TEXT = {
  SOCIAL_LOGIN_FAILED: '로그인하지 못했어요. 다시 시도해 주세요',
  SOCIAL_EMAIL_NOT_PROVIDED: '이메일 제공에 동의해야 가입할 수 있어요. 다시 시도해 주세요',
  SIGNUP_SUCCEEDED: '가입했어요. 환영해요',
  NICKNAME_RULE: '2~12자로 입력해 주세요',
  SUBMIT_REASON_AGREEMENTS: '필수 항목에 동의해 주세요',
  SOCIAL_STEP_PROFILE: '정보 입력',
  EMAIL_VERIFIED: '인증을 마쳤어요',
} as const;

interface ApiResponse<T> {
  code: string;
  data: T | null;
}

interface SocialAccount {
  providerUserId: string;
  email: string;
  name: string;
}

// 병렬 워커가 같은 제공자 식별자나 이메일을 쓰면 가입 갈래와 로그인 갈래가 섞인다
function buildUniqueToken(testInfo: TestInfo): string {
  return `${testInfo.workerIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildSocialAccount(testInfo: TestInfo): SocialAccount {
  const token = buildUniqueToken(testInfo);
  return { providerUserId: `e2e-social-${token}`, email: `e2e-social-${token}@pyeolchim.local`, name: '소셜이투이' };
}

function countPosts(page: Page, path: string): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === path) count += 1;
  });
  return () => count;
}

async function readCode(response: Response): Promise<string> {
  return ((await response.json()) as ApiResponse<unknown>).code;
}

async function openLogin(page: Page, path = '/login'): Promise<void> {
  await page.goto(path);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await waitForHydration(page);
}

async function clickSocialButton(page: Page, provider: ProviderSegment): Promise<void> {
  const authorizationResponse = page.waitForResponse((response) =>
    isPost(response, API_PATH.SOCIAL_AUTHORIZATION(provider))
  );
  await page.getByRole('button', { name: SOCIAL_BUTTON[provider], exact: true }).click();
  expect((await authorizationResponse).status()).toBe(200);
}

async function socialLoginThroughScreen(
  page: Page,
  provider: ProviderSegment,
  action: FakeSocialProviderAction,
  formValues: FakeSocialProviderFormValues
): Promise<Response> {
  await clickSocialButton(page, provider);
  const loginResponse = page.waitForResponse((response) => isPost(response, API_PATH.SOCIAL_LOGIN(provider)));
  await submitFakeSocialProvider(page, action, formValues);
  return loginResponse;
}

async function reachSocialSignup(page: Page, provider: ProviderSegment, account: SocialAccount): Promise<void> {
  const loginResponse = await socialLoginThroughScreen(page, provider, 'approve', account);
  expect(loginResponse.status()).toBe(200);
  expect(await readCode(loginResponse)).toBe(ERROR_CODE.SOCIAL_SIGNUP_REQUIRED);
  await expect(page).toHaveURL((url) => url.pathname === '/signup' && url.searchParams.get('variant') === 'social');
  await waitForHydration(page);
}

async function completeSocialSignup(page: Page): Promise<void> {
  await page.getByRole('checkbox', { name: '전체 동의' }).click();
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SOCIAL_SIGNUP));
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  expect((await signupResponse).status()).toBe(200);
}

async function socialSignupThroughScreen(page: Page, provider: ProviderSegment, account: SocialAccount): Promise<void> {
  await openLogin(page);
  await reachSocialSignup(page, provider, account);
  await completeSocialSignup(page);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
}

async function logoutThroughScreen(page: Page): Promise<void> {
  const logoutResponse = page.waitForResponse((response) => isPost(response, API_PATH.LOGOUT));
  await page.getByRole('button', { name: '로그아웃' }).click();
  expect((await logoutResponse).status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await waitForHydration(page);
}

async function signupWithEmailThroughScreen(page: Page, email: string): Promise<void> {
  await page.goto('/signup');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(email);
  const issueResponse = page.waitForResponse((response) => isPost(response, API_PATH.ISSUE));
  await page.getByRole('button', { name: '인증번호 받기', exact: true }).click();
  expect((await issueResponse).status()).toBe(200);
  const { verificationCode } = await readVerificationMail(email);
  await page.getByLabel('인증번호 6자리').fill(verificationCode);
  const confirmResponse = page.waitForResponse((response) => isPost(response, API_PATH.CONFIRM));
  await page.getByRole('button', { name: '확인', exact: true }).click();
  expect((await confirmResponse).status()).toBe(200);
  await expect(page.getByText(TEXT.EMAIL_VERIFIED)).toBeVisible();
  await page.getByLabel('비밀번호', { exact: true }).fill('e2e-pass-1');
  await page.getByLabel('닉네임', { exact: true }).fill('이투이');
  await page.getByRole('checkbox', { name: '전체 동의' }).click();
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  expect((await signupResponse).status()).toBe(200);
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
}

test('로그인 화면에 소셜 버튼이 순서대로 보인다', async ({ page }) => {
  await openLogin(page);
  const socialButtons = page.getByRole('button', { name: /^(카카오 로그인|네이버 로그인|Google로 로그인)$/ });
  await expect(socialButtons).toHaveText([SOCIAL_BUTTON.kakao, SOCIAL_BUTTON.naver, SOCIAL_BUTTON.google]);
  for (const name of Object.values(SOCIAL_BUTTON)) {
    await expect(page.getByRole('button', { name, exact: true })).toBeEnabled();
  }

  const divider = page.getByText('또는 이메일로', { exact: true });
  const emailInput = page.getByLabel('이메일', { exact: true });
  await expect(divider).toBeVisible();
  await expect(emailInput).toBeVisible();
  const googleBox = await page.getByRole('button', { name: SOCIAL_BUTTON.google, exact: true }).boundingBox();
  const dividerBox = await divider.boundingBox();
  const emailBox = await emailInput.boundingBox();
  expect(googleBox!.y + googleBox!.height).toBeLessThanOrEqual(dividerBox!.y);
  expect(dividerBox!.y + dividerBox!.height).toBeLessThanOrEqual(emailBox!.y);
});

test('소셜 로그인 뒤 원래 화면으로 돌아간다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.setTimeout(SOCIAL_FLOW_TIMEOUT_MS);
  const account = buildSocialAccount(testInfo);
  await socialSignupThroughScreen(page, 'kakao', account);
  await logoutThroughScreen(page);

  await openLogin(page, '/?from=e2e');
  await expect(page).toHaveURL((url) => url.searchParams.get('returnTo') === '/?from=e2e');
  const returnedLogin = await socialLoginThroughScreen(page, 'kakao', 'approve', account);
  expect(returnedLogin.status()).toBe(200);
  expect(await readCode(returnedLogin)).toBe(ERROR_CODE.SUCCESS);
  await expect(page).toHaveURL((url) => url.pathname === '/' && url.search === '?from=e2e');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

  await logoutThroughScreen(page);
  const homeLogin = await socialLoginThroughScreen(page, 'kakao', 'approve', account);
  expect(await readCode(homeLogin)).toBe(ERROR_CODE.SUCCESS);
  await expect(page).toHaveURL((url) => url.pathname === '/' && url.search === '');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
});

test('처음 온 소셜 사용자는 가입 정보 화면으로 간다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  await openLogin(page);
  await reachSocialSignup(page, 'kakao', buildSocialAccount(testInfo));
  await expect(page.getByRole('heading', { name: '가입하기' })).toBeVisible();
  await expect(page.getByText(TEXT.SOCIAL_STEP_PROFILE, { exact: true })).toBeVisible();
});

test('소셜 가입 화면에는 이메일과 비밀번호 칸이 없다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const account = buildSocialAccount(testInfo);
  await openLogin(page);
  await reachSocialSignup(page, 'naver', account);

  const steps = page.getByRole('list', { name: '가입 단계' }).getByRole('listitem');
  await expect(steps).toHaveText([TEXT.SOCIAL_STEP_PROFILE]);
  await expect(page.getByLabel('닉네임', { exact: true })).toHaveValue(account.name);
  await expect(page.getByLabel('이메일', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('인증번호 6자리')).toHaveCount(0);
  await expect(page.getByLabel('비밀번호', { exact: true })).toHaveCount(0);
});

test('소셜 가입은 필수 동의 전에는 가입하기가 비활성이다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const overLongName = '가나다라마바사아자차카타파';
  await openLogin(page);
  await reachSocialSignup(page, 'google', { ...buildSocialAccount(testInfo), name: overLongName });

  const nickname = page.getByLabel('닉네임', { exact: true });
  const submit = page.getByRole('button', { name: '가입하기', exact: true });
  const reason = page.getByText(TEXT.SUBMIT_REASON_AGREEMENTS, { exact: true });
  const nicknameRule = page.getByText(TEXT.NICKNAME_RULE, { exact: true });
  await expect(nickname).toHaveValue(overLongName);
  await expect(nicknameRule).toBeVisible();
  await expect(submit).toBeDisabled();
  await expect(reason).toBeVisible();

  await page.getByRole('checkbox', { name: '전체 동의' }).click();
  await expect(reason).toHaveCount(0);
  await expect(submit).toBeDisabled();
  await expect(nicknameRule).toBeVisible();

  await nickname.fill('');
  await nickname.blur();
  await expect(nicknameRule).toBeVisible();
  await expect(submit).toBeDisabled();

  await nickname.fill('소셜이투이');
  await nickname.blur();
  await expect(nicknameRule).toHaveCount(0);
  await expect(submit).toBeEnabled();

  await page.getByRole('checkbox', { name: '[필수] 이용약관' }).click();
  await expect(submit).toBeDisabled();
  await expect(reason).toBeVisible();
});

test('소셜 가입을 마치면 로그인된 채 도착한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.setTimeout(SOCIAL_FLOW_TIMEOUT_MS);
  const account = buildSocialAccount(testInfo);
  await openLogin(page);
  await reachSocialSignup(page, 'kakao', account);
  await completeSocialSignup(page);
  await expect(page.getByText(TEXT.SIGNUP_SUCCEEDED)).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

  await logoutThroughScreen(page);
  const visitedPaths: string[] = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) visitedPaths.push(new URL(frame.url()).pathname);
  });
  const againLogin = await socialLoginThroughScreen(page, 'kakao', 'approve', account);
  expect(againLogin.status()).toBe(200);
  expect(await readCode(againLogin)).toBe(ERROR_CODE.SUCCESS);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
  expect(visitedPaths).toContain('/');
  expect(visitedPaths).not.toContain('/signup');
});

test('다른 방법으로 가입한 이메일이면 그 방법을 알려 준다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.setTimeout(SOCIAL_FLOW_TIMEOUT_MS);
  const kakaoAccount = buildSocialAccount(testInfo);
  const naverAccount = { ...buildSocialAccount(testInfo), email: kakaoAccount.email };
  await socialSignupThroughScreen(page, 'kakao', kakaoAccount);
  await logoutThroughScreen(page);

  const openAlert = async () => {
    const naverLogin = await socialLoginThroughScreen(page, 'naver', 'approve', naverAccount);
    expect(naverLogin.status()).toBe(409);
    expect(await readCode(naverLogin)).toBe(ERROR_CODE.EMAIL_REGISTERED_WITH_OTHER_SIGNUP_METHOD);
    await expect(page).toHaveURL((url) => url.pathname === '/login');
    const alert = page.getByRole('alertdialog');
    await expect(alert).toBeVisible();
    return alert;
  };

  const alert = await openAlert();
  await expect(alert.getByText('이 이메일은 카카오로 가입되어 있어요.', { exact: true })).toBeVisible();
  await expect(alert.getByText('카카오로 로그인할까요?', { exact: true })).toBeVisible();
  await expect(alert.getByRole('button')).toHaveText(['닫기', SOCIAL_BUTTON.kakao]);

  await page.keyboard.press('Escape');
  await page.mouse.click(10, 10);
  await page.waitForTimeout(NO_MESSAGE_WAIT_DURATION_MS);
  await expect(alert).toBeVisible();

  await alert.getByRole('button', { name: '닫기', exact: true }).click();
  await expect(alert).toHaveCount(0);

  const reopenedAlert = await openAlert();
  const kakaoAuthorization = page.waitForResponse((response) =>
    isPost(response, API_PATH.SOCIAL_AUTHORIZATION('kakao'))
  );
  await reopenedAlert.getByRole('button', { name: SOCIAL_BUTTON.kakao, exact: true }).click();
  expect((await kakaoAuthorization).status()).toBe(200);
  await page.waitForURL(/\/local\/social-providers\/kakao\/authorize/);
});

test('소셜 로그인이 실패하면 다시 시도하라고 한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.setTimeout(SOCIAL_FLOW_TIMEOUT_MS);
  await openLogin(page);
  for (const action of ['provider-error', 'token-failure'] as const) {
    const failedLogin = await socialLoginThroughScreen(page, 'kakao', action, buildSocialAccount(testInfo));
    expect(failedLogin.status(), action).toBe(503);
    expect(await readCode(failedLogin), action).toBe(ERROR_CODE.SOCIAL_PROVIDER_FAILED);
    await expect(page).toHaveURL((url) => url.pathname === '/login');
    await expect(page.getByText(TEXT.SOCIAL_LOGIN_FAILED, { exact: true }), action).toBeVisible();
    await waitForHydration(page);
  }
});

test('소셜 로그인 세션도 만료 뒤 새로고침이 복구된다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.setTimeout(SOCIAL_FLOW_TIMEOUT_MS);
  const account = buildSocialAccount(testInfo);
  await socialSignupThroughScreen(page, 'kakao', account);
  await logoutThroughScreen(page);
  const socialLogin = await socialLoginThroughScreen(page, 'kakao', 'approve', account);
  expect(await readCode(socialLogin)).toBe(ERROR_CODE.SUCCESS);
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

  // 액세스 토큰은 메모리에만 있어 새로고침이 곧 액세스 만료 상태다
  const refreshCount = countPosts(page, API_PATH.REFRESH);
  await page.reload();
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
  expect(refreshCount()).toBe(1);
});

test('이메일로 가입한 이메일이면 이메일 로그인으로 안내한다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(SOCIAL_FLOW_TIMEOUT_MS);
  const account = buildSocialAccount(testInfo);
  await signupWithEmailThroughScreen(page, account.email);
  await logoutThroughScreen(page);

  const kakaoLogin = await socialLoginThroughScreen(page, 'kakao', 'approve', account);
  expect(kakaoLogin.status()).toBe(409);
  expect(await readCode(kakaoLogin)).toBe(ERROR_CODE.EMAIL_REGISTERED_WITH_OTHER_SIGNUP_METHOD);
  const alert = page.getByRole('alertdialog');
  await expect(alert).toBeVisible();
  await expect(alert.getByText('이 이메일은 이메일로 가입되어 있어요.', { exact: true })).toBeVisible();
  await expect(alert.getByText('이메일로 로그인할까요?', { exact: true })).toBeVisible();
  await expect(alert.getByRole('button')).toHaveText(['닫기', '이메일로 로그인']);

  await alert.getByRole('button', { name: '이메일로 로그인', exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(page.getByLabel('이메일', { exact: true })).toHaveValue(account.email);
});

test('제공자가 이메일을 주지 않으면 가입을 막는다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  await openLogin(page);
  const noEmailLogin = await socialLoginThroughScreen(page, 'kakao', 'approve', {
    ...buildSocialAccount(testInfo),
    email: '',
  });
  expect(noEmailLogin.status()).toBe(400);
  expect(await readCode(noEmailLogin)).toBe(ERROR_CODE.SOCIAL_EMAIL_NOT_PROVIDED);
  await expect(page).toHaveURL((url) => url.pathname === '/login');
  await expect(page.getByText(TEXT.SOCIAL_EMAIL_NOT_PROVIDED, { exact: true })).toBeVisible();
});

test('제공자 동의를 취소하면 문구 없이 로그인 화면으로 돌아온다', async ({ page }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  await openLogin(page);
  const cancelledLogin = await socialLoginThroughScreen(page, 'kakao', 'cancel', buildSocialAccount(testInfo));
  expect(cancelledLogin.status()).toBe(400);
  expect(await readCode(cancelledLogin)).toBe(ERROR_CODE.SOCIAL_LOGIN_CANCELLED);
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.search === '');
  await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
  await waitForHydration(page);

  // 안내 문구는 하이드레이션 뒤 효과에서 붙으므로 그 뒤에 잠시 기다려야 '없음' 이 판정이 된다
  await page.waitForTimeout(NO_MESSAGE_WAIT_DURATION_MS);
  await expect(page.getByText(TEXT.SOCIAL_LOGIN_FAILED, { exact: true })).toHaveCount(0);
  await expect(page.getByText(TEXT.SOCIAL_EMAIL_NOT_PROVIDED, { exact: true })).toHaveCount(0);
});
