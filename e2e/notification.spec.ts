import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { expectLoggedIn, loginThroughScreen, waitForAccessExpired } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import {
  registerClubThroughScreen,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import { joinClubByInviteLinkThroughScreen, readInviteShare, signupOtherUserThroughScreen, test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { registerMeetingByApi, type RegisteredMeeting } from './helpers/meeting';
import { VOTE_ROUTE, closeVoteByApi, registerVoteByApi } from './helpers/vote';

const API_PATH = {
  REFRESH: '/v1/auth/refresh',
  NOTIFICATIONS: '/v1/notifications',
  UNREAD_COUNT: '/v1/notifications/unread-count',
  ALL_READ: '/v1/notifications/read',
  MEETING: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}`,
} as const;

const TEXT = {
  TITLE: '알림',
  ALL_READ: '모두 읽음',
  EMPTY: '새 알림이 없어요',
  RETENTION_GUIDE: '30일이 지난 알림은 자동으로 지워져요',
  UNREAD: '읽지 않음',
  BELL: '알림',
  BELL_WITH_UNREAD_COUNT: (unreadCount: number) => `알림, 안 읽은 알림 ${unreadCount}개`,
  MEETING_RSVP_OPENED: (bookTitle: string) => `새 회차가 열렸어요: ${bookTitle}`,
  VOTE_OPENED: (voteQuestion: string) => `새 투표가 열렸어요: ${voteQuestion}`,
  VOTE_CLOSED: (voteQuestion: string) => `투표 결과가 나왔어요: ${voteQuestion}`,
  OPEN_VOTE: '투표 중',
  CLOSED_VOTE: '투표 마감',
  NOT_FOUND: '페이지를 찾을 수 없어요',
} as const;

// registerClubsByApi 가 짓는 첫 모임 이름이다
const API_CLUB_NAME = '이투이 모임 1';
const PAGE_SIZE = 20;
// 헤더의 안 읽은 수는 60초마다 다시 부른다. 생긴 시각과 주기의 어긋남을 넉넉히 덮는다
const UNREAD_COUNT_REFETCH_WAIT_MS = 70_000;
const RECENT_DTM_TEXT = /^(방금|\d+분 전)$/;
const READ_PATH_PATTERN = /^\/v1\/notifications\/\d+\/read$/;

test.beforeEach(() => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(180_000);
});

function bell(page: Page): Locator {
  return page.getByRole('banner').getByRole('link', { name: /^알림/ });
}

// 빨간 점은 꾸밈이라 이름이 없다. 종 안의 그림 말고 aria-hidden 인 요소다
function unreadDot(page: Page): Locator {
  return bell(page).locator('span[aria-hidden="true"]');
}

async function expectUnreadCount(page: Page, unreadCount: number, timeout?: number): Promise<void> {
  if (unreadCount === 0) {
    await expect(bell(page)).toHaveAccessibleName(TEXT.BELL, { timeout });
    await expect(unreadDot(page)).toHaveCount(0);
    return;
  }
  await expect(bell(page)).toHaveAccessibleName(TEXT.BELL_WITH_UNREAD_COUNT(unreadCount), { timeout });
  await expect(unreadDot(page)).toBeVisible();
}

function notificationRows(page: Page): Locator {
  return page.getByRole('main').getByRole('list').getByRole('listitem');
}

function notificationRow(page: Page, bookTitle: string): Locator {
  return notificationRows(page).filter({ hasText: TEXT.MEETING_RSVP_OPENED(bookTitle) });
}

function isGet(response: Response, path: string): boolean {
  return response.request().method() === 'GET' && new URL(response.url()).pathname === path;
}

function isPut(response: Response, path: string): boolean {
  return response.request().method() === 'PUT' && new URL(response.url()).pathname === path;
}

async function openNotifications(page: Page): Promise<void> {
  await page.goto('/notifications');
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: TEXT.TITLE, level: 1 })).toBeVisible();
}

// 회차 만들기가 그 모임의 모임원 전원(만든 관리자 포함)에게 새 회차 알림을 쌓는다. 같은 시각 회차는 막히므로 날을 하나씩 민다
async function registerMeetingsByApi(
  page: Page,
  leader: ClubTestAccount,
  clubId: number,
  bookTitleList: readonly string[]
): Promise<RegisteredMeeting[]> {
  const meetingList: RegisteredMeeting[] = [];
  for (const [index, bookTitle] of bookTitleList.entries()) {
    meetingList.push(await registerMeetingByApi(page, leader, clubId, { daysFromNow: index + 1, bookTitle }));
  }
  return meetingList;
}

async function joinMemberThroughScreen(
  page: Page,
  memberPage: Page,
  testInfo: TestInfo,
  clubName: string
): Promise<{ clubId: number }> {
  const club = await registerClubThroughScreen(page, { clubName, visibility: '비공개' });
  const share = await readInviteShare(page);
  await signupOtherUserThroughScreen(memberPage, testInfo, '삼투이');
  await joinClubByInviteLinkThroughScreen(memberPage, share, club.clubName, club.clubId);
  return { clubId: club.clubId };
}

test('알림이 최근 순으로 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await registerMeetingsByApi(apiPage, leader, clubId, ['먼저 연 회차의 책', '나중에 연 회차의 책']);

  await openNotifications(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('button', { name: TEXT.ALL_READ, exact: true })).toBeVisible();
  const rows = notificationRows(page);
  await expect(rows).toHaveCount(2);
  await expect(rows).toHaveText([/나중에 연 회차의 책/, /먼저 연 회차의 책/]);
  for (const bookTitle of ['나중에 연 회차의 책', '먼저 연 회차의 책']) {
    const row = notificationRow(page, bookTitle);
    await expect(row.getByText(TEXT.UNREAD, { exact: true })).toBeAttached();
    await expect(row.getByText(API_CLUB_NAME, { exact: true })).toBeVisible();
    await expect(row.getByText(TEXT.MEETING_RSVP_OPENED(bookTitle), { exact: true })).toBeVisible();
    await expect(row.getByText(RECENT_DTM_TEXT)).toBeVisible();
  }
  await expect(main.getByText(TEXT.RETENTION_GUIDE, { exact: true })).toBeVisible();
});

test('알림을 누르면 해당 화면으로 간다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const memberPage = await openOtherPage();
  const { clubId } = await joinMemberThroughScreen(page, memberPage, testInfo, '알림 누르기 모임');
  const [, opened] = await registerMeetingsByApi(await openOtherPage(), leader, clubId, [
    '그대로 둘 회차의 책',
    '눌러 볼 회차의 책',
  ]);

  await memberPage.goto('/clubs/me');
  await waitForHydration(memberPage);
  await expectUnreadCount(memberPage, 2);

  await openNotifications(memberPage);
  const row = notificationRow(memberPage, opened.requestBody.bookTitle);
  await expect(row.getByText(TEXT.UNREAD, { exact: true })).toBeAttached();
  const read = memberPage.waitForResponse(
    (response) => response.request().method() === 'PUT' && READ_PATH_PATTERN.test(new URL(response.url()).pathname)
  );
  await row.getByRole('link').click();
  expect((await read).status(), '읽음 표시 응답').toBe(200);
  await expect(memberPage).toHaveURL((url) => url.pathname === `/clubs/${clubId}/meetings/${opened.meetingId}`);
  await expect(
    memberPage.getByRole('main').getByRole('heading', { name: opened.requestBody.bookTitle, level: 2 })
  ).toBeVisible();
  await expectUnreadCount(memberPage, 1);
});

// 진행 중인 상세를 본 뒤에 마감하고, 문서를 새로 열지 않고 종으로 간다. 새로 열면 캐시가 비어 낡은 화면을 잡지 못한다
test('투표 알림을 누르면 투표 상세로 간다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const memberPage = await openOtherPage();
  const { clubId } = await joinMemberThroughScreen(page, memberPage, testInfo, '투표 알림 모임');
  const apiPage = await openOtherPage();
  const voteQuestion = '알림으로 알릴 질문';
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [{ bookTitle: '알림으로 볼 책' }],
  });
  const main = memberPage.getByRole('main');
  const openVoteThroughNotification = async (notificationText: string, voteStatText: string) => {
    await notificationRows(memberPage).filter({ hasText: notificationText }).getByRole('link').click();
    await expect(memberPage).toHaveURL((url) => url.pathname === VOTE_ROUTE.VOTE(clubId, voteId));
    await expect(main.getByRole('heading', { name: voteQuestion, level: 2, exact: true })).toBeVisible();
    await expect(visibleText(main, voteStatText)).toBeVisible();
    await expectUnreadCount(memberPage, 0);
  };

  await openNotifications(memberPage);
  await expectUnreadCount(memberPage, 1);
  await memberPage.evaluate(() => {
    Object.assign(window, { e2eSameDocument: true });
  });
  await openVoteThroughNotification(TEXT.VOTE_OPENED(voteQuestion), TEXT.OPEN_VOTE);

  await closeVoteByApi(apiPage, leader, clubId, voteId);
  await bell(memberPage).click();
  await expect(memberPage.getByRole('heading', { name: TEXT.TITLE, level: 1 })).toBeVisible();
  await openVoteThroughNotification(TEXT.VOTE_CLOSED(voteQuestion), TEXT.CLOSED_VOTE);
  expect(await memberPage.evaluate(() => 'e2eSameDocument' in window), '처음 연 문서 그대로다').toBe(true);
});

test('모두 읽음으로 종의 점이 없어진다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await registerMeetingsByApi(apiPage, leader, clubId, ['모두 읽을 첫 회차의 책', '모두 읽을 둘째 회차의 책']);

  await openNotifications(page);
  await expectUnreadCount(page, 2);
  const unreadTextList = page.getByRole('main').getByText(TEXT.UNREAD, { exact: true });
  await expect(unreadTextList).toHaveCount(2);

  const allRead = page.waitForResponse((response) => isPut(response, API_PATH.ALL_READ));
  await page.getByRole('main').getByRole('button', { name: TEXT.ALL_READ, exact: true }).click();
  expect((await allRead).status(), '모두 읽음 응답').toBe(200);
  await expect(unreadTextList).toHaveCount(0);
  await expect(notificationRows(page)).toHaveCount(2);
  await expectUnreadCount(page, 0);
});

test('알림이 없으면 빈 상태가 보인다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);

  const listed = page.waitForResponse((response) => isGet(response, API_PATH.NOTIFICATIONS));
  await openNotifications(page);
  expect((await listed).status(), '알림 목록 응답').toBe(200);
  const main = page.getByRole('main');
  await expect(main.getByText(TEXT.EMPTY, { exact: true })).toBeVisible();
  await expect(main.getByRole('button', { name: TEXT.ALL_READ, exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.RETENTION_GUIDE, { exact: true })).toBeVisible();
  await expect(notificationRows(page)).toHaveCount(0);
  await expectUnreadCount(page, 0);
});

test('누를 곳이 지워졌으면 없는 페이지가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const [meeting] = await registerMeetingsByApi(apiPage, leader, clubId, ['지워질 회차의 책']);

  // 새 회차 알림이 가는 회차는 응답을 연 뒤라 지울 수 없어 실서버가 이 응답을 줄 수 없다. 회차 상세 조회 하나만 실제 응답의 머리를 둔 채 200015 로 바꾼다
  const meetingPath = API_PATH.MEETING(clubId, meeting.meetingId);
  await page.route(
    (url) => url.pathname === meetingPath,
    async (route) => {
      if (route.request().method() !== 'GET') return route.fallback();
      const response = await route.fetch();
      await route.fulfill({
        response,
        status: 404,
        json: { code: '200015', message: '회차를 찾을 수 없어요', data: null },
      });
    }
  );

  await openNotifications(page);
  const row = notificationRow(page, meeting.requestBody.bookTitle);
  await expect(row).toBeVisible();
  await row.getByRole('link').click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/meetings/${meeting.meetingId}`);
  await expect(page.getByRole('heading', { name: TEXT.NOT_FOUND, level: 1 })).toBeVisible();
});

test('알림 화면은 만료 뒤 전체 이동으로 복구된다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  await page.context().clearCookies();

  const login = await loginThroughScreen(page, leader.account);
  expect(login.status()).toBe(200);
  await expectLoggedIn(page);
  await waitForAccessExpired(page, testInfo, login);

  let refreshCount = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === API_PATH.REFRESH) refreshCount += 1;
  });
  await page.goto('/notifications');
  await expect(page).toHaveURL((url) => url.pathname === '/notifications');
  await expect(page.getByRole('heading', { name: TEXT.TITLE, level: 1 })).toBeVisible();
  await expectLoggedIn(page);
  expect(refreshCount, '/notifications 의 리프레시 수').toBe(1);
});

test('아래로 내리면 알림이 더 보인다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(300_000);
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const bookTitleList = Array.from({ length: PAGE_SIZE + 1 }, (_, index) => `이어 볼 회차 ${index + 1}의 책`);
  await registerMeetingsByApi(apiPage, leader, clubId, bookTitleList);

  const firstPage = page.waitForResponse((response) => isGet(response, API_PATH.NOTIFICATIONS));
  await openNotifications(page);
  const firstPageResponse = await firstPage;
  expect(firstPageResponse.status(), '첫 알림 목록 응답').toBe(200);
  const { data } = (await firstPageResponse.json()) as { data: { notificationList: unknown[]; hasNext: boolean } };
  expect({ count: data.notificationList.length, hasNext: data.hasNext }, '표본이 한 번에 다 오지 않는다').toEqual({
    count: PAGE_SIZE,
    hasNext: true,
  });
  const rows = notificationRows(page);
  await expect(rows).toHaveCount(PAGE_SIZE);
  const oldestRow = notificationRow(page, bookTitleList[0]);
  await expect(oldestRow).toHaveCount(0);

  const nextPage = page.waitForResponse(
    (response) => isGet(response, API_PATH.NOTIFICATIONS) && new URL(response.url()).searchParams.has('lastNotificationId')
  );
  await page.getByRole('main').getByText(TEXT.RETENTION_GUIDE, { exact: true }).scrollIntoViewIfNeeded();
  expect((await nextPage).status(), '이어 불러온 알림 목록 응답').toBe(200);
  await expect(rows).toHaveCount(PAGE_SIZE + 1);
  await expect(oldestRow).toBeVisible();
});

// 이어 받기는 돌고 있던 재조회를 끊는다. 다시 연 목록이 새로 받는 동안 끝까지 내려도 새 알림이 빠지지 않는지 본다
test('다시 연 목록을 바로 내려도 새 알림이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const bookTitleList = Array.from({ length: PAGE_SIZE + 1 }, (_, index) => `앞서 연 회차 ${index + 1}의 책`);
  await registerMeetingsByApi(apiPage, leader, clubId, bookTitleList);
  await openNotifications(page);
  await expect(notificationRows(page)).toHaveCount(PAGE_SIZE);
  await page.getByRole('banner').getByRole('link', { name: '찾기', exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/search');

  await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: PAGE_SIZE + 2, bookTitle: '나간 사이 연 회차의 책' });
  await page.route(
    (url) => url.pathname === API_PATH.NOTIFICATIONS && !url.searchParams.has('lastNotificationId'),
    async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      await route.continue();
    }
  );
  await bell(page).click();
  await expect(notificationRows(page)).toHaveCount(PAGE_SIZE);
  await page.getByRole('main').getByText(TEXT.RETENTION_GUIDE, { exact: true }).scrollIntoViewIfNeeded();
  await expect(notificationRow(page, '나간 사이 연 회차의 책')).toHaveCount(1);
  await expect(notificationRow(page, bookTitleList[0])).toHaveCount(1);
});

test('열린 화면에서 1분 안에 종에 점이 생긴다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(300_000);
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const memberPage = await openOtherPage();
  const { clubId } = await joinMemberThroughScreen(page, memberPage, testInfo, '종 기다리기 모임');

  const counted = memberPage.waitForResponse((response) => isGet(response, API_PATH.UNREAD_COUNT));
  await memberPage.goto('/clubs/me');
  await waitForHydration(memberPage);
  const countedResponse = await counted;
  expect(countedResponse.status(), '안 읽은 수 응답').toBe(200);
  expect(((await countedResponse.json()) as { data: { unreadCount: number } }).data.unreadCount).toBe(0);
  await expectUnreadCount(memberPage, 0);

  const apiPage = await openOtherPage();
  // 숨은 탭에서는 주기가 멈추므로 기다리는 화면을 앞으로 둔다
  await memberPage.bringToFront();
  await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 3, bookTitle: '기다리는 동안 연 회차의 책' });
  await expectUnreadCount(memberPage, 1, UNREAD_COUNT_REFETCH_WAIT_MS);
  await expect(memberPage).toHaveURL((url) => url.pathname === '/clubs/me');
});

