import { expect, test, type Page } from '@playwright/test';

import {
  buildTestAccount,
  buildTestEmail,
  confirmVerificationCodeThroughScreen,
  isBackendLive,
  issueVerificationCodeThroughScreen,
  loginThroughScreen,
  markPartUnjudged,
  readSeedAccount,
  SEED_SKIP_REASON,
  signupThroughScreen,
  verifyEmailThroughScreen,
  waitForHydration,
} from './helpers/auth';
import { isMailpitConfigured, MAILPIT_SKIP_REASON, readVerificationCode } from './helpers/mailpit';

const BACKEND_SKIP_REASON = '페어 백엔드 필요';
const VERIFY_FIRST = '인증번호를 먼저 확인해 주세요';
const AGREEMENTS_REQUIRED = '필수 항목에 동의해 주세요';
const PASSWORD_RULE = '영문과 숫자를 섞어 8~20자로, 띄어쓰기 없이 입력해 주세요';
const AGREEMENT_LABELS = [
  '[필수] 만 14세 이상이에요',
  '[필수] 이용약관',
  '[필수] 개인정보 수집·이용',
  '[선택] 이메일로 알림 받기',
];
// 앱 QueryClient 의 staleTime 이 30초라, 그 전에는 화면에 돌아와도 세션 조회가 다시 나가지 않는다
const SESSION_STALE_SECONDS = 30;

function unjudgedReasonAfterVerification(): string | null {
  if (!isBackendLive()) return `${BACKEND_SKIP_REASON} — 인증 뒤 구간 미판정`;
  if (!isMailpitConfigured()) return `${MAILPIT_SKIP_REASON} — 인증 뒤 구간 미판정`;
  return null;
}

function countRefreshRequests(page: Page): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/v1/auth/refresh') count += 1;
  });
  return () => count;
}

async function buildWrongVerificationCode(email: string): Promise<string> {
  if (!isMailpitConfigured()) return '000000';
  const issued = await readVerificationCode(email);
  return issued === '000000' ? '000001' : '000000';
}

test.describe('가입 화면', () => {
  test('필수 항목이 빠지면 가입하기가 비활성이다', async ({ page }, testInfo) => {
    await page.goto('/signup');
    await waitForHydration(page);
    const submit = page.getByRole('button', { name: '가입하기', exact: true });
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveAccessibleDescription(VERIFY_FIRST);
    await expect(page.getByText(VERIFY_FIRST, { exact: true })).toHaveCount(1);

    const unjudged = unjudgedReasonAfterVerification();
    if (unjudged) return markPartUnjudged(testInfo, unjudged);

    await verifyEmailThroughScreen(page, buildTestEmail(testInfo));
    await expect(submit).toHaveAccessibleDescription(PASSWORD_RULE);
    await page.getByLabel('비밀번호', { exact: true }).fill('e2e-pass-1');
    await page.getByLabel('닉네임', { exact: true }).fill('이투이');
    await expect(submit).toHaveAccessibleDescription(AGREEMENTS_REQUIRED);

    await page.getByRole('checkbox', { name: '전체 동의' }).click();
    for (const label of AGREEMENT_LABELS) {
      await expect(page.getByRole('checkbox', { name: label })).toBeChecked();
    }
    await expect(submit).toBeEnabled();

    await page.getByRole('checkbox', { name: '[필수] 이용약관' }).click();
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveAccessibleDescription(AGREEMENTS_REQUIRED);
  });

  test('인증 전에는 아래 칸이 비활성이다', async ({ page }, testInfo) => {
    await page.goto('/signup');
    await waitForHydration(page);
    const password = page.getByLabel('비밀번호', { exact: true });
    const nickname = page.getByLabel('닉네임', { exact: true });
    const allAgreed = page.getByRole('checkbox', { name: '전체 동의' });
    const currentStep = page.locator('[aria-current="step"]');

    await expect(page.getByLabel('이메일', { exact: true })).toBeEnabled();
    await expect(password).toBeDisabled();
    await expect(nickname).toBeDisabled();
    await expect(allAgreed).toBeDisabled();
    await expect(password).toHaveAccessibleDescription(new RegExp(VERIFY_FIRST));
    await expect(currentStep).toHaveText('1 이메일 인증');
    await expect(page.getByText(VERIFY_FIRST, { exact: true })).toBeVisible();

    const unjudged = unjudgedReasonAfterVerification();
    if (unjudged) return markPartUnjudged(testInfo, unjudged);

    await verifyEmailThroughScreen(page, buildTestEmail(testInfo));
    await expect(password).toBeEnabled();
    await expect(nickname).toBeEnabled();
    await expect(allAgreed).toBeEnabled();
    await expect(currentStep).toHaveText('2 정보 입력');
    await expect(page.getByText(VERIFY_FIRST)).toHaveCount(0);
  });

  test('인증번호 6자리를 넣어야 확인할 수 있다', async ({ page }, testInfo) => {
    await page.goto('/signup');
    await waitForHydration(page);
    const verificationCode = page.getByLabel('인증번호 6자리');
    const confirm = page.getByRole('button', { name: '확인', exact: true });

    await verificationCode.fill('12345');
    await expect(verificationCode).toHaveValue('12345');
    await expect(confirm).toBeDisabled();
    await verificationCode.fill('123456');
    await expect(confirm).toBeEnabled();

    const unjudged = unjudgedReasonAfterVerification();
    if (unjudged) return markPartUnjudged(testInfo, unjudged);

    await verificationCode.fill('');
    await verifyEmailThroughScreen(page, buildTestEmail(testInfo));
    await expect(page.getByLabel('이메일', { exact: true })).toBeDisabled();
    await expect(verificationCode).toBeDisabled();
  });
});

test.describe('가입 — 백엔드', () => {
  test.skip(process.env.E2E_BACKEND !== 'live', BACKEND_SKIP_REASON);

  test('틀린 인증번호는 오류 문구를 보인다', async ({ page }, testInfo) => {
    const email = buildTestEmail(testInfo);
    await page.goto('/signup');
    await waitForHydration(page);
    expect((await issueVerificationCodeThroughScreen(page, email)).status()).toBe(200);

    const response = await confirmVerificationCodeThroughScreen(page, await buildWrongVerificationCode(email));
    expect(response.status()).toBe(400);
    await expect(page.getByText('인증번호가 맞지 않아요')).toBeVisible();
  });

  test('이미 가입된 이메일은 가입할 수 없다', async ({ page }) => {
    const seed = readSeedAccount();
    test.skip(seed === null, SEED_SKIP_REASON);
    await page.goto('/signup');
    await waitForHydration(page);

    const response = await issueVerificationCodeThroughScreen(page, seed!.email);
    expect(response.status()).toBe(409);
    await expect(page.getByText('이미 가입된 이메일이에요. 로그인해 주세요')).toBeVisible();
  });

  test('인증번호를 받으면 다시 받기는 1분 동안 비활성이다', async ({ page }, testInfo) => {
    await page.goto('/signup');
    await waitForHydration(page);
    const response = await issueVerificationCodeThroughScreen(page, buildTestEmail(testInfo));
    expect(response.status()).toBe(200);

    const resend = page.getByRole('button', { name: '다시 받기' });
    await expect(resend).toBeVisible();
    await expect(resend).toBeDisabled();
    await expect(page.getByText('1분 뒤에 다시 받을 수 있어요')).toBeVisible();
    await expect(page.getByText(/^\d{2}:\d{2} 남음$/)).toBeVisible();
  });

  test('인증번호 시간이 지나면 만료 문구가 보인다', async ({ page }, testInfo) => {
    // 5분 만료를 실제로 기다리지 않도록 화면의 시계를 앞당긴다
    await page.clock.install();
    await page.goto('/signup');
    await waitForHydration(page);
    const response = await issueVerificationCodeThroughScreen(page, buildTestEmail(testInfo));
    expect(response.status()).toBe(200);
    const { data } = (await response.json()) as { data: { expiresInSeconds: number } };

    const confirm = page.getByRole('button', { name: '확인', exact: true });
    const remainingTime = page.getByText(/^\d{2}:\d{2} 남음$/);
    await expect(remainingTime).toBeVisible();
    await page.getByLabel('인증번호 6자리').fill('123456');
    await expect(confirm).toBeEnabled();

    await page.clock.runFor((data.expiresInSeconds + 1) * 1000);
    await expect(page.getByText('시간이 지났어요. 다시 받아 주세요')).toBeVisible();
    await expect(remainingTime).toHaveCount(0);
    await expect(confirm).toBeDisabled();
  });

  test('5번 틀리면 다시 받으라는 문구를 보인다', async ({ page }, testInfo) => {
    const email = buildTestEmail(testInfo);
    await page.goto('/signup');
    await waitForHydration(page);
    expect((await issueVerificationCodeThroughScreen(page, email)).status()).toBe(200);
    const wrongVerificationCode = await buildWrongVerificationCode(email);

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      expect((await confirmVerificationCodeThroughScreen(page, wrongVerificationCode)).status()).toBe(400);
      await expect(page.getByText('인증번호가 맞지 않아요')).toBeVisible();
    }
    expect((await confirmVerificationCodeThroughScreen(page, wrongVerificationCode)).status()).toBe(400);
    await expect(page.getByText('5번 틀려서 이 번호는 쓸 수 없어요. 다시 받아 주세요')).toBeVisible();
  });

  test('이메일 인증 뒤 가입하면 로그인된 채 홈에 도착한다', async ({ page }, testInfo) => {
    test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
    const account = buildTestAccount(testInfo);

    await signupThroughScreen(page, account);
    await expect(page).toHaveURL((url) => url.pathname === '/');
    await expect(page.getByText('가입했어요. 환영해요')).toBeVisible();
    await expect(page.getByRole('banner').getByText(account.nickname)).toBeVisible();
    await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
  });
});

test.describe('로그인 화면', () => {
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

  test('헤더가 로그인 상태를 보인다', async ({ page }, testInfo) => {
    await page.goto('/login');
    await waitForHydration(page);
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: '로그인' })).toBeVisible();
    await expect(header.getByRole('link', { name: '회원가입' })).toBeVisible();
    await expect(header.getByRole('link', { name: '펼침' })).toHaveAttribute('href', '/');
    await expect(header.getByRole('button', { name: '로그아웃' })).toHaveCount(0);

    const seed = readSeedAccount();
    if (!isBackendLive()) return markPartUnjudged(testInfo, `${BACKEND_SKIP_REASON} — 로그인 뒤 구간 미판정`);
    if (seed === null) return markPartUnjudged(testInfo, `${SEED_SKIP_REASON} — 로그인 뒤 구간 미판정`);

    const sessionResponse = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/v1/session/me' && response.status() === 200
    );
    expect((await loginThroughScreen(page, seed)).status).toBe(200);
    const { data } = (await (await sessionResponse).json()) as { data: { nickname: string } };

    await expect(header.getByText(data.nickname)).toBeVisible();
    await expect(header.getByRole('button', { name: '로그아웃' })).toBeVisible();
    await expect(header.getByRole('link', { name: '회원가입' })).toHaveCount(0);
    await header.getByRole('link', { name: '펼침' }).click();
    await expect(page).toHaveURL((url) => url.pathname === '/');
    await expect(header.getByText(data.nickname)).toBeVisible();
  });
});

test.describe('로그인 — 백엔드', () => {
  test.skip(process.env.E2E_BACKEND !== 'live', BACKEND_SKIP_REASON);

  test('틀린 자격증명은 같은 문구로 실패한다', async ({ page }, testInfo) => {
    const unknown = await loginThroughScreen(page, { email: buildTestEmail(testInfo), password: 'wrong-pass-1' });
    expect(unknown.status).toBe(401);
    await expect(page.getByText('이메일 또는 비밀번호가 맞지 않아요')).toBeVisible();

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
    await expect(page.getByText('이메일 또는 비밀번호가 맞지 않아요')).toBeVisible();
  });

  test.describe('시드 계정', () => {
    const seed = readSeedAccount();
    test.skip(seed === null, SEED_SKIP_REASON);

    test('로그인 뒤 원래 화면으로 돌아간다', async ({ page }) => {
      await page.goto('/?from=e2e');
      await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/?from=e2e');

      await waitForHydration(page);
      await page.getByLabel('이메일', { exact: true }).fill(seed!.email);
      await page.getByLabel('비밀번호', { exact: true }).fill(seed!.password);
      await page.getByRole('button', { name: '로그인', exact: true }).click();
      await expect(page).toHaveURL((url) => url.pathname === '/' && url.search === '?from=e2e');
      await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

      await page.context().clearCookies();
      expect((await loginThroughScreen(page, seed!)).status).toBe(200);
      await expect(page).toHaveURL((url) => url.pathname === '/' && url.search === '');
    });

    // 회귀: 비로그인 때 받은 '/ → /login' 리다이렉트가 라우터 캐시에 남으면 로그인 뒤 홈 이동이 로그인 화면으로 되돌아온다
    test('비로그인으로 로고를 누른 뒤 로그인하면 홈에 도착한다', async ({ page }) => {
      await page.goto('/login');
      await waitForHydration(page);
      await page.getByRole('banner').getByRole('link', { name: '펼침' }).click();
      await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/');

      await waitForHydration(page);
      await page.getByLabel('이메일', { exact: true }).fill(seed!.email);
      await page.getByLabel('비밀번호', { exact: true }).fill(seed!.password);
      await page.getByRole('button', { name: '로그인', exact: true }).click();
      await expect(page).toHaveURL((url) => url.pathname === '/');
      await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
    });

    test('만료 뒤 머문 화면이 복구된다', async ({ page }) => {
      test.setTimeout(180_000);
      const login = await loginThroughScreen(page, seed!);
      expect(login.status).toBe(200);
      const ttl = login.body.data?.accessExpiresInSeconds ?? Number.POSITIVE_INFINITY;
      test.skip(ttl > 60, `액세스 TTL 이 길어 만료를 만들 수 없다 (accessExpiresInSeconds=${ttl})`);
      await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

      const refreshCount = countRefreshRequests(page);
      await page.waitForTimeout((Math.max(ttl, SESSION_STALE_SECONDS) + 2) * 1000);
      const recovered = page.waitForResponse(
        (response) => new URL(response.url()).pathname === '/v1/session/me' && response.status() === 200
      );
      await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
      await recovered;

      expect(refreshCount()).toBe(1);
      await expect(page).toHaveURL((url) => url.pathname === '/');
      await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
    });

    test('만료 뒤 새로고침이 로그인 상태로 복구된다', async ({ page }) => {
      expect((await loginThroughScreen(page, seed!)).status).toBe(200);
      await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();

      const refreshCount = countRefreshRequests(page);
      await page.reload();
      await expect(page).toHaveURL((url) => url.pathname === '/');
      await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
      expect(refreshCount()).toBe(1);
    });

    test('리프레시가 죽으면 루프 없이 비로그인으로 수렴한다', async ({ page, context }) => {
      expect((await loginThroughScreen(page, seed!)).status).toBe(200);
      await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
      await context.addCookies([
        { name: 'refresh_token', value: 'e2e-dead-refresh-token', domain: 'localhost', path: '/v1/auth' },
      ]);

      let documentRequests = 0;
      page.on('request', (request) => {
        if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documentRequests += 1;
      });
      await page.goto('/');
      await expect(page).toHaveURL((url) => url.pathname === '/login');
      await page.waitForTimeout(3000);

      expect(documentRequests).toBeLessThanOrEqual(2);
      await expect(page).toHaveURL((url) => url.pathname === '/login');
      await expect(page.getByRole('banner').getByRole('link', { name: '로그인' })).toBeVisible();
      expect((await context.cookies()).some((cookie) => cookie.name === 'session_marker')).toBe(false);
    });

    test('로그아웃하면 보호 화면이 닫힌다', async ({ page }) => {
      expect((await loginThroughScreen(page, seed!)).status).toBe(200);
      const logout = page.getByRole('button', { name: '로그아웃' });
      await expect(logout).toBeVisible();

      const logoutResponse = page.waitForResponse(
        (response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/v1/auth/logout'
      );
      await logout.click();
      expect((await logoutResponse).status()).toBe(200);
      await expect(page).toHaveURL((url) => url.pathname === '/login');
      await expect(page.getByRole('banner').getByRole('link', { name: '로그인' })).toBeVisible();

      await page.goto('/');
      await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/');
    });
  });
});
