import { expect, test, type Page } from '@playwright/test';

import { logoutThroughScreen, openLoginThroughHeader, waitForAccessExpired } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import { registerClubThroughScreen, registerClubsByApi, signupClubTestAccountThroughScreen } from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import { closeInviteShareDialog } from './helpers/invite';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { registerMeetingByApi, toDtText } from './helpers/meeting';

const API_PATH = {
  LOGIN: '/v1/auth/login',
  REFRESH: '/v1/auth/refresh',
} as const;

const TEXT = {
  TITLE: '내 모임',
  INVITE_CODE_JOIN: '코드로 참여',
  CLUB_REGISTER: '모임 만들기',
  EMPTY_PARTICIPATING: '아직 참여한 모임이 없어요',
  INVITE_CODE_GUIDE: '초대 코드를 받았다면',
  CLUB_SEARCH: '모임 찾기',
  CLUB_SEARCH_GUIDE: '찾기에서 같이 읽을 모임을 골라 보세요',
  LEADER: '모임장',
  PARTICIPATING_CLUB_COUNT_EXCEEDED: '모임은 10개까지 참여할 수 있어요',
  REGULAR_CLUB: '정기',
  ONE_TIME_CLUB: '한 번',
  NEXT_MEETING: (dtm: string, bookTitle: string) => `다음 모임 ${toDtText(dtm, { hasDayOfWeek: true })} · ${bookTitle}`,
} as const;

const MAX_PARTICIPATING_CLUB_COUNT = 10;

test.beforeEach(() => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(180_000);
});

async function openMyClubs(page: Page): Promise<void> {
  await page.goto('/clubs/me');
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: TEXT.TITLE, level: 1 })).toBeVisible();
}

test('내 모임에 참여 중인 모임이 보인다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  const main = page.getByRole('main');

  await openMyClubs(page);
  await expect(main.getByText(`0/${MAX_PARTICIPATING_CLUB_COUNT}`, { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.EMPTY_PARTICIPATING, { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.INVITE_CODE_GUIDE, { exact: true })).toBeVisible();
  await expect(main.getByRole('button', { name: TEXT.INVITE_CODE_JOIN })).toHaveCount(2);
  await expect(main.getByText(TEXT.CLUB_SEARCH)).toHaveCount(0);

  const club = await registerClubThroughScreen(page, { clubName: '내 모임 확인 모임', visibility: '비공개' });
  await closeInviteShareDialog(page);
  await openMyClubs(page);
  await expect(main.getByText(`1/${MAX_PARTICIPATING_CLUB_COUNT}`, { exact: true })).toBeVisible();
  await expect(main.getByRole('button', { name: TEXT.INVITE_CODE_JOIN })).toHaveCount(1);
  await expect(main.getByRole('link', { name: TEXT.CLUB_REGISTER, exact: true })).toHaveAttribute('href', '/clubs/new');
  await expect(main.getByRole('tab', { name: '참여 중 1' })).toHaveAttribute('aria-selected', 'true');
  await expect(main.getByRole('tab', { name: '신청 중 0' })).toBeVisible();
  await expect(main.getByRole('tab', { name: '끝난 모임 0' })).toBeVisible();

  const card = main.getByRole('tabpanel').getByRole('link', { name: new RegExp(club.clubName) });
  await expect(card).toHaveAttribute('href', `/clubs/${club.clubId}`);
  await expect(card.getByText(TEXT.LEADER, { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.EMPTY_PARTICIPATING, { exact: true })).toHaveCount(0);
});

test('참여한 모임이 없으면 찾기 안내가 보인다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  const main = page.getByRole('main');

  await openMyClubs(page);
  await expect(main.getByRole('tab', { name: '참여 중 0' })).toHaveAttribute('aria-selected', 'true');
  const emptyPanel = main.getByRole('tabpanel');
  await expect(emptyPanel.getByText(TEXT.EMPTY_PARTICIPATING, { exact: true })).toBeVisible();
  await expect(emptyPanel.getByText(TEXT.CLUB_SEARCH_GUIDE, { exact: true })).toBeVisible();

  const club = await registerClubThroughScreen(page, { clubName: '찾기 안내 확인 모임', visibility: '비공개' });
  await closeInviteShareDialog(page);
  await openMyClubs(page);
  await expect(main.getByRole('tabpanel').getByRole('link', { name: new RegExp(club.clubName) })).toBeVisible();
  await expect(main.getByText(TEXT.CLUB_SEARCH_GUIDE, { exact: true })).toHaveCount(0);
});

test('내 모임 카드에 다음 모임이 보이고 가까운 순으로 놓인다', async ({ page }, testInfo) => {
  const testAccount = await signupClubTestAccountThroughScreen(page, testInfo);
  // 서버 정렬이 없으면 들어온 순의 역순(회차 없음 → 가까운 회차 → 먼 회차)이 되도록 만드는 순서를 고른다
  const [laterClubId] = await registerClubsByApi(page, testAccount, 1);
  const [soonerClubId] = await registerClubsByApi(page, testAccount, 1, 'ONE_TIME');
  const [noMeetingClubId] = await registerClubsByApi(page, testAccount, 1);
  const later = await registerMeetingByApi(page, testAccount, laterClubId, { daysFromNow: 10, bookTitle: '먼 회차의 책' });
  const sooner = await registerMeetingByApi(page, testAccount, soonerClubId, { daysFromNow: 3, bookTitle: '가까운 회차의 책' });

  await openMyClubs(page);
  const cardList = page.getByRole('main').getByRole('tabpanel').getByRole('link');
  await expect(cardList).toHaveCount(3);
  await expect(cardList.nth(0)).toHaveAttribute('href', `/clubs/${soonerClubId}`);
  await expect(cardList.nth(1)).toHaveAttribute('href', `/clubs/${laterClubId}`);
  await expect(cardList.nth(2)).toHaveAttribute('href', `/clubs/${noMeetingClubId}`);

  await expect(
    cardList.nth(0).getByText(TEXT.NEXT_MEETING(sooner.requestBody.startDtm, sooner.requestBody.bookTitle), { exact: true })
  ).toBeVisible();
  await expect(cardList.nth(0).getByText(TEXT.ONE_TIME_CLUB, { exact: true })).toBeVisible();
  await expect(
    cardList.nth(1).getByText(TEXT.NEXT_MEETING(later.requestBody.startDtm, later.requestBody.bookTitle), { exact: true })
  ).toBeVisible();
  await expect(cardList.nth(1).getByText(TEXT.REGULAR_CLUB, { exact: true })).toBeVisible();
  await expect(cardList.nth(2).getByText(TEXT.REGULAR_CLUB, { exact: true })).toBeVisible();
  await expect(cardList.nth(2).getByText(/^다음 모임 /)).toHaveCount(0);
});

test('10개면 모임 만들기가 비활성이다', async ({ page }, testInfo) => {
  const testAccount = await signupClubTestAccountThroughScreen(page, testInfo);
  await registerClubsByApi(page, testAccount, MAX_PARTICIPATING_CLUB_COUNT);

  await openMyClubs(page);
  const main = page.getByRole('main');
  await expect(main.getByText(`${MAX_PARTICIPATING_CLUB_COUNT}/${MAX_PARTICIPATING_CLUB_COUNT}`, { exact: true })).toBeVisible();
  await expect(main.getByRole('tab', { name: `참여 중 ${MAX_PARTICIPATING_CLUB_COUNT}` })).toBeVisible();
  const clubRegister = main.getByRole('button', { name: TEXT.CLUB_REGISTER, exact: true });
  await expect(clubRegister).toBeDisabled();
  await expect(clubRegister).toHaveAccessibleDescription(TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED);
  await expect(main.getByText(TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED, { exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: TEXT.CLUB_REGISTER, exact: true })).toHaveCount(0);
});

test('내 모임은 로그인 뒤 열리고 만료 뒤 새로고침으로 복구된다', async ({ page }, testInfo) => {
  const testAccount = await signupClubTestAccountThroughScreen(page, testInfo);
  await page.context().clearCookies();

  await page.goto('/clubs/me');
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/clubs/me');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(testAccount.account.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(testAccount.account.password);
  const loginPromise = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  const login = await loginPromise;
  expect(login.status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  await expect(page.getByRole('heading', { name: TEXT.TITLE, level: 1 })).toBeVisible();

  await waitForAccessExpired(page, testInfo, login);

  let refreshCount = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === API_PATH.REFRESH) refreshCount += 1;
  });
  await page.reload();
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  await expect(page.getByRole('heading', { name: TEXT.TITLE, level: 1 })).toBeVisible();
  expect(refreshCount).toBe(1);
});

test('같은 탭에서 계정을 바꾸면 내 모임이 새 계정 것으로 보인다', async ({ page }, testInfo) => {
  const nextTestAccount = await signupClubTestAccountThroughScreen(page, testInfo);
  await logoutThroughScreen(page);
  await signupClubTestAccountThroughScreen(page, testInfo);
  const club = await registerClubThroughScreen(page, { clubName: '계정 전환 확인 모임', visibility: '비공개' });
  await closeInviteShareDialog(page);
  await openMyClubs(page);
  const main = page.getByRole('main');
  await expect(main.getByText(club.clubName, { exact: true })).toBeVisible();

  // 앞 계정의 쿼리 캐시가 남는 경로라야 해서 로그아웃 · 로그인 · 이동을 모두 페이지를 새로 열지 않고 잇는다
  await logoutThroughScreen(page);
  await openLoginThroughHeader(page);
  await page.getByLabel('이메일', { exact: true }).fill(nextTestAccount.account.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(nextTestAccount.account.password);
  const login = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  expect((await login).status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await page.getByRole('banner').getByRole('link', { name: '모임', exact: true }).click();

  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  await expect(main.getByText(TEXT.EMPTY_PARTICIPATING, { exact: true })).toBeVisible();
  await expect(main.getByText(`0/${MAX_PARTICIPATING_CLUB_COUNT}`, { exact: true })).toBeVisible();
  await expect(main.getByText(club.clubName, { exact: true })).toHaveCount(0);
});
