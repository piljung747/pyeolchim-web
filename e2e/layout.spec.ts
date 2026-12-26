import { expect, test, type Frame, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { expectLoggedIn } from './helpers/account';
import { MAILPIT_SKIP_REASON, isMailpitConfigured, readVerificationMail } from './helpers/mailpit';

const BACKEND_SKIP_REASON = '페어 백엔드 필요 (E2E_BACKEND=live 아님)';
const SEED_SKIP_REASON = '시드 계정 없음 (E2E_USER_EMAIL · E2E_USER_PASSWORD 미설정)';
const SESSION_PATH = '/v1/session/me';
const LOGIN_PATH = '/v1/auth/login';
const ISSUE_PATH = '/v1/auth/email-verifications';
const CONFIRM_PATH = '/v1/auth/email-verifications/confirm';
const SIGNUP_PATH = '/v1/auth/signup';
const NO_NAVIGATION_WAIT_DURATION_MS = 500;
const REQ_FAILED = '잠시 문제가 생겼어요. 다시 시도해 주세요';
const SIGNUP_SUCCEEDED = '가입했어요. 환영해요';
const OFFLINE_MESSAGE = '인터넷 연결이 끊겼어요. 연결되면 다시 불러올게요';
const FOOTER_LINKS = ['이용약관', '개인정보 처리방침', '서비스 공지', '문의', '팀 소개'] as const;

function isBackendLive(): boolean {
  return process.env.E2E_BACKEND === 'live';
}

function readSeedAccount(): { email: string; password: string } | null {
  const email = process.env.E2E_USER_EMAIL;
  const password = process.env.E2E_USER_PASSWORD;
  return email && password ? { email, password } : null;
}

function getSeedPartSkipReason(): string | null {
  if (!isBackendLive()) return BACKEND_SKIP_REASON;
  if (readSeedAccount() === null) return SEED_SKIP_REASON;
  return null;
}

// 한 테스트의 뒷부분만 판정하지 못할 때 테스트 전체를 skip 하지 않고 그 구간을 표시한다
function markPartUnjudged(testInfo: TestInfo, reason: string): void {
  testInfo.annotations.push({ type: 'part-unjudged', description: reason });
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

function isSessionOk(response: Response): boolean {
  return new URL(response.url()).pathname === SESSION_PATH && response.status() === 200;
}

async function loginAsSeed(page: Page, seed: { email: string; password: string }): Promise<{ nickname: string }> {
  await page.goto('/login');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(seed.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(seed.password);
  const loginResponse = page.waitForResponse((response) => isPost(response, LOGIN_PATH));
  const sessionResponse = page.waitForResponse(isSessionOk);
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  expect((await loginResponse).status()).toBe(200);
  const { data } = (await (await sessionResponse).json()) as { data: { nickname: string } };
  await expect(page).toHaveURL((url) => url.pathname === '/');
  return { nickname: data.nickname };
}

// 클릭 직후의 주소는 아직 옛 주소라서, 클라이언트 이동까지 잡히도록 잠시 기다리는 동안 문서 이동이 없었는지 본다
async function expectNoNavigationOnClick(page: Page, target: Locator): Promise<void> {
  const before = page.url();
  let navigated = false;
  const onNavigated = (frame: Frame) => {
    if (frame === page.mainFrame()) navigated = true;
  };
  page.on('framenavigated', onNavigated);
  await target.click({ force: true });
  await page.waitForTimeout(NO_NAVIGATION_WAIT_DURATION_MS);
  page.off('framenavigated', onNavigated);
  expect(navigated).toBe(false);
  expect(page.url()).toBe(before);
}

async function expectDisabledLink(page: Page, link: Locator): Promise<void> {
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('aria-disabled', 'true');
  await expect(link).not.toHaveAttribute('href', /.*/);
  await expectNoNavigationOnClick(page, link);
}

test('헤더가 로그인 상태를 보인다', async ({ page }, testInfo) => {
  await page.goto('/login');
  await waitForHydration(page);
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: '펼침' })).toHaveAttribute('href', '/');
  await expect(header.getByRole('link', { name: '찾기' })).toBeVisible();
  await expect(header.getByRole('link', { name: '로그인' })).toBeVisible();
  for (const name of ['홈', '모임', '내 기록']) {
    await expect(header.getByRole('link', { name })).toHaveCount(0);
  }
  await expect(header.getByRole('link', { name: /^알림/ })).toHaveCount(0);

  const search = header.getByRole('link', { name: '찾기', exact: true });
  await expect(search).not.toHaveAttribute('aria-current');
  await search.click();
  await expect(page).toHaveURL((url) => url.pathname === '/search');
  await expect(search, '찾기 화면의 찾기 메뉴 선택').toHaveAttribute('aria-current', 'page');
  if (isBackendLive()) {
    await expect(page.getByRole('main').getByRole('status').filter({ hasText: /^모임 \d+개$/ })).toBeVisible();
    const introductionLink = page.getByRole('main').locator('a[href^="/introduction/"]').first();
    if ((await introductionLink.count()) === 0) {
      markPartUnjudged(testInfo, '찾기 결과에 모임이 없어 모임 소개 화면의 찾기 메뉴 선택 미판정');
    } else {
      await introductionLink.click();
      await expect(page).toHaveURL((url) => /^\/introduction\/\d+$/.test(url.pathname));
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
      await expect(search, '모임 소개의 찾기 메뉴 선택').toHaveAttribute('aria-current', 'page');
    }
  } else {
    markPartUnjudged(testInfo, `${BACKEND_SKIP_REASON} — 모임 소개 화면의 찾기 메뉴 선택 미판정`);
  }

  const missing = getSeedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 로그인 뒤 구간 미판정`);
  const { nickname } = await loginAsSeed(page, readSeedAccount()!);
  for (const name of ['홈', '찾기', '모임', '내 기록']) {
    await expect(header.getByRole('link', { name })).toBeVisible();
  }
  await expect(header.getByRole('link', { name: /^알림/ })).toBeVisible();
  await expect(header.getByRole('link', { name: '로그인' })).toHaveCount(0);

  const profile = header.getByRole('button', { name: `${nickname} 님` });
  await expect(profile).toBeVisible();
  await expect(profile.locator('[aria-hidden="true"]').first()).toHaveText(Array.from(nickname)[0]);
  await profile.click();
  await expect(page.getByRole('menuitem', { name: '내 정보' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: '로그아웃' })).toBeVisible();
});

test('푸터가 화면 아래에 보인다', async ({ page }) => {
  for (const path of ['/login', '/signup']) {
    await page.goto(path);
    await waitForHydration(page);
    const footer = page.getByRole('contentinfo');
    for (const name of FOOTER_LINKS) {
      await expect(footer.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(footer.getByText('상호 펼침 · 대표 홍길동 · 사업자등록번호 000-00-00000 (샘플)')).toBeVisible();
    await expect(footer.getByText('문의 메일 help@pyeolchim.kr (샘플)')).toBeVisible();

    const mainBox = await page.getByRole('main').boundingBox();
    const footerBox = await footer.boundingBox();
    expect(footerBox!.y, `${path} 에서 푸터가 본문 아래에 있다`).toBeGreaterThanOrEqual(mainBox!.y + mainBox!.height - 1);
  }
});

// 응답을 지어내지 않으려고 실제 토스트를 쓰고, 오프라인은 쿼리 라이브러리가 요청을 미뤄 토스트가 나오지 않아 쓰지 않는다
async function showRealToast(page: Page, testInfo: TestInfo): Promise<string> {
  if (!isBackendLive()) {
    await page.goto('/login');
    await waitForHydration(page);
    await page.getByLabel('이메일', { exact: true }).fill('someone@pyeolchim.local');
    await page.getByLabel('비밀번호', { exact: true }).fill('anything-1');
    const failed = page.waitForEvent('requestfailed', (request) => new URL(request.url()).pathname === LOGIN_PATH);
    await page.getByRole('button', { name: '로그인', exact: true }).click();
    await failed;
    return REQ_FAILED;
  }
  test.skip(!isMailpitConfigured(), `${MAILPIT_SKIP_REASON} — 백엔드가 있으면 가입 성공 토스트로 판정한다`);
  const email = `e2e-${testInfo.workerIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@pyeolchim.local`;
  await page.goto('/signup');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(email);
  const issueResponse = page.waitForResponse((response) => isPost(response, ISSUE_PATH));
  await page.getByRole('button', { name: '인증번호 받기' }).click();
  expect((await issueResponse).status()).toBe(200);
  const { verificationCode } = await readVerificationMail(email);
  await page.getByLabel('인증번호 6자리').fill(verificationCode);
  const confirmResponse = page.waitForResponse((response) => isPost(response, CONFIRM_PATH));
  await page.getByRole('button', { name: '확인', exact: true }).click();
  expect((await confirmResponse).status()).toBe(200);
  await page.getByLabel('비밀번호', { exact: true }).fill('e2e-pass-1');
  await page.getByLabel('닉네임', { exact: true }).fill('이투이');
  await page.getByRole('checkbox', { name: '전체 동의' }).click();
  const signupResponse = page.waitForResponse((response) => isPost(response, SIGNUP_PATH));
  await page.getByRole('button', { name: '가입하기', exact: true }).click();
  expect((await signupResponse).status()).toBe(200);
  return SIGNUP_SUCCEEDED;
}

test('토스트는 3초 뒤 사라진다', async ({ page }, testInfo) => {
  const message = await showRealToast(page, testInfo);

  const toast = page.getByText(message, { exact: true });
  await expect(toast).toBeVisible();
  const shownDtm = Date.now();
  const viewport = page.viewportSize()!;
  const box = (await toast.boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThanOrEqual(2);
  expect(box.y + box.height).toBeGreaterThan(viewport.height / 2);
  expect(box.height).toBeLessThan(30);

  // 3초와 Radix 기본값 5초를 가르도록 2.5초에는 보이고 4초 안에는 사라지는지 본다
  await page.waitForTimeout(Math.max(0, shownDtm + 2500 - Date.now()));
  await expect(toast).toBeVisible();
  await expect(toast).toBeHidden({ timeout: Math.max(1, shownDtm + 4000 - Date.now()) });
});

test('연결이 끊기면 띠가 보이고 다시 연결되면 다시 불러온다', async ({ page, context }, testInfo) => {
  await page.goto('/login');
  await waitForHydration(page);
  const banner = page.getByText(OFFLINE_MESSAGE);
  await expect(banner).toHaveCount(0);
  await context.setOffline(true);
  await expect(banner).toBeVisible();
  await context.setOffline(false);
  await expect(banner).toHaveCount(0);

  const missing = getSeedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 다시 불러오기 구간 미판정`);
  await loginAsSeed(page, readSeedAccount()!);
  await expectLoggedIn(page);
  await context.setOffline(true);
  await expect(banner).toBeVisible();
  const refetched = page.waitForResponse(isSessionOk);
  await context.setOffline(false);
  await refetched;
  await expect(banner).toHaveCount(0);
  await expectLoggedIn(page);
});

test('없는 주소는 페이지를 찾을 수 없다고 한다', async ({ page }) => {
  const response = await page.goto('/no-such-page-e2e');
  expect(response?.status()).toBe(404);
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeVisible();

  const goHome = page.getByRole('link', { name: '홈으로' });
  await expect(goHome).toHaveAttribute('href', '/');
  const homeRequest = page.waitForRequest((request) => new URL(request.url()).pathname === '/');
  await goHome.click();
  await homeRequest;
  // 비로그인이라 홈('/')이 로그인 화면으로 보낸다
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/');
});

test('아직 없는 화면으로 가는 링크는 비활성이다', async ({ page }, testInfo) => {
  await page.goto('/login');
  await waitForHydration(page);
  const footer = page.getByRole('contentinfo');
  for (const name of FOOTER_LINKS) {
    await expectDisabledLink(page, footer.getByRole('link', { name, exact: true }));
  }

  await page.goto('/signup');
  await waitForHydration(page);
  const viewLinks = page.getByRole('main').getByRole('link', { name: '보기' });
  await expect(viewLinks).toHaveCount(3);
  for (const link of await viewLinks.all()) {
    await expectDisabledLink(page, link);
  }

  const missing = getSeedPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 로그인 뒤 헤더·프로필 메뉴 미판정`);
  const { nickname } = await loginAsSeed(page, readSeedAccount()!);
  const header = page.getByRole('banner');
  const search = header.getByRole('link', { name: '찾기', exact: true });
  await expect(search).toHaveAttribute('href', '/search');
  await expect(search).not.toHaveAttribute('aria-disabled', 'true');
  await expect(header.getByRole('link', { name: '홈', exact: true })).toHaveAttribute('href', '/');
  await expect(header.getByRole('link', { name: /^모임/ })).toHaveAttribute('href', '/clubs/me');
  await expect(header.getByRole('link', { name: '내 기록', exact: true })).toHaveAttribute('href', '/records/me');
  await expect(header.getByRole('link', { name: /^알림/ })).toHaveAttribute('href', '/notifications');

  await header.getByRole('button', { name: `${nickname} 님` }).click();
  const myInfo = page.getByRole('menuitem', { name: '내 정보' });
  await expect(myInfo).toHaveAttribute('href', '/account');
  await expect(myInfo).not.toHaveAttribute('aria-disabled', 'true');
});
