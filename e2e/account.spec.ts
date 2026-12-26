import { expect, type Locator, type Page, type Response } from '@playwright/test';

import {
  buildTestAccount,
  buildTestEmail,
  expectLoggedIn,
  signupWithEmailThroughScreen,
  socialSignupWithKakaoThroughScreen,
  logoutThroughScreen,
  openLoginThroughHeader,
  submitLogin,
  waitForAccessExpired,
} from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, isPost, type ApiResponse } from './helpers/backend';
import { loginAs, registerClubsByApi, signupClubTestAccountThroughScreen } from './helpers/club';
import { joinClubByInviteLinkByApi, signupClubTestAccountsByApi, transferLeaderByApi } from './helpers/club-member';
import { closeClubByApi } from './helpers/club-setting';
import { expectSameDocument, markDocument } from './helpers/document';
import { submitFakeSocialProvider, type FakeSocialProviderFormValues } from './helpers/fake-social-provider';
import { expectHome, expectServiceIntroduction } from './helpers/first-screen';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { registerMeetingByApi, registerRegularClubByApi } from './helpers/meeting';
import { drawPhotoFile, drawUprightPhotoFile, expectPhotoColor, type PhotoColor, type PhotoFile } from './helpers/photo';
import {
  answerCard,
  commentRow,
  openRecord,
  openRecordRegister,
  questionBox,
  RECORD_API_PATH,
  RECORD_ROUTE,
  RECORD_TEXT,
  recordForm,
  registerPresentationMeetingByApi,
  registerRecordAnswerByApi,
  registerRecordClub,
  registerRecordCommentByApi,
} from './helpers/record';
import { collectToastHist } from './helpers/toast';
import { WITHDRAWAL_API_PATH, withdrawAccountByApi } from './helpers/withdrawal';

type ProviderSegment = 'kakao' | 'naver';

const API_PATH = {
  LOGOUT: '/v1/auth/logout',
  REFRESH: '/v1/auth/refresh',
  SESSION: '/v1/session/me',
  NICKNAME: '/v1/accounts/me/nickname',
  PROFILE_IMAGE: '/v1/accounts/me/profile-image',
  EMAIL_NOTIFICATION: '/v1/accounts/me/email-notification',
  WITHDRAWAL_RESULT_PREFIX: '/v1/accounts/withdrawals/',
  SOCIAL_LINK_AUTHORIZATION: (provider: ProviderSegment) => `/v1/auth/social/${provider}/link-authorization`,
  SOCIAL_LINK: (provider: ProviderSegment) => `/v1/auth/social/${provider}/link`,
} as const;

const ROUTE = {
  HOME: '/',
  LOGIN: '/login',
  ACCOUNT: '/account',
  WITHDRAWAL: '/account/withdrawal',
  CLUB_MEMBERS: (clubId: number) => `/clubs/${clubId}/members`,
} as const;

const TEXT = {
  LOGIN: '로그인',
  LOGOUT: '로그아웃',
  MENU: '메뉴',

  ACCOUNT: '내 정보',
  ADMINISTRATION: '운영 관리',
  NICKNAME: '닉네임',
  SAVE: '저장',
  NICKNAME_INVALID: '2~12자로 입력해 주세요',
  PHOTO_CHANGE: '사진 바꾸기',
  PHOTO_DELETE: '사진 지우기',

  NOTIFICATION_ALWAYS: '서비스 안 알림은 항상 받아요',
  EMAIL_NOTIFICATION: '이메일로 받기',
  EMAIL_ALWAYS: '계정 · 이용 정지 · 문의 답변 메일은 꼭 보내 드려요',
  EMAIL_AGREEMENT: '알림을 켜면 이메일로 알림 받기에 동의하게 돼요',

  LOGIN_METHOD: '로그인 방법',
  LINKED: (email: string) => `연결됨 · ${email}`,
  NOT_LINKED: '연결 안 됨',
  LAST_LOGIN_METHOD: '로그인 방법이 하나뿐이라 해제할 수 없어요',

  WITHDRAWAL: '회원 탈퇴',
  DELETED: '지워지는 것',
  KEPT: '남는 것',
  DELETED_ITEM_LIST: ['계정, 프로필, 알림', '탈퇴하면 내가 올린 사진은 지워져요'],
  KEPT_ITEM: '모임에 남긴 기록은 「탈퇴한 모임원」 이름으로 남아요',
  LEADER_CLUB: '모임장인 모임이 있어요. 모임장을 넘기거나 모임을 삭제해 주세요',
  CLUB_MEMBERS_LINK: (clubName: string) => `${clubName} 모임원 관리로`,
  WITHDRAWAL_CONFIRM: '위 내용을 확인했어요',
  WITHDRAWAL_REASON: '안내를 확인하고 체크해 주세요',
  WITHDRAW: '탈퇴하기',
  RETRY: '다시 확인',

  WITHDRAWN_MEMBER: '탈퇴한 모임원',
} as const;

const TOAST = {
  SAVED: '저장했어요',
  PHOTO_FAILED: '사진을 올리지 못했어요(10MB 이하 JPG·PNG)',
  KAKAO_LINKED: '카카오를 연결했어요',
  NAVER_LINKED: '네이버를 연결했어요',
  KAKAO_UNLINKED: '카카오 연결을 해제했어요',
  NAVER_UNLINKED: '네이버 연결을 해제했어요',
  KAKAO_ALREADY_LINKED: '이미 다른 계정에 연결된 카카오 계정이에요',
  KAKAO_UNLINK_GUIDE: '카카오 연결은 카카오 설정에서 끊을 수 있어요',
  NAVER_UNLINK_GUIDE: '네이버 연결은 네이버 설정에서 끊을 수 있어요',
  WITHDRAWN: '탈퇴했어요. 그동안 고마웠어요',
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',
} as const;

const PROVIDER_NAME = { kakao: '카카오', naver: '네이버' } as const satisfies Record<ProviderSegment, string>;
const LOGIN_METHOD_NAME_LIST = ['카카오', '네이버', 'Google', '이메일'] as const;
const ACCOUNT_MENU_LIST = [
  { name: '내 정보', href: '/account' },
  { name: '문의하기', href: '/inquiries' },
  { name: '서비스 공지', href: '/service-notices' },
  { name: '약관·정책', href: '/terms' },
  { name: '팀 소개', href: '/team' },
] as const;
const MOBILE_MENU_LIST = ['홈', '찾기', '모임', '내 기록', '내 정보', '로그아웃'] as const;
const EMAIL_NOTIFICATION_LIST = ['새 회차', '응답 리마인드', '내 기록에 달린 댓글'] as const;

type EmailNotification = (typeof EMAIL_NOTIFICATION_LIST)[number];

const ALL_ON = [true, true, true] as const;
const ALL_OFF = [false, false, false] as const;

const SESSION_MARKER_COOKIE = 'session_marker';
const UNAUTHORIZED_ERROR_CODE = '900003';
const WITHDRAW_REQ_ID_PATTERN = /^[0-9a-f-]{36}$/;
const MAX_UPLOAD_SIZE_BYTES = 10_485_760;
const TEST_TIMEOUT_MS = 180_000;
const EXPIRY_TEST_TIMEOUT_MS = 300_000;
const NO_NAVIGATION_WAIT_DURATION_MS = 3000;
// 토스트는 3초 동안 보인다. 앞의 것이 닫힌 뒤에 뜬 것과 바로 바꾼 것을 가른다
const NEXT_TOAST_MIN_DELAY_MS = 2500;
const TOAST_SEQUENCE_TIMEOUT_MS = 10_000;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

const mainOf = (page: Page): Locator => page.getByRole('main');
const toast = (page: Page, message: string): Locator => page.getByText(message, { exact: true });

const accountScreen = {
  title: (page: Page) => mainOf(page).getByRole('heading', { name: TEXT.ACCOUNT, level: 1, exact: true }),
  nickname: (page: Page) => mainOf(page).getByRole('textbox', { name: TEXT.NICKNAME, exact: true }),
  save: (page: Page) => mainOf(page).getByRole('button', { name: TEXT.SAVE, exact: true }),
  photoChange: (page: Page) => mainOf(page).getByRole('button', { name: TEXT.PHOTO_CHANGE, exact: true }),
  photoDelete: (page: Page) => mainOf(page).getByRole('button', { name: TEXT.PHOTO_DELETE, exact: true }),
  emailNotification: (page: Page, title: EmailNotification) =>
    mainOf(page).getByRole('switch', { name: new RegExp(title) }),
  loginMethods: (page: Page) => mainOf(page).getByRole('region', { name: TEXT.LOGIN_METHOD, exact: true }),
  link: (page: Page, name: string) => mainOf(page).getByRole('button', { name: `${name} 연결하기`, exact: true }),
  unlink: (page: Page, name: string) => mainOf(page).getByRole('button', { name: `${name} 연결 해제`, exact: true }),
  logout: (page: Page) => mainOf(page).getByRole('button', { name: TEXT.LOGOUT, exact: true }),
  withdrawal: (page: Page) => mainOf(page).getByRole('link', { name: TEXT.WITHDRAWAL, exact: true }),
} as const;

const withdrawalScreen = {
  heading: (page: Page, name: string) => mainOf(page).getByRole('heading', { name, level: 2, exact: true }),
  confirm: (page: Page) => mainOf(page).getByRole('checkbox', { name: TEXT.WITHDRAWAL_CONFIRM, exact: true }),
  reason: (page: Page) => visibleText(mainOf(page), TEXT.WITHDRAWAL_REASON),
  submit: (page: Page) => mainOf(page).getByRole('button', { name: TEXT.WITHDRAW, exact: true }),
  leaderClub: (page: Page) => visibleText(mainOf(page), TEXT.LEADER_CLUB),
  clubMembersLinks: (page: Page) => mainOf(page).getByRole('link', { name: /모임원 관리로$/ }),
} as const;

const isAt = (path: string) => (url: URL) => `${url.pathname}${url.search}` === path;

function waitForResponseOf(page: Page, method: 'PUT' | 'DELETE', path: string): Promise<Response> {
  return page.waitForResponse(
    (response) => response.request().method() === method && new URL(response.url()).pathname === path
  );
}

async function expectAccountScreen(page: Page): Promise<void> {
  await expect(accountScreen.title(page)).toBeVisible();
  await expect(accountScreen.nickname(page)).toBeVisible();
}

async function openAccount(page: Page): Promise<void> {
  await page.goto(ROUTE.ACCOUNT);
  await waitForHydration(page);
  await expectAccountScreen(page);
}

async function openWithdrawal(page: Page): Promise<void> {
  await page.goto(ROUTE.WITHDRAWAL);
  await waitForHydration(page);
  await expect(withdrawalScreen.confirm(page)).toBeVisible();
}

async function expectLoginScreen(page: Page): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.LOGIN);
  await expect(mainOf(page).getByRole('heading', { name: TEXT.LOGIN, exact: true })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: TEXT.LOGIN, exact: true })).toBeVisible();
}

async function hasSessionMarker(page: Page): Promise<boolean> {
  return (await page.context().cookies()).some(({ name }) => name === SESSION_MARKER_COOKIE);
}

// 세션이 끝난 뒤의 되풀이는 문서를 다시 여는 것과 앱 안에서 옮기는 것 둘 다로 나타난다
async function expectScreenSettles(
  page: Page,
  path: string,
  expectScreen: (page: Page) => Promise<void>,
  maxDocumentReqCount: number
): Promise<void> {
  let documentReqCount = 0;
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documentReqCount += 1;
  });
  await page.goto(path);
  await expectScreen(page);

  let navigationCount = 0;
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigationCount += 1;
  });
  await page.waitForTimeout(NO_NAVIGATION_WAIT_DURATION_MS);
  // 함께 실패한 다른 요청이 같은 이동을 한 번 더 부를 수 있어 되풀이만 가른다
  expect(navigationCount, '도착한 뒤에 이동을 되풀이하지 않는다').toBeLessThanOrEqual(1);
  expect(documentReqCount, '문서를 되풀이해 열지 않는다').toBeLessThanOrEqual(maxDocumentReqCount);
  await expectScreen(page);
}

const expectProtectedScreenSettlesAtLogin = (page: Page, path: string): Promise<void> =>
  expectScreenSettles(page, path, expectLoginScreen, 2);

async function choosePhoto(page: Page, photoFile: PhotoFile): Promise<void> {
  const fileChooser = page.waitForEvent('filechooser');
  await accountScreen.photoChange(page).click();
  await (await fileChooser).setFiles(photoFile);
}

async function updatePhoto(page: Page, photoFile: PhotoFile): Promise<void> {
  const updated = waitForResponseOf(page, 'PUT', API_PATH.PROFILE_IMAGE);
  await choosePhoto(page, photoFile);
  expect((await updated).status(), '프로필 사진 저장 응답').toBe(200);
}

function profilePhotos(page: Page): Locator[] {
  return [mainOf(page), page.getByRole('banner')].map((scope) =>
    scope.locator('img[src*="/v1/files/public/"]').filter({ visible: true })
  );
}

async function expectInitialAvatars(page: Page, nickname: string): Promise<void> {
  const [initial] = nickname;
  for (const scope of [mainOf(page), page.getByRole('banner')]) {
    await expect(visibleText(scope, initial)).toBeVisible();
  }
  for (const photo of profilePhotos(page)) await expect(photo).toHaveCount(0);
}

// 얼굴 원에 잘리지 않는 네 자리를 본다. 누워 보이면 왼쪽과 오른쪽의 색이 갈린다
async function expectUprightPhotos(page: Page, topColor: PhotoColor, bottomColor: PhotoColor): Promise<void> {
  for (const photo of profilePhotos(page)) {
    await expect(photo).toBeVisible();
    for (const x of [0.3, 0.7]) {
      await expectPhotoColor(photo, topColor, undefined, { x, y: 0.3 });
      await expectPhotoColor(photo, bottomColor, undefined, { x, y: 0.7 });
    }
  }
}

async function expectEmailNotifications(page: Page, isOnList: readonly boolean[]): Promise<void> {
  for (const [index, title] of EMAIL_NOTIFICATION_LIST.entries()) {
    await expect(accountScreen.emailNotification(page, title), title).toBeChecked({ checked: isOnList[index] });
  }
}

async function toggleEmailNotification(page: Page, title: EmailNotification, isOn: boolean): Promise<void> {
  const toggle = accountScreen.emailNotification(page, title);
  await expect(toggle, `누르기 전의 ${title}`).toBeChecked({ checked: !isOn });
  const updated = waitForResponseOf(page, 'PUT', API_PATH.EMAIL_NOTIFICATION);
  await toggle.click();
  expect((await updated).status(), `${title} 저장 응답`).toBe(200);
  await expect(toggle).toBeChecked({ checked: isOn });
}

// 방법 이름과 상태 글자를 함께 담은 가장 안쪽 묶음이다
function loginMethodRow(page: Page, name: string): Locator {
  return accountScreen
    .loginMethods(page)
    .locator('div')
    .filter({ has: page.locator('p', { hasText: new RegExp(`^${name}$`) }) })
    .last();
}

async function expectLoginMethods(
  page: Page,
  linkedEmails: Partial<Record<(typeof LOGIN_METHOD_NAME_LIST)[number], string>>
): Promise<void> {
  for (const name of LOGIN_METHOD_NAME_LIST) {
    const email = linkedEmails[name];
    await expect(
      visibleText(loginMethodRow(page, name), email === undefined ? TEXT.NOT_LINKED : TEXT.LINKED(email)),
      `${name} 줄의 상태`
    ).toBeVisible();
  }
}

async function linkSocialThroughScreen(
  page: Page,
  provider: ProviderSegment,
  formValues: FakeSocialProviderFormValues
): Promise<Response> {
  const authorized = page.waitForResponse((response) =>
    isPost(response, API_PATH.SOCIAL_LINK_AUTHORIZATION(provider))
  );
  await accountScreen.link(page, PROVIDER_NAME[provider]).click();
  expect((await authorized).status(), '연결 인가 응답').toBe(200);
  // 제공자에서 돌아오면 문서가 새로 열려 토큰이 없으므로 첫 요청은 늘 401 이고, 갱신한 뒤 다시 보낸 요청이 결과다
  const linked = page.waitForResponse(
    async (response) =>
      isPost(response, API_PATH.SOCIAL_LINK(provider)) &&
      ((await response.json()) as ApiResponse<unknown>).code !== UNAUTHORIZED_ERROR_CODE
  );
  await submitFakeSocialProvider(page, 'approve', formValues);
  const response = await linked;
  await expect(page).toHaveURL(isAt(ROUTE.ACCOUNT));
  return response;
}

async function unlinkSocialThroughScreen(page: Page, provider: ProviderSegment): Promise<void> {
  const unlinked = waitForResponseOf(page, 'DELETE', API_PATH.SOCIAL_LINK(provider));
  await accountScreen.unlink(page, PROVIDER_NAME[provider]).click();
  expect((await unlinked).status(), '연결 해제 응답').toBe(200);
}

async function confirmAndWithdraw(page: Page): Promise<void> {
  await withdrawalScreen.confirm(page).click();
  await expect(withdrawalScreen.submit(page)).toBeEnabled();
  await withdrawalScreen.submit(page).click();
}

// 응답을 잃는 상황은 실서버로 만들 수 없다. 서버에는 실제로 보내 탈퇴시키고 브라우저에는 응답을 주지 않는다
async function loseWithdrawalResponse(page: Page): Promise<() => number | null> {
  let lostStatus: number | null = null;
  await page.route(
    (url) => url.pathname === WITHDRAWAL_API_PATH,
    async (route) => {
      const cookieList = await page.context().cookies();
      lostStatus = (await route.fetch()).status();
      // route.fetch 는 쿠키를 지우라는 응답을 브라우저에 반영한다. 응답이 닿지 않은 브라우저에는 쿠키가 남는다
      await page.context().addCookies(cookieList);
      await route.abort('failed');
    },
    { times: 1 }
  );
  return () => lostStatus;
}

interface WithdrawalRequest {
  type: 'withdraw' | 'result';
  withdrawReqId: string;
}

function recordWithdrawalRequests(page: Page): WithdrawalRequest[] {
  const requestList: WithdrawalRequest[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() === 'POST' && pathname === WITHDRAWAL_API_PATH) {
      const { withdrawReqId } = request.postDataJSON() as { withdrawReqId: string };
      requestList.push({ type: 'withdraw', withdrawReqId });
    }
    if (request.method() === 'GET' && pathname.startsWith(API_PATH.WITHDRAWAL_RESULT_PREFIX)) {
      requestList.push({ type: 'result', withdrawReqId: pathname.slice(API_PATH.WITHDRAWAL_RESULT_PREFIX.length) });
    }
  });
  return requestList;
}

function expectWithdrawalRequests(requestList: WithdrawalRequest[], typeList: WithdrawalRequest['type'][]): void {
  expect(requestList.map(({ type }) => type)).toEqual(typeList);
  const withdrawReqIdList = [...new Set(requestList.map(({ withdrawReqId }) => withdrawReqId))];
  expect(withdrawReqIdList, '다시 낼 때도 같은 번호를 쓴다').toHaveLength(1);
  expect(withdrawReqIdList[0]).toMatch(WITHDRAW_REQ_ID_PATTERN);
}

// 미리 받기는 화면을 옮기지 않아도 나가 이동과 섞인다
function recordRequestPaths(page: Page): string[] {
  const pathList: string[] = [];
  page.on('request', (request) => {
    if (request.headers()['next-router-prefetch'] === undefined) pathList.push(new URL(request.url()).pathname);
  });
  return pathList;
}

function pathsAfterWithdrawalResult(pathList: string[]): string[] {
  const resultIndex = pathList.findIndex((path) => path.startsWith(API_PATH.WITHDRAWAL_RESULT_PREFIX));
  expect(resultIndex, '탈퇴 결과를 조회했다').toBeGreaterThanOrEqual(0);
  return pathList.slice(resultIndex + 1);
}

async function retryUnknownWithdrawal(page: Page): Promise<boolean> {
  const answered = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname.startsWith(API_PATH.WITHDRAWAL_RESULT_PREFIX)
  );
  await page.getByRole('button', { name: TEXT.RETRY, exact: true }).click();
  const response = await answered;
  expect(response.status(), '탈퇴 결과 응답').toBe(200);
  return ((await response.json()) as ApiResponse<{ withdrawn: boolean }>).data.withdrawn;
}

async function expectUnknownWithdrawal(page: Page): Promise<void> {
  await expect(toast(page, TOAST.UNKNOWN_RESULT)).toBeVisible();
  await expect(page.getByRole('button', { name: TEXT.RETRY, exact: true })).toBeVisible();
  await expect(withdrawalScreen.confirm(page)).toBeDisabled();
  await expect(withdrawalScreen.submit(page)).toBeDisabled();
}

test('비로그인은 로그인 뒤 내 정보로 돌아온다', async ({ page }, testInfo) => {
  const account = buildTestAccount(testInfo);
  await signupWithEmailThroughScreen(page, account);

  for (const { path, screen } of [
    { path: ROUTE.ACCOUNT, screen: accountScreen.nickname(page) },
    { path: ROUTE.WITHDRAWAL, screen: withdrawalScreen.confirm(page) },
  ]) {
    await page.context().clearCookies();
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.LOGIN && url.searchParams.get('returnTo') === path);
    await waitForHydration(page);
    expect((await submitLogin(page, account)).status(), '로그인 응답').toBe(200);
    await expect(page).toHaveURL(isAt(path));
    await expect(screen).toBeVisible();
  }
});

test('프로필 메뉴에서 내 정보가 열린다', async ({ page }, testInfo) => {
  const account = buildTestAccount(testInfo);
  await signupWithEmailThroughScreen(page, account);

  await page.getByRole('banner').getByRole('button', { name: `${account.nickname} 님`, exact: true }).click();
  await page.getByRole('menuitem', { name: TEXT.ACCOUNT, exact: true }).click();
  await expect(page).toHaveURL(isAt(ROUTE.ACCOUNT));
  await expectAccountScreen(page);
  await expect(accountScreen.nickname(page)).toHaveValue(account.nickname);

  const menuNameList = ACCOUNT_MENU_LIST.map(({ name }) => name);
  const menuItems = mainOf(page).getByRole('link', { name: new RegExp(`^(${menuNameList.join('|')})$`) });
  await expect(menuItems).toHaveText(menuNameList);
  for (const [index, { href }] of ACCOUNT_MENU_LIST.entries()) {
    await expect(menuItems.nth(index)).toHaveAttribute('href', href);
  }
  await expect(menuItems.first()).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText(TEXT.ADMINISTRATION)).toHaveCount(0);
});

test('만료 뒤 새로고침이 내 정보 화면으로 복구된다', async ({ page }, testInfo) => {
  test.setTimeout(EXPIRY_TEST_TIMEOUT_MS);
  const account = buildTestAccount(testInfo);
  await signupWithEmailThroughScreen(page, account);

  for (const { path, screen } of [
    { path: ROUTE.ACCOUNT, screen: accountScreen.nickname(page) },
    { path: ROUTE.WITHDRAWAL, screen: withdrawalScreen.confirm(page) },
  ]) {
    // 로그인 뒤 문서를 새로 열면 로그인 응답을 읽을 수 없어, 주소를 먼저 열고 그 자리에서 로그인한다
    await page.context().clearCookies();
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.LOGIN && url.searchParams.get('returnTo') === path);
    await waitForHydration(page);
    const login = await submitLogin(page, account);
    expect(login.status(), '로그인 응답').toBe(200);
    await expect(page).toHaveURL(isAt(path));
    await expect(screen).toBeVisible();
    await waitForAccessExpired(page, testInfo, login);
    await page.reload();
    await expect(page).toHaveURL(isAt(path));
    await expect(screen).toBeVisible();
    await expectLoggedIn(page, account.nickname);
  }
});

test('닉네임을 바꾸면 헤더에도 보인다', async ({ page }, testInfo) => {
  const account = buildTestAccount(testInfo);
  const newNickname = '새이름2A';
  await signupWithEmailThroughScreen(page, account);
  await openAccount(page);
  await expectLoggedIn(page, account.nickname);

  for (const invalidNickname of ['가', '가나다라마바사아자차카타파', '새 이름', '새이름!']) {
    await accountScreen.nickname(page).fill(invalidNickname);
    await expect(visibleText(mainOf(page), TEXT.NICKNAME_INVALID), invalidNickname).toBeVisible();
    await expect(accountScreen.save(page), invalidNickname).toBeDisabled();
    await accountScreen.nickname(page).fill(newNickname);
    await expect(visibleText(mainOf(page), TEXT.NICKNAME_INVALID)).toHaveCount(0);
    await expect(accountScreen.save(page)).toBeEnabled();
  }

  const updated = waitForResponseOf(page, 'PUT', API_PATH.NICKNAME);
  await accountScreen.save(page).click();
  expect((await updated).status(), '닉네임 저장 응답').toBe(200);
  await expect(toast(page, TOAST.SAVED)).toBeVisible();
  await expectLoggedIn(page, newNickname);

  await page.reload();
  await expectLoggedIn(page, newNickname);
  await expect(accountScreen.nickname(page)).toHaveValue(newNickname);
});

test('프로필 사진을 올리고 실패하면 문구를 보인다', async ({ page, openOtherPage }, testInfo) => {
  const account = buildTestAccount(testInfo);
  const drawingPage = await openOtherPage();
  const jpeg = await drawPhotoFile(drawingPage, 'green');
  const rejectedFileList: PhotoFile[] = [
    { name: 'photo.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') },
    { ...jpeg, name: 'too-large.jpg', buffer: Buffer.concat([jpeg.buffer, Buffer.alloc(MAX_UPLOAD_SIZE_BYTES)]) },
    { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('사진이 아니에요') },
  ];
  const expectRejected = async (photoFile: PhotoFile) => {
    await choosePhoto(page, photoFile);
    await expect(toast(page, TOAST.PHOTO_FAILED), photoFile.name).toBeVisible();
    // 다음 파일의 문구를 앞 파일의 것으로 잘못 보지 않게 닫힐 때까지 기다린다
    await expect(toast(page, TOAST.PHOTO_FAILED)).toHaveCount(0);
  };

  await signupWithEmailThroughScreen(page, account);
  await openAccount(page);
  await expectInitialAvatars(page, account.nickname);
  for (const photoFile of rejectedFileList) {
    await expectRejected(photoFile);
    await expectInitialAvatars(page, account.nickname);
  }

  await updatePhoto(page, await drawUprightPhotoFile(drawingPage, 'red', 'blue'));
  await expectUprightPhotos(page, 'red', 'blue');

  for (const photoFile of rejectedFileList) await expectRejected(photoFile);
  await expectUprightPhotos(page, 'red', 'blue');
  await page.reload();
  await expectAccountScreen(page);
  await expectUprightPhotos(page, 'red', 'blue');
});

test('이메일 알림 토글은 바로 저장된다', async ({ page }, testInfo) => {
  await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
  await openAccount(page);
  for (const text of [TEXT.NOTIFICATION_ALWAYS, TEXT.EMAIL_NOTIFICATION, TEXT.EMAIL_ALWAYS]) {
    await expect(visibleText(mainOf(page), text)).toBeVisible();
  }
  await expect(mainOf(page).getByRole('switch')).toHaveCount(EMAIL_NOTIFICATION_LIST.length);
  await expectEmailNotifications(page, ALL_ON);

  await toggleEmailNotification(page, '새 회차', false);
  await toggleEmailNotification(page, '내 기록에 달린 댓글', false);
  await page.reload();
  await expectEmailNotifications(page, [false, true, false]);

  await waitForHydration(page);
  await toggleEmailNotification(page, '새 회차', true);
  await toggleEmailNotification(page, '응답 리마인드', false);
  await page.reload();
  await expectEmailNotifications(page, [true, false, false]);
});

test('가입 때 선택 동의가 이메일 토글 값이 된다', async ({ openOtherPage }, testInfo) => {
  for (const isEmailNotificationAgreed of [true, false]) {
    const signupList = [
      (page: Page) => signupWithEmailThroughScreen(page, buildTestAccount(testInfo), { isEmailNotificationAgreed }),
      (page: Page) =>
        socialSignupWithKakaoThroughScreen(page, buildTestEmail(testInfo), testInfo, { isEmailNotificationAgreed }),
    ];
    for (const signup of signupList) {
      const page = await openOtherPage();
      await signup(page);
      await openAccount(page);
      await expectEmailNotifications(page, isEmailNotificationAgreed ? ALL_ON : ALL_OFF);
    }
  }
});

test('연결된 로그인 방법이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const account = buildTestAccount(testInfo);
  await signupWithEmailThroughScreen(page, account);
  await openAccount(page);
  await expectLoginMethods(page, { 이메일: account.email });
  const buttons = accountScreen.loginMethods(page).getByRole('button');
  await expect(buttons, '이메일 줄에는 버튼이 없다').toHaveCount(3);
  for (const name of ['카카오', '네이버', 'Google']) await expect(accountScreen.link(page, name)).toBeEnabled();

  const kakaoPage = await openOtherPage();
  const kakaoEmail = buildTestEmail(testInfo);
  await socialSignupWithKakaoThroughScreen(kakaoPage, kakaoEmail, testInfo);
  await openAccount(kakaoPage);
  await expectLoginMethods(kakaoPage, { 카카오: kakaoEmail });
  await expect(accountScreen.loginMethods(kakaoPage).getByRole('button')).toHaveCount(3);
  await expect(accountScreen.unlink(kakaoPage, '카카오')).toBeVisible();
});

test('내 정보에서 로그아웃하면 서비스 소개로 간다', async ({ page }, testInfo) => {
  const account = buildTestAccount(testInfo);
  await signupWithEmailThroughScreen(page, account);
  await openAccount(page);
  await markDocument(page);
  expect(await hasSessionMarker(page), '로그아웃 전에는 세션 마커가 있다').toBe(true);

  const loggedOut = page.waitForResponse((response) => isPost(response, API_PATH.LOGOUT));
  await accountScreen.logout(page).click();
  expect((await loggedOut).status(), '로그아웃 응답').toBe(200);
  await expectServiceIntroduction(page);
  expect(await hasSessionMarker(page)).toBe(false);

  // 앞의 이동이 라우터 캐시에 남으면 로그인에 성공해도 로그인 화면을 떠나지 못하거나 서비스 소개가 남는다
  await openLoginThroughHeader(page);
  await expectLoginScreen(page);
  expect((await submitLogin(page, account)).status(), '로그인 응답').toBe(200);
  await expect(page).toHaveURL(isAt(ROUTE.HOME));
  await expectHome(page);
  await expectLoggedIn(page, account.nickname);
  await expectSameDocument(page);
});

test('탈퇴 화면에 지워지는 것과 남는 것이 보인다', async ({ page }, testInfo) => {
  await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
  await openAccount(page);
  await accountScreen.withdrawal(page).click();
  await expect(page).toHaveURL(isAt(ROUTE.WITHDRAWAL));

  await expect(withdrawalScreen.heading(page, TEXT.DELETED)).toBeVisible();
  for (const item of TEXT.DELETED_ITEM_LIST) await expect(visibleText(mainOf(page), item)).toBeVisible();
  await expect(withdrawalScreen.heading(page, TEXT.KEPT)).toBeVisible();
  await expect(visibleText(mainOf(page), TEXT.KEPT_ITEM)).toBeVisible();
});

test('확인을 체크해야 탈퇴할 수 있다', async ({ page }, testInfo) => {
  await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
  await openWithdrawal(page);
  await expect(withdrawalScreen.confirm(page)).not.toBeChecked();
  await expect(withdrawalScreen.submit(page)).toBeDisabled();
  await expect(withdrawalScreen.reason(page)).toBeVisible();

  await withdrawalScreen.confirm(page).click();
  await expect(withdrawalScreen.submit(page)).toBeEnabled();
  await expect(withdrawalScreen.reason(page)).toHaveCount(0);

  await withdrawalScreen.confirm(page).click();
  await expect(withdrawalScreen.submit(page)).toBeDisabled();
  await expect(withdrawalScreen.reason(page)).toBeVisible();
});

test('모임장은 넘기기 전에는 탈퇴할 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [successor, otherLeader] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [
    '다음모임장',
    '다른모임장',
  ]);
  const clubIdList = await registerClubsByApi(apiPage, leader, 2);
  const [openClubId, closedClubId] = clubIdList;
  for (const clubId of clubIdList) await joinClubByInviteLinkByApi(apiPage, leader, clubId, [successor]);
  await closeClubByApi(apiPage, leader, closedClubId);
  const joinedClubId = await registerRegularClubByApi(apiPage, otherLeader, {
    clubName: '모임원으로 든 모임',
    meetingMethod: 'OFFLINE',
    dayOfWeek: 'WEDNESDAY',
    startTm: '19:30',
    endTm: '21:30',
    defaultPlace: null,
  });
  await joinClubByInviteLinkByApi(apiPage, otherLeader, joinedClubId, [leader]);

  await openWithdrawal(page);
  await expect(withdrawalScreen.leaderClub(page)).toBeVisible();
  await expect(withdrawalScreen.clubMembersLinks(page), '모임장인 모임만, 끝난 모임까지 보인다').toHaveCount(2);
  for (const [index, clubId] of clubIdList.entries()) {
    const clubName = `이투이 모임 ${index + 1}`;
    await expect(visibleText(mainOf(page), clubName)).toBeVisible();
    await expect(
      mainOf(page).getByRole('link', { name: TEXT.CLUB_MEMBERS_LINK(clubName), exact: true })
    ).toHaveAttribute('href', ROUTE.CLUB_MEMBERS(clubId));
  }
  await expect(withdrawalScreen.submit(page)).toBeDisabled();
  await withdrawalScreen.confirm(page).click();
  await expect(withdrawalScreen.confirm(page)).toBeChecked();
  await expect(withdrawalScreen.submit(page), '체크해도 비활성이다').toBeDisabled();

  await mainOf(page)
    .getByRole('link', { name: TEXT.CLUB_MEMBERS_LINK('이투이 모임 1'), exact: true })
    .click();
  await expect(page).toHaveURL(isAt(ROUTE.CLUB_MEMBERS(openClubId)));
  await expect(visibleText(mainOf(page), successor.account.nickname).first()).toBeVisible();

  for (const clubId of clubIdList) await transferLeaderByApi(apiPage, leader, clubId, successor.account.nickname);
  await openWithdrawal(page);
  await expect(withdrawalScreen.reason(page)).toBeVisible();
  await expect(withdrawalScreen.leaderClub(page)).toHaveCount(0);
  await withdrawalScreen.confirm(page).click();
  await expect(withdrawalScreen.submit(page)).toBeEnabled();
});

test('탈퇴한 사람의 기록은 탈퇴한 모임원으로 보인다', async ({ page, openOtherPage }, testInfo) => {
  const apiPage = await openOtherPage();
  const club = await registerRecordClub(page, apiPage, testInfo);
  const { clubId, presenter, member } = club;
  const questionText = '가장 오래 남은 장면은 무엇인가요?';
  const recordText = '탈퇴할 사람이 올린 발제문';
  const answerText = '탈퇴할 사람이 쓴 답';
  const commentText = '탈퇴할 사람이 단 댓글';
  const { recordId } = await registerPresentationMeetingByApi(apiPage, club, '달빛 서점', {
    recordText,
    questionTextList: [questionText],
  });
  await registerRecordAnswerByApi(apiPage, presenter, clubId, recordId, { questionText, answerText });
  await registerRecordCommentByApi(apiPage, presenter, clubId, recordId, commentText);

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  const expectAuthor = async (nickname: string) => {
    await openRecord(memberPage, clubId, recordId, recordText);
    await expect(
      mainOf(memberPage).getByRole('heading', { name: `${nickname}님의 발제`, level: 1, exact: true })
    ).toBeAttached();
    await expect(
      visibleText(answerCard(questionBox(memberPage, questionText), answerText), nickname),
      '답을 쓴 사람'
    ).toBeVisible();
    await expect(visibleText(commentRow(memberPage, commentText), nickname), '댓글을 쓴 사람').toBeVisible();
  };
  await expectAuthor(presenter.account.nickname);

  await withdrawAccountByApi(apiPage, presenter);
  await expectAuthor(TEXT.WITHDRAWN_MEMBER);
  await expect(mainOf(memberPage).getByText(presenter.account.nickname)).toHaveCount(0);
});

test('탈퇴하면 서비스 소개로 가고 다시 로그인이 필요하다', async ({ page }, testInfo) => {
  await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
  await openWithdrawal(page);

  const withdrawn = page.waitForResponse((response) => isPost(response, WITHDRAWAL_API_PATH));
  await confirmAndWithdraw(page);
  expect((await withdrawn).status(), '탈퇴 응답').toBe(200);
  await expect(toast(page, TOAST.WITHDRAWN)).toBeVisible();
  await expectServiceIntroduction(page);

  await expectProtectedScreenSettlesAtLogin(page, ROUTE.ACCOUNT);
  await expectScreenSettles(page, ROUTE.HOME, expectServiceIntroduction, 1);
});

test('탈퇴 응답이 끊기면 다시 확인으로 이어 간다', async ({ openOtherPage }, testInfo) => {
  await test.step('서버가 처리한 뒤 끊겼다', async () => {
    const page = await openOtherPage();
    await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
    await openWithdrawal(page);
    const requestList = recordWithdrawalRequests(page);
    const readLostStatus = await loseWithdrawalResponse(page);
    await confirmAndWithdraw(page);
    await expectUnknownWithdrawal(page);
    expect(readLostStatus(), '응답을 잃은 탈퇴는 서버가 실제로 처리했다').toBe(200);
    expect(await hasSessionMarker(page), '응답이 닿지 않아 쿠키가 남아 있다').toBe(true);

    const pathList = recordRequestPaths(page);
    const refreshed = page.waitForResponse((response) => isPost(response, API_PATH.REFRESH));
    expect(await retryUnknownWithdrawal(page)).toBe(true);
    expect((await refreshed).status(), '탈퇴한 계정의 갱신 응답').toBe(401);
    expect(
      pathsAfterWithdrawalResult(pathList).find((path) => path.startsWith('/v1/')),
      '화면을 옮긴 뒤의 다른 조회가 아니라 탈퇴 결과가 갱신을 부른다'
    ).toBe(API_PATH.REFRESH);
    await expect(toast(page, TOAST.WITHDRAWN)).toBeVisible();
    await expect(toast(page, TOAST.UNKNOWN_RESULT)).toHaveCount(0);
    await expectServiceIntroduction(page);
    expectWithdrawalRequests(requestList, ['withdraw', 'result']);
    expect(await hasSessionMarker(page)).toBe(false);
    await expectProtectedScreenSettlesAtLogin(page, ROUTE.ACCOUNT);
  });

  await test.step('서버에 닿지 않았다', async () => {
    const page = await openOtherPage();
    await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
    await openWithdrawal(page);
    const requestList = recordWithdrawalRequests(page);
    // 요청이 닿기 전에 끊기는 상황은 실서버로 만들 수 없어 첫 요청 하나만 끊는다
    await page.route((url) => url.pathname === WITHDRAWAL_API_PATH, (route) => route.abort('failed'), { times: 1 });
    await confirmAndWithdraw(page);
    await expectUnknownWithdrawal(page);

    expect(await retryUnknownWithdrawal(page)).toBe(false);
    await expect(toast(page, TOAST.REQ_FAILED)).toBeVisible();
    await expect(toast(page, TOAST.UNKNOWN_RESULT)).toHaveCount(0);
    await expect(withdrawalScreen.confirm(page)).toBeEnabled();
    await expect(withdrawalScreen.confirm(page)).toBeChecked();
    await expect(withdrawalScreen.submit(page)).toBeEnabled();

    const withdrawn = page.waitForResponse((response) => isPost(response, WITHDRAWAL_API_PATH));
    await withdrawalScreen.submit(page).click();
    expect((await withdrawn).status(), '다시 낸 탈퇴 응답').toBe(200);
    await expect(toast(page, TOAST.WITHDRAWN)).toBeVisible();
    await expectServiceIntroduction(page);
    expectWithdrawalRequests(requestList, ['withdraw', 'result', 'result', 'withdraw']);
  });
});

test('다른 탭에서 새 계정으로 로그인한 뒤 앞 탭에서 탈퇴를 다시 확인해도 새 계정의 로그인이 풀리지 않는다', async ({
  page,
  openOtherPage,
}, testInfo) => {
  const newAccount = { ...buildTestAccount(testInfo), nickname: '새이투이' };
  await signupWithEmailThroughScreen(await openOtherPage(), newAccount);

  const readToastHistList = await collectToastHist(page);
  await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
  await openWithdrawal(page);
  const readLostStatus = await loseWithdrawalResponse(page);
  await confirmAndWithdraw(page);
  await expectUnknownWithdrawal(page);
  expect(readLostStatus(), '응답을 잃은 탈퇴는 서버가 실제로 처리했다').toBe(200);

  const otherTab = await page.context().newPage();
  await otherTab.goto(ROUTE.HOME);
  await expectLoginScreen(otherTab);
  expect((await submitLogin(otherTab, newAccount)).status(), '새 계정의 로그인 응답').toBe(200);
  await expectLoggedIn(otherTab, newAccount.nickname);

  const pathList = recordRequestPaths(page);
  expect(await retryUnknownWithdrawal(page)).toBe(true);
  await expect
    .poll(async () => (await readToastHistList()).map(({ messageList }) => messageList))
    .toContainEqual([TOAST.WITHDRAWN]);
  await expect(page).toHaveURL(isAt(ROUTE.HOME));
  await expectLoggedIn(page, newAccount.nickname);
  expect(pathsAfterWithdrawalResult(pathList), '로그인 화면을 거치지 않는다').not.toContain(ROUTE.LOGIN);
  expect(await hasSessionMarker(page), '새 계정의 쿠키가 남아 있다').toBe(true);

  for (const tab of [page, otherTab]) {
    await tab.reload();
    await expect(tab).toHaveURL(isAt(ROUTE.HOME));
    await expectLoggedIn(tab, newAccount.nickname);
  }
});

test('다른 탭에서 계정이 바뀌면 앞 탭의 탈퇴가 새 계정에 닿지 않는다', async ({ openOtherPage }, testInfo) => {
  const apiPage = await openOtherPage();
  const leader = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);
  const [newAccount] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, ['새이투이']);
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  // 모임장이면 서버가 탈퇴를 거부해 이 시험이 막지 못하는 것이 가려진다
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [newAccount]);

  const openCheckedWithdrawalThenSwitchAccount = async () => {
    const page = await openOtherPage();
    await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
    const otherTab = await page.context().newPage();
    await otherTab.goto(ROUTE.HOME);
    await expectLoggedIn(otherTab);
    const readToastHistList = await collectToastHist(page);
    await openWithdrawal(page);
    await withdrawalScreen.confirm(page).click();
    await expect(withdrawalScreen.submit(page)).toBeEnabled();

    // 로그아웃이 앞 세션을 끝내므로 앞 탭의 액세스 토큰은 만료를 기다리지 않아도 401 을 받는다
    await logoutThroughScreen(otherTab);
    await openLoginThroughHeader(otherTab);
    expect((await submitLogin(otherTab, newAccount.account)).status(), '새 계정의 로그인 응답').toBe(200);
    await expectLoggedIn(otherTab, newAccount.account.nickname);
    return {
      page,
      otherTab,
      requestList: recordWithdrawalRequests(page),
      pathList: recordRequestPaths(page),
      readToastHistList,
    };
  };

  const expectNewAccountHome = async (tab: Page) => {
    await expect(tab).toHaveURL(isAt(ROUTE.HOME));
    await expectLoggedIn(tab, newAccount.account.nickname);
    await expect(visibleText(mainOf(tab), '이투이 모임 1').first(), '새 계정의 모임이 남아 있다').toBeVisible();
  };

  await test.step('누른 [탈퇴하기] 가 토큰을 갱신한다', async () => {
    const { page, otherTab, requestList, pathList, readToastHistList } = await openCheckedWithdrawalThenSwitchAccount();
    const rejected = page.waitForResponse((response) => isPost(response, WITHDRAWAL_API_PATH));
    await withdrawalScreen.submit(page).click();
    expect((await rejected).status(), '앞 계정의 토큰으로 보낸 탈퇴 응답').toBe(401);

    await expectNewAccountHome(page);
    await page.waitForTimeout(NO_NAVIGATION_WAIT_DURATION_MS);
    expectWithdrawalRequests(requestList, ['withdraw']);
    expect(pathList, '로그인 화면을 거치지 않는다').not.toContain(ROUTE.LOGIN);
    expect(await readToastHistList(), '실패 안내가 없다').toEqual([]);
    for (const tab of [page, otherTab]) {
      await tab.reload();
      await expectNewAccountHome(tab);
    }
  });

  await test.step('자동 조회가 먼저 토큰을 갱신한다', async () => {
    const { page, requestList, pathList, readToastHistList } = await openCheckedWithdrawalThenSwitchAccount();
    await page.context().setOffline(true);
    await page.context().setOffline(false);

    await expectNewAccountHome(page);
    await expect(withdrawalScreen.submit(page)).toHaveCount(0);
    expect(requestList, '탈퇴를 보내지 않는다').toEqual([]);
    expect(await readToastHistList(), '실패 안내가 없다').toEqual([]);
    expect(pathList, '로그인 화면을 거치지 않는다').not.toContain(ROUTE.LOGIN);
  });

  await test.step('새 계정으로 다시 로그인할 수 있고 자료가 남아 있다', async () => {
    const page = await openOtherPage();
    await loginAs(page, newAccount);
    await expectNewAccountHome(page);
    await openAccount(page);
    await expect(accountScreen.nickname(page)).toHaveValue(newAccount.account.nickname);
    await expectLoginMethods(page, { 이메일: newAccount.account.email });
  });
});

test('다른 탭에서 같은 계정으로 다시 로그인하면 쓰던 화면이 이어진다', async ({ openOtherPage }, testInfo) => {
  const apiPage = await openOtherPage();
  const page = await openOtherPage();
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const { meetingId } = await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 5, bookTitle: '작별하지 않는다' });
  const otherTab = await page.context().newPage();
  await otherTab.goto(ROUTE.HOME);
  await expectLoggedIn(otherTab);

  const loginAgainInOtherTab = async () => {
    await logoutThroughScreen(otherTab);
    await openLoginThroughHeader(otherTab);
    expect((await submitLogin(otherTab, leader.account)).status(), '같은 계정의 로그인 응답').toBe(200);
    await expectLoggedIn(otherTab, leader.account.nickname);
  };

  await test.step('쓰던 글의 [올리기] 가 토큰을 갱신한다', async () => {
    const recordText = '다시 로그인하기 전부터 쓰던 발제 소개';
    const recordsPath = RECORD_API_PATH.RECORDS(clubId, meetingId);
    await openRecordRegister(page, clubId, meetingId, 'PRESENTATION');
    await recordForm.question(page, 1).fill('다시 로그인하기 전에 적은 질문');
    await recordForm.recordText(page).fill(recordText);
    await markDocument(page);
    await loginAgainInOtherTab();
    await expect(recordForm.recordText(page), '쓰던 글이 남아 있다').toHaveValue(recordText);

    const pathList = recordRequestPaths(page);
    const statusList: number[] = [];
    page.on('response', (response) => {
      if (isPost(response, recordsPath)) statusList.push(response.status());
    });
    const registered = page.waitForResponse((response) => isPost(response, recordsPath) && response.status() === 200);
    await recordForm.submit(page).click();
    const { data } = (await (await registered).json()) as ApiResponse<{ recordId: number }>;

    await expect(toast(page, RECORD_TEXT.RECORD_REGISTERED.PRESENTATION)).toBeVisible();
    await expect(page, '올린 기록이 열린다').toHaveURL(isAt(RECORD_ROUTE.RECORD(clubId, data.recordId)));
    await expectSameDocument(page);
    expect(statusList, '갱신한 뒤 한 번만 저장된다').toEqual([401, 200]);
    expect(pathList.filter((path) => path === API_PATH.REFRESH)).toHaveLength(1);
    expect(
      pathList.slice(pathList.indexOf(API_PATH.REFRESH) + 1).find((path) => path.startsWith('/v1/')),
      '화면의 다른 조회가 아니라 갱신이 새 세션의 계정을 확인한다'
    ).toBe(API_PATH.SESSION);
    expect(pathList, '홈으로 가지 않는다').not.toContain(ROUTE.HOME);
    expect(pathList, '로그인 화면을 거치지 않는다').not.toContain(ROUTE.LOGIN);
    await openRecord(otherTab, clubId, data.recordId, recordText);
    await expect(visibleText(mainOf(otherTab), '다시 로그인하기 전에 적은 질문')).toBeVisible();
  });

  await test.step('자동 조회가 먼저 토큰을 갱신한다', async () => {
    const newNickname = '이어쓴이름';
    await openAccount(page);
    await accountScreen.nickname(page).fill(newNickname);
    await loginAgainInOtherTab();
    const pathList = recordRequestPaths(page);
    const refreshed = page.waitForResponse((response) => isPost(response, API_PATH.REFRESH));
    await page.context().setOffline(true);
    await page.context().setOffline(false);
    expect((await refreshed).status(), '자동 조회의 갱신 응답').toBe(200);
    await page.waitForTimeout(NO_NAVIGATION_WAIT_DURATION_MS);
    await expect(accountScreen.nickname(page), '쓰던 이름이 남아 있다').toHaveValue(newNickname);

    const updated = waitForResponseOf(page, 'PUT', API_PATH.NICKNAME);
    await accountScreen.save(page).click();
    expect((await updated).status(), '닉네임 저장 응답').toBe(200);
    expect(pathList, '홈으로 가지 않는다').not.toContain(ROUTE.HOME);
    await otherTab.reload();
    await expectLoggedIn(otherTab, newNickname);
  });
});

test('소셜 로그인을 연결하고 해제한다', async ({ page, openOtherPage }, testInfo) => {
  const account = buildTestAccount(testInfo);
  const kakaoEmail = buildTestEmail(testInfo);
  await signupWithEmailThroughScreen(page, account);
  await openAccount(page);
  await expectLoginMethods(page, { 이메일: account.email });
  await expect(visibleText(mainOf(page), TEXT.LAST_LOGIN_METHOD), '이메일만 있으면 해제할 것이 없다').toHaveCount(0);

  const linked = await linkSocialThroughScreen(page, 'kakao', {
    providerUserId: `e2e-link-${kakaoEmail}`,
    email: kakaoEmail,
  });
  expect(linked.status(), '카카오 연결 응답').toBe(200);
  await expect(toast(page, TOAST.KAKAO_LINKED)).toBeVisible();
  await expectLoginMethods(page, { 카카오: kakaoEmail, 이메일: account.email });

  await unlinkSocialThroughScreen(page, 'kakao');
  await expect(toast(page, TOAST.KAKAO_UNLINKED)).toBeVisible();
  await expectLoginMethods(page, { 이메일: account.email });
  await expect(accountScreen.link(page, '카카오')).toBeEnabled();

  const socialPage = await openOtherPage();
  const readToastHistList = await collectToastHist(socialPage);
  const readToastMessages = async () => (await readToastHistList()).flatMap(({ messageList }) => messageList);
  const socialEmail = buildTestEmail(testInfo);
  const naverEmail = buildTestEmail(testInfo);
  await socialSignupWithKakaoThroughScreen(socialPage, socialEmail, testInfo);
  await openAccount(socialPage);
  const lastLoginMethod = visibleText(mainOf(socialPage), TEXT.LAST_LOGIN_METHOD);
  await expect(lastLoginMethod).toBeVisible();
  await expect(accountScreen.unlink(socialPage, '카카오')).toBeDisabled();

  const naverLinked = await linkSocialThroughScreen(socialPage, 'naver', {
    providerUserId: `e2e-link-${naverEmail}`,
    email: naverEmail,
  });
  expect(naverLinked.status(), '네이버 연결 응답').toBe(200);
  await expectLoginMethods(socialPage, { 카카오: socialEmail, 네이버: naverEmail });
  await expect(lastLoginMethod).toHaveCount(0);
  await expect(accountScreen.unlink(socialPage, '카카오')).toBeEnabled();
  await expect.poll(readToastMessages).toEqual([TOAST.NAVER_LINKED]);

  await unlinkSocialThroughScreen(socialPage, 'naver');
  await expectLoginMethods(socialPage, { 카카오: socialEmail });
  await expect(lastLoginMethod).toBeVisible();
  await expect(accountScreen.unlink(socialPage, '카카오')).toBeDisabled();
  await expect
    .poll(readToastMessages, { timeout: TOAST_SEQUENCE_TIMEOUT_MS })
    .toEqual([TOAST.NAVER_LINKED, TOAST.NAVER_UNLINKED, TOAST.NAVER_UNLINK_GUIDE]);
});

test('프로필 사진을 지우면 첫 글자 원으로 돌아간다', async ({ page, openOtherPage }, testInfo) => {
  const account = buildTestAccount(testInfo);
  await signupWithEmailThroughScreen(page, account);
  await openAccount(page);
  await expect(accountScreen.photoChange(page)).toBeVisible();
  await expect(accountScreen.photoDelete(page), '사진이 없으면 지울 것도 없다').toHaveCount(0);

  await updatePhoto(page, await drawPhotoFile(await openOtherPage(), 'green', 'green.png'));
  for (const photo of profilePhotos(page)) {
    await expect(photo).toBeVisible();
    await expectPhotoColor(photo, 'green');
  }

  const deleted = waitForResponseOf(page, 'DELETE', API_PATH.PROFILE_IMAGE);
  await accountScreen.photoDelete(page).click();
  expect((await deleted).status(), '사진 지우기 응답').toBe(200);
  await expectInitialAvatars(page, account.nickname);
  await expect(accountScreen.photoDelete(page)).toHaveCount(0);

  await page.reload();
  await expectAccountScreen(page);
  await expectInitialAvatars(page, account.nickname);
  await expect(accountScreen.photoDelete(page)).toHaveCount(0);
});

test('처음 켤 때 수신 동의 문구가 보인다', async ({ page, openOtherPage }, testInfo) => {
  await signupWithEmailThroughScreen(page, buildTestAccount(testInfo), { isEmailNotificationAgreed: false });
  await openAccount(page);
  const agreement = visibleText(mainOf(page), TEXT.EMAIL_AGREEMENT);
  await expectEmailNotifications(page, ALL_OFF);
  await expect(agreement).toBeVisible();

  await toggleEmailNotification(page, '응답 리마인드', true);
  await expect(agreement).toHaveCount(0);
  await toggleEmailNotification(page, '응답 리마인드', false);
  await expectEmailNotifications(page, ALL_OFF);
  await expect(agreement).toHaveCount(0);
  await page.reload();
  await expectEmailNotifications(page, ALL_OFF);
  await expect(agreement).toHaveCount(0);

  const agreedPage = await openOtherPage();
  await signupWithEmailThroughScreen(agreedPage, buildTestAccount(testInfo));
  await openAccount(agreedPage);
  await expectEmailNotifications(agreedPage, ALL_ON);
  await expect(visibleText(mainOf(agreedPage), TEXT.EMAIL_AGREEMENT)).toHaveCount(0);
});

test('모바일 메뉴에서 이동하고 로그아웃한다', async ({ page }, testInfo) => {
  await signupWithEmailThroughScreen(page, buildTestAccount(testInfo));
  await page.setViewportSize({ width: 375, height: 812 });
  const menu = page.getByRole('banner').getByRole('button', { name: TEXT.MENU, exact: true });
  const menuItems = page.getByRole('menuitem');

  await menu.click();
  await expect(menuItems).toHaveText([...MOBILE_MENU_LIST]);
  await menuItems.filter({ hasText: TEXT.ACCOUNT }).click();
  await expect(page).toHaveURL(isAt(ROUTE.ACCOUNT));
  await expectAccountScreen(page);
  expect(await hasSessionMarker(page), '로그아웃 전에는 세션 마커가 있다').toBe(true);

  await menu.click();
  const loggedOut = page.waitForResponse((response) => isPost(response, API_PATH.LOGOUT));
  await menuItems.filter({ hasText: TEXT.LOGOUT }).click();
  expect((await loggedOut).status(), '로그아웃 응답').toBe(200);
  await expectServiceIntroduction(page);
  await expect(menu, '비로그인이면 메뉴가 없다').toHaveCount(0);
  expect(await hasSessionMarker(page)).toBe(false);
});

test('끊지 못하는 소셜 연결을 안내한다', async ({ page }, testInfo) => {
  const readToastHistList = await collectToastHist(page);
  const kakaoEmail = buildTestEmail(testInfo);
  const naverEmail = buildTestEmail(testInfo);
  // 대역은 이 앞글자로 시작하는 사용자의 카카오 끊기를 500 으로 답한다
  await socialSignupWithKakaoThroughScreen(page, kakaoEmail, testInfo, {
    providerUserId: `unlink-failure-${kakaoEmail}`,
  });
  await openWithdrawal(page);
  const naverGuide = visibleText(mainOf(page), TOAST.NAVER_UNLINK_GUIDE);
  await expect(visibleText(mainOf(page), TEXT.KEPT_ITEM)).toBeVisible();
  await expect(naverGuide, '네이버가 연결되지 않았다').toHaveCount(0);

  await openAccount(page);
  const linked = await linkSocialThroughScreen(page, 'naver', {
    providerUserId: `e2e-link-${naverEmail}`,
    email: naverEmail,
  });
  expect(linked.status(), '네이버 연결 응답').toBe(200);
  await openWithdrawal(page);
  await expect(naverGuide).toBeVisible();

  const withdrawn = page.waitForResponse((response) => isPost(response, WITHDRAWAL_API_PATH));
  await confirmAndWithdraw(page);
  const response = await withdrawn;
  expect(response.status(), '탈퇴 응답').toBe(200);
  const { data } = (await response.json()) as ApiResponse<{ failedUnlinkProviderList: string[] }>;
  expect(data.failedUnlinkProviderList).toEqual(['KAKAO']);
  await expectServiceIntroduction(page);

  await expect
    .poll(async () => (await readToastHistList()).map(({ messageList }) => messageList), {
      message: '두 토스트가 겹치지 않고 차례로 보인다',
      timeout: TOAST_SEQUENCE_TIMEOUT_MS,
    })
    .toEqual([[TOAST.WITHDRAWN], [TOAST.KAKAO_UNLINK_GUIDE]]);
  const [first, second] = await readToastHistList();
  expect(second.shownDtm - first.shownDtm, '첫 토스트가 닫힌 뒤에 뜬다').toBeGreaterThan(NEXT_TOAST_MIN_DELAY_MS);
});

test('계정이 없어진 세션은 로그인 화면으로 간다', async ({ page, openOtherPage }, testInfo) => {
  const testAccount = await signupClubTestAccountThroughScreen(page, testInfo);
  await openAccount(page);
  await withdrawAccountByApi(await openOtherPage(), testAccount);

  expect(await hasSessionMarker(page), '이 브라우저에는 세션 쿠키가 남아 있다').toBe(true);
  await expectProtectedScreenSettlesAtLogin(page, ROUTE.ACCOUNT);
  expect(await hasSessionMarker(page)).toBe(false);
});

test('다른 계정에 연결된 소셜은 연결할 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const kakaoEmail = buildTestEmail(testInfo);
  const providerUserId = `e2e-taken-${kakaoEmail}`;
  await socialSignupWithKakaoThroughScreen(await openOtherPage(), kakaoEmail, testInfo, { providerUserId });

  const account = buildTestAccount(testInfo);
  await signupWithEmailThroughScreen(page, account);
  await openAccount(page);
  const rejected = await linkSocialThroughScreen(page, 'kakao', { providerUserId, email: kakaoEmail });
  expect(rejected.status(), '카카오 연결 응답').toBe(409);
  await expect(toast(page, TOAST.KAKAO_ALREADY_LINKED)).toBeVisible();
  await expectLoginMethods(page, { 이메일: account.email });
  await expect(accountScreen.link(page, '카카오')).toBeEnabled();
});
