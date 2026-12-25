import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { expectLoggedIn, readAccessExpiryWaitMs, submitLogin } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, type ApiResponse } from './helpers/backend';
import {
  CHAT_API_PATH,
  CHAT_ROUTE,
  CHAT_TEXT,
  chatButton,
  chatMessage,
  chatMessageList,
  chatToast,
  clubMenuLink,
  clubTab,
  deleteChatMessageThroughScreen,
  fillMessage,
  gotoWithUnreadCounts,
  isChatRequest,
  isChatResponse,
  messageField,
  openChat,
  openMessageMenu,
  openPageAs,
  openReportDialog,
  openWritableChat,
  readChatUnreadCountsByApi,
  registerChatMessageThroughScreen,
  registerChatMessagesByApi,
  reportDialog,
  scrollChatToTop,
  sendButton,
  updateChatNotificationEnabledByApi,
  waitForChatStream,
  type ChatUnreadCounts,
} from './helpers/chat';
import { registerClubsByApi, signupClubTestAccountThroughScreen, type ClubTestAccount } from './helpers/club';
import {
  joinClubByInviteLinkByApi,
  signupClubTestAccountsByApi,
  updateClubMemberRoleByApi,
} from './helpers/club-member';
import { closeClubByApi, updateChatEnabledByApi } from './helpers/club-setting';
import { expectSameDocument, markDocument } from './helpers/document';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';

const MANAGER_CHAT = 'manager-chat';

const API_PATH = {
  CLUB: (clubId: number) => `/v1/clubs/${clubId}`,
  REFRESH: '/v1/auth/refresh',
} as const;

const ROUTE = {
  MANAGER_CHAT: (clubId: number) => CHAT_ROUTE.CHAT(clubId, MANAGER_CHAT),
  CLUB_MEMBERS: (clubId: number) => `/clubs/${clubId}/members`,
  NOTIFICATIONS: '/notifications',
} as const;

const TEXT = {
  MANAGER_CHAT_TAB: '관리자 톡방',
  BANNER: '모임장 · 부모임장만 보는 방이에요. 모임원에게는 보이지 않아요',
  MEMBER_COUNT: (count: number) => `함께 보는 사람 ${count}명`,
  INFO: '함께 보는 사람',
  NOTIFICATION_ENABLED: '이 방 알림',
  GUIDE: '부모임장을 해제하면 이 방을 볼 수 없어요. 지정된 뒤의 대화부터 보여요',
  UNREAD_LINK: (count: number) => `관리자 톡방 새 메시지 ${count}`,

  ALONE: '부모임장을 지정하면 함께 이야기할 수 있어요',
  CLUB_MEMBERS_LINK: '모임원 관리로',
  EMPTY: '첫 이야기를 남겨 보세요',
  CLUB_CLOSED_EMPTY: '나눈 이야기가 없어요',

  ACCESS_ENDED: '모임 관리자만 볼 수 있어요',
  GO_CLUB_HOME: '모임 홈으로',
  NOT_FOUND: '페이지를 찾을 수 없어요',
  GO_HOME: '홈으로',

  LEADER: '모임장',
  SUB_LEADER: '부모임장',
  NEXT_MEETING: '다음 모임',
  MEMBERS_TITLE: (memberCount: number) => `모임원 ${memberCount}/20`,
  NOTIFICATIONS: '알림',
  SUB_LEADER_ASSIGNED_NOTIFICATION: '부모임장이 됐어요',
} as const;

const MEMBER_TAB_LIST = ['모임 홈', '회차', '투표', '사진첩', '책장', '모임원', '공지'] as const;
const MANAGER_TAB_LIST = [
  '모임 홈',
  '회차',
  '투표',
  '사진첩',
  '책장',
  TEXT.MANAGER_CHAT_TAB,
  '모임원',
  '공지',
  '설정',
] as const;
const CHAT_ENABLED_MEMBER_TAB_LIST = ['모임 홈', '회차', '투표', '사진첩', '책장', '채팅', '모임원', '공지'] as const;
const CHAT_ENABLED_MANAGER_TAB_LIST = [
  '모임 홈',
  '회차',
  '투표',
  '사진첩',
  '책장',
  '채팅',
  TEXT.MANAGER_CHAT_TAB,
  '모임원',
  '공지',
  '설정',
] as const;

// 방이 있다는 것을 알리는 글이다. 권한이 빠진 화면의 제목도 처음부터 볼 수 없던 사람에게는 보이면 안 된다
const MANAGER_CHAT_TRACE_PATTERN = /톡방|부모임장만 보는 방|함께 보는 사람|이 방 알림|모임 관리자만 볼 수 있어요/;

const CLUB_NOT_FOUND_CODE = '200003';
const LEADER_NICKNAME = '이투이';
const SUB_LEADER_NICKNAME = '하늘';
const MEMBER_NICKNAME = '바다';
const OUTSIDER_NICKNAME = '바깥사람';
const MESSAGE_TEXT_MAX_LENGTH = 1000;
const MOBILE_VIEWPORT = { width: 375, height: 812 } as const;
// 신호를 놓쳐도 서버는 15초마다, 화면은 12초마다 다시 확인한다. 신호로 뜨는지 보려면 그보다 짧게 기다려야 한다
const REALTIME_TIMEOUT_MS = 5_000;
const ACCESS_END_LIMIT_MS = 15_000;
const RESPONSE_MARGIN_MS = 2_000;
const REFETCH_WAIT_MS = 30_000;
const DISCONNECTED_TIMEOUT_MS = 15_000;
// 끊긴 뒤 다시 여는 간격은 30초까지 늘어난다
const RECONNECT_TIMEOUT_MS = 60_000;
// 늦게 온 응답이 다른 화면을 그리면 드러날 시간이다
const SETTLE_MS = 1_000;
const LONG_TEST_TIMEOUT_MS = 300_000;

interface ManagerChatClub {
  clubId: number;
  leader: ClubTestAccount;
  subLeader: ClubTestAccount;
  member: ClubTestAccount;
  apiPage: Page;
}

test.beforeEach(() => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(180_000);
});

async function registerManagerChatClubByApi(
  apiPage: Page,
  leader: ClubTestAccount,
  { subLeader, memberList = [] }: { subLeader?: ClubTestAccount; memberList?: readonly ClubTestAccount[] }
): Promise<number> {
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, subLeader ? [subLeader, ...memberList] : memberList);
  if (subLeader) await updateClubMemberRoleByApi(apiPage, leader, clubId, subLeader.account.nickname, 'SUB_LEADER');
  return clubId;
}

// page 는 모임장으로 로그인된 채 남는다. 모임 채팅은 꺼져 있어 톡방이 그 설정에 기대지 않는 것도 함께 본다
async function prepareManagerChatClub(
  page: Page,
  openOtherPage: () => Promise<Page>,
  testInfo: TestInfo,
  { isSubLeaderAssigned = true }: { isSubLeaderAssigned?: boolean } = {}
): Promise<ManagerChatClub> {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [subLeader, member] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [
    SUB_LEADER_NICKNAME,
    MEMBER_NICKNAME,
  ]);
  const clubId = await registerManagerChatClubByApi(
    apiPage,
    leader,
    isSubLeaderAssigned ? { subLeader, memberList: [member] } : { memberList: [subLeader, member] }
  );
  return { clubId, leader, subLeader, member, apiPage };
}

const main = (page: Page): Locator => page.getByRole('main');

const text = (scope: Page | Locator, value: string): Locator => scope.getByText(value, { exact: true });

const heading = (page: Page, name: string): Locator => page.getByRole('heading', { name, exact: true });

const clubTabNavigation = (page: Page): Locator =>
  page.getByRole('navigation', { name: CHAT_TEXT.CLUB_TABS, exact: true });

const clubTabList = (page: Page): Locator => clubTabNavigation(page).getByRole('link');

const managerNotificationSwitch = (scope: Page | Locator): Locator =>
  scope.getByRole('switch', { name: TEXT.NOTIFICATION_ENABLED, exact: true });

const clubMembersLink = (page: Page): Locator =>
  main(page).getByRole('link', { name: TEXT.CLUB_MEMBERS_LINK, exact: true });

const unreadLink = (page: Page): Locator => main(page).getByRole('link', { name: /^관리자 톡방 새 메시지/ });

const clubCard = (page: Page, clubId: number): Locator =>
  main(page).locator(`a[href="${CHAT_ROUTE.CLUB_HOME(clubId)}"]`);

const buildMessageTextList = (count: number, label: string): string[] =>
  Array.from({ length: count }, (_, index) => `${label} ${String(index + 1).padStart(3, '0')}`);

function waitForManagerChat(page: Page, clubId: number, status: number, timeout?: number): Promise<Response> {
  return page.waitForResponse(
    (response) =>
      isChatResponse(response, 'GET', CHAT_API_PATH.CHAT(clubId, MANAGER_CHAT)) && response.status() === status,
    { timeout }
  );
}

async function expectClubHomeVisible(page: Page, clubId: number): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === CHAT_ROUTE.CLUB_HOME(clubId));
  await expect(main(page).getByRole('region', { name: TEXT.NEXT_MEETING, exact: true })).toBeVisible();
}

async function openClubHome(page: Page, clubId: number): Promise<void> {
  await page.goto(CHAT_ROUTE.CLUB_HOME(clubId));
  await waitForHydration(page);
  await expectClubHomeVisible(page, clubId);
}

const toClubMenuName = (unreadCount: number): string =>
  unreadCount === 0 ? CHAT_TEXT.CLUB_MENU : `${CHAT_TEXT.CLUB_MENU}, ${CHAT_TEXT.UNREAD_COUNT(unreadCount)}`;

const toTabName = (name: string, unreadCount: number): string => `${name} ${CHAT_TEXT.UNREAD_COUNT(unreadCount)}`;

// 헤더의 점과 카드의 숫자는 같은 조회를 읽는다
async function expectUnreadCount(page: Page, clubId: number, unreadCount: number): Promise<void> {
  await expect(clubMenuLink(page)).toHaveAccessibleName(toClubMenuName(unreadCount));
  await expect(clubCard(page, clubId)).toBeVisible();
  if (unreadCount === 0) {
    await expect(clubMenuLink(page).locator('span[aria-hidden="true"]')).toHaveCount(0);
    await expect(clubCard(page, clubId)).not.toContainText('안 읽은 메시지');
    return;
  }
  await expect(clubMenuLink(page).locator('span[aria-hidden="true"]')).toBeVisible();
  await expect(text(clubCard(page, clubId), CHAT_TEXT.UNREAD_COUNT(unreadCount))).toBeAttached();
}

async function openMyClubs(page: Page, clubId: number, unreadCounts: ChatUnreadCounts): Promise<void> {
  expect(await gotoWithUnreadCounts(page, CHAT_ROUTE.MY_CLUBS, clubId), '화면이 받은 안 읽은 수').toEqual(unreadCounts);
  await expectUnreadCount(page, clubId, unreadCounts.chat + unreadCounts.managerChat);
}

function countRequests(page: Page, method: string, path: string): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (isChatRequest(request, method, path)) count += 1;
  });
  return () => count;
}

interface SeenText {
  read: () => Promise<string>;
  clear: () => Promise<void>;
}

// 잠깐 보였다 사라진 글도 남도록 문서가 바뀔 때마다 모은다. 다음에 여는 문서부터 모으므로 화면을 열기 전에 부른다
async function collectSeenText(page: Page): Promise<SeenText> {
  await page.addInitScript(() => {
    const seenTextSet = new Set<string>();
    const collect = () => {
      seenTextSet.add(document.title);
      const walker = document.createTreeWalker(document, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) =>
        node instanceof HTMLScriptElement || node instanceof HTMLStyleElement
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT
      );
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if (!(node instanceof Element)) {
          seenTextSet.add(node.textContent ?? '');
          continue;
        }
        for (const name of ['aria-label', 'title', 'alt', 'placeholder']) {
          const value = node.getAttribute(name);
          if (value !== null) seenTextSet.add(value);
        }
      }
    };
    new MutationObserver(collect).observe(document, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    Object.assign(window, { e2eSeenTextSet: seenTextSet });
  });
  return {
    read: () =>
      page.evaluate(() => [...(window as unknown as { e2eSeenTextSet: Set<string> }).e2eSeenTextSet].join('\n')),
    clear: () => page.evaluate(() => (window as unknown as { e2eSeenTextSet: Set<string> }).e2eSeenTextSet.clear()),
  };
}

const STORAGE_PROBE_TEXT = '저장 공간에 넣어 본 글';

async function writeStorageProbe(page: Page): Promise<void> {
  await page.evaluate(async (probeText) => {
    localStorage.setItem('e2e', probeText);
    sessionStorage.setItem('e2e', probeText);
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('e2e');
      request.onupgradeneeded = () => {
        request.result.createObjectStore('e2e').put(probeText, 'e2e');
      };
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
    await (await caches.open('e2e')).put('/e2e', new globalThis.Response(probeText));
  }, STORAGE_PROBE_TEXT);
}

async function readStoredText(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const readRequest = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const storedList: unknown[] = [{ ...localStorage }, { ...sessionStorage }];
    for (const { name } of await indexedDB.databases()) {
      if (name === undefined) continue;
      const database = await readRequest(indexedDB.open(name));
      for (const storeName of database.objectStoreNames) {
        storedList.push(await readRequest(database.transaction(storeName).objectStore(storeName).getAll()));
      }
      database.close();
    }
    for (const cacheName of await caches.keys()) {
      const cache = await caches.open(cacheName);
      for (const request of await cache.keys()) {
        storedList.push(request.url, await (await cache.match(request))?.text());
      }
    }
    return JSON.stringify(storedList);
  });
}

// 연결을 먼저 끊고 막으면 이미 열린 스트림이 남지 않는다. 브라우저는 다시 온라인이라 실시간 연결만 끊긴 상태가 된다
async function blockManagerChatStream(page: Page, clubId: number): Promise<() => Promise<void>> {
  const isStreamPath = (url: URL) => url.pathname === CHAT_API_PATH.STREAM(clubId, MANAGER_CHAT);
  let blockedCount = 0;
  await page.context().setOffline(true);
  await expect(text(page, CHAT_TEXT.OFFLINE)).toBeVisible();
  await page.route(isStreamPath, (route) => {
    blockedCount += 1;
    return route.abort('failed');
  });
  await page.context().setOffline(false);
  await expect
    .poll(() => blockedCount, { message: '다시 여는 연결을 막았다', timeout: DISCONNECTED_TIMEOUT_MS })
    .toBeGreaterThan(0);
  return () => page.unroute(isStreamPath);
}

async function expectAccessEnded(page: Page, clubId: number, messageTextList: readonly string[]): Promise<void> {
  await expect(heading(page, TEXT.ACCESS_ENDED)).toBeVisible();
  await expect(main(page).getByRole('link', { name: TEXT.GO_CLUB_HOME, exact: true })).toHaveAttribute(
    'href',
    CHAT_ROUTE.CLUB_HOME(clubId)
  );
  await expect(clubTabNavigation(page)).toHaveCount(0);
  await expect(messageField(page)).toHaveCount(0);
  await expect(page.getByText(TEXT.INFO)).toHaveCount(0);
  for (const messageText of messageTextList) await expect(page.getByText(messageText)).toHaveCount(0);
}

test('모임 관리자에게만 관리자 톡방 탭이 있다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, subLeader, member, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  const chatEnabledClubId = await registerManagerChatClubByApi(apiPage, leader, { subLeader, memberList: [member] });
  await updateChatEnabledByApi(apiPage, leader, chatEnabledClubId, true);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  const memberPage = await openPageAs(openOtherPage, member);

  for (const managerPage of [page, subLeaderPage]) {
    await openClubHome(managerPage, chatEnabledClubId);
    await expect(clubTabList(managerPage)).toHaveText([...CHAT_ENABLED_MANAGER_TAB_LIST]);
    await openClubHome(managerPage, clubId);
    await expect(clubTabList(managerPage), '모임 채팅을 끈 모임').toHaveText([...MANAGER_TAB_LIST]);

    await clubTab(managerPage, TEXT.MANAGER_CHAT_TAB).click();
    await expect(managerPage).toHaveURL((url) => url.pathname === ROUTE.MANAGER_CHAT(clubId));
    await expect(messageField(managerPage)).toBeEditable();
    await expect(clubTab(managerPage, TEXT.MANAGER_CHAT_TAB)).toHaveAttribute('aria-current', 'page');
  }

  await openClubHome(memberPage, chatEnabledClubId);
  await expect(clubTabList(memberPage)).toHaveText([...CHAT_ENABLED_MEMBER_TAB_LIST]);
  await openClubHome(memberPage, clubId);
  await expect(clubTabList(memberPage), '모임 채팅을 끈 모임').toHaveText([...MEMBER_TAB_LIST]);
});

test('모임원이 주소로 열면 없는 페이지다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  const messageText = '모임 관리자만 나눈 이야기';
  await registerChatMessagesByApi(apiPage, leader, clubId, [messageText], MANAGER_CHAT);
  const [outsider] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [OUTSIDER_NICKNAME]);

  // 볼 수 있는 사람의 화면에서 잡혀야 아래의 '없다' 가 뜻이 있다
  const leaderSeenText = await collectSeenText(page);
  await openWritableChat(page, clubId, MANAGER_CHAT);
  await expect(chatMessage(page, messageText)).toBeVisible();
  for (const seen of [MANAGER_CHAT_TRACE_PATTERN, messageText]) expect(await leaderSeenText.read()).toMatch(seen);

  for (const testAccount of [member, outsider]) {
    const blockedPage = await openPageAs(openOtherPage, testAccount);
    const seenText = await collectSeenText(blockedPage);
    const rejected = waitForManagerChat(blockedPage, clubId, 404);
    const clubReceived = blockedPage.waitForResponse((response) =>
      isChatResponse(response, 'GET', API_PATH.CLUB(clubId))
    );
    await blockedPage.goto(ROUTE.MANAGER_CHAT(clubId));
    expect(((await (await rejected).json()) as ApiResponse<null>).code).toBe(CLUB_NOT_FOUND_CODE);
    await clubReceived;
    await expect(heading(blockedPage, TEXT.NOT_FOUND)).toBeVisible();
    await blockedPage.waitForTimeout(SETTLE_MS);

    await expect(heading(blockedPage, TEXT.NOT_FOUND)).toBeVisible();
    await expect(main(blockedPage).getByRole('link', { name: TEXT.GO_HOME, exact: true })).toHaveAttribute(
      'href',
      CHAT_ROUTE.HOME
    );
    await expect(clubTabNavigation(blockedPage)).toHaveCount(0);
    const documentTitle = await blockedPage.title();
    expect(documentTitle).not.toBe('');
    const seen = await seenText.read();
    for (const shownText of [TEXT.NOT_FOUND, documentTitle]) expect(seen, '글과 문서 제목을 모았다').toContain(shownText);
    expect(seen).not.toMatch(MANAGER_CHAT_TRACE_PATTERN);
    for (const hiddenText of [messageText, CHAT_TEXT.CLUB_MEMBER_REQUIRED]) expect(seen).not.toContain(hiddenText);
  }
});

test('부모임장을 해제하면 열린 화면이 바로 닫힌다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, leader, subLeader, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  const updateSubLeaderRole = (memberRole: 'SUB_LEADER' | 'MEMBER') =>
    updateClubMemberRoleByApi(apiPage, leader, clubId, SUB_LEADER_NICKNAME, memberRole);
  const isManagerChatPath = (url: URL) => url.pathname === CHAT_API_PATH.CHAT(clubId, MANAGER_CHAT);

  await test.step('실시간 연결의 신호로 닫힌다', async () => {
    const messageText = '해제되기 전에 보낸 메시지';
    await openWritableChat(page, clubId, MANAGER_CHAT);
    await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
    await registerChatMessageThroughScreen(subLeaderPage, clubId, messageText, MANAGER_CHAT);
    await expect(clubTab(subLeaderPage, TEXT.MANAGER_CHAT_TAB)).toBeVisible();
    const received = chatMessage(page, messageText);
    await expect(received).toContainText(TEXT.SUB_LEADER);
    await expect(heading(page, TEXT.MEMBER_COUNT(2))).toBeVisible();
    await markDocument(subLeaderPage);

    // 12초마다 다시 묻는 요청이 때마침 닫은 것을 신호로 닫힌 것으로 보지 않게 그 요청만 막는다
    await subLeaderPage.route(isManagerChatPath, (route) => route.abort('failed'));
    await updateSubLeaderRole('MEMBER');
    await expect(heading(subLeaderPage, TEXT.ACCESS_ENDED)).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
    await expectAccessEnded(subLeaderPage, clubId, [messageText]);

    await expect(heading(page, TEXT.MEMBER_COUNT(1))).toBeVisible();
    await expect(received).toContainText(SUB_LEADER_NICKNAME);
    await expect(received, '해제된 사람의 역할 아이콘은 없다').not.toContainText(TEXT.SUB_LEADER);

    await main(subLeaderPage).getByRole('link', { name: TEXT.GO_CLUB_HOME, exact: true }).click();
    await expectClubHomeVisible(subLeaderPage, clubId);
    await expect(clubTabList(subLeaderPage)).toHaveText([...MEMBER_TAB_LIST]);
    await expectSameDocument(subLeaderPage);

    await subLeaderPage.unroute(isManagerChatPath);
    await subLeaderPage.goto(ROUTE.MANAGER_CHAT(clubId));
    await expect(heading(subLeaderPage, TEXT.NOT_FOUND), '주소로 다시 열어도 방이 열리지 않는다').toBeVisible();
  });

  await test.step('신호를 놓쳐도 15초 안에 닫힌다. 좁은 화면이다', async () => {
    const messageText = '다시 지정된 뒤의 메시지';
    await updateSubLeaderRole('SUB_LEADER');
    await registerChatMessagesByApi(apiPage, leader, clubId, [messageText], MANAGER_CHAT);
    await subLeaderPage.setViewportSize(MOBILE_VIEWPORT);
    await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
    await expect(chatMessage(subLeaderPage, messageText)).toBeVisible();
    await expect(clubTab(subLeaderPage, TEXT.MANAGER_CHAT_TAB)).toBeVisible();
    await markDocument(subLeaderPage);
    const unblockStream = await blockManagerChatStream(subLeaderPage, clubId);

    // 막 다시 물은 뒤에 해제해야 가장 오래 걸리는 경우를 본다. 아무 때나 해제하면 간격이 길어져도 통과할 수 있다
    await waitForManagerChat(subLeaderPage, clubId, 200, REFETCH_WAIT_MS);
    const rejected = waitForManagerChat(subLeaderPage, clubId, 404, REFETCH_WAIT_MS);
    const demoteStartMs = Date.now();
    await updateSubLeaderRole('MEMBER');
    await rejected;
    await expect(heading(subLeaderPage, TEXT.ACCESS_ENDED)).toBeVisible();
    const elapsedMs = Date.now() - demoteStartMs;
    await expectAccessEnded(subLeaderPage, clubId, [messageText]);
    expect(elapsedMs, '해제된 뒤 닫힐 때까지의 시간').toBeLessThanOrEqual(ACCESS_END_LIMIT_MS);
    await expectSameDocument(subLeaderPage);

    await expect(subLeaderPage.getByRole('banner')).toHaveCount(0);
    const clubHomeLink = subLeaderPage.getByRole('link', { name: TEXT.GO_CLUB_HOME, exact: true });
    await expect(clubHomeLink.filter({ visible: true }), '상단 바의 뒤로와 카드의 버튼이다').toHaveCount(2);
    await main(subLeaderPage).getByRole('link', { name: TEXT.GO_CLUB_HOME, exact: true }).click();
    await expectClubHomeVisible(subLeaderPage, clubId);
    await expect(clubTabList(subLeaderPage)).toHaveText([...MEMBER_TAB_LIST]);
    await unblockStream();
  });
});

test('권한이 빠지면 브라우저의 메시지를 지운다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, subLeader, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  const [receivedText, sentText, draftText] = ['모임장이 남긴 메시지', '부모임장이 보낸 메시지', '보내지 않고 쓰던 글'];
  const messageTextList = [receivedText, sentText, draftText];
  await registerChatMessagesByApi(apiPage, leader, clubId, [receivedText], MANAGER_CHAT);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  const seenText = await collectSeenText(subLeaderPage);
  await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
  await expect(chatMessage(subLeaderPage, receivedText)).toBeVisible();
  await registerChatMessageThroughScreen(subLeaderPage, clubId, sentText, MANAGER_CHAT);
  await expect(chatMessage(subLeaderPage, sentText)).toBeVisible();
  await fillMessage(subLeaderPage, draftText);
  const expectNoStoredMessage = async () => {
    const storedText = await readStoredText(subLeaderPage);
    for (const messageText of messageTextList) expect(storedText).not.toContain(messageText);
  };

  await writeStorageProbe(subLeaderPage);
  expect((await readStoredText(subLeaderPage)).split(STORAGE_PROBE_TEXT), '저장 공간 넷을 모두 읽는다').toHaveLength(5);
  await expectNoStoredMessage();

  await updateClubMemberRoleByApi(apiPage, leader, clubId, SUB_LEADER_NICKNAME, 'MEMBER');
  await expect(heading(subLeaderPage, TEXT.ACCESS_ENDED)).toBeVisible({
    timeout: ACCESS_END_LIMIT_MS,
  });
  await expectAccessEnded(subLeaderPage, clubId, messageTextList);
  await expectNoStoredMessage();

  await main(subLeaderPage).getByRole('link', { name: TEXT.GO_CLUB_HOME, exact: true }).click();
  await expectClubHomeVisible(subLeaderPage, clubId);
  await expect(clubTabList(subLeaderPage)).toHaveText([...MEMBER_TAB_LIST]);
  for (const seen of [MANAGER_CHAT_TRACE_PATTERN, receivedText]) expect(await seenText.read()).toMatch(seen);
  await seenText.clear();
  await subLeaderPage.goBack();
  await expect(subLeaderPage).toHaveURL((url) => url.pathname === ROUTE.MANAGER_CHAT(clubId));
  await expect(heading(subLeaderPage, TEXT.NOT_FOUND)).toBeVisible();
  const seenAfterBack = await seenText.read();
  expect(seenAfterBack).toContain(TEXT.NOT_FOUND);
  expect(seenAfterBack, '뒤로 가도 옛 방이 잠깐도 보이지 않는다').not.toMatch(MANAGER_CHAT_TRACE_PATTERN);
  for (const messageText of messageTextList) expect(seenAfterBack).not.toContain(messageText);
  await expectNoStoredMessage();
});

test('보낸 메시지가 다른 관리자 화면에 바로 뜬다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, subLeader, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  await openWritableChat(page, clubId, MANAGER_CHAT);
  await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
  await markDocument(subLeaderPage);

  await registerChatMessageThroughScreen(page, clubId, '모임장이 보낸 메시지', MANAGER_CHAT);
  await expect(chatMessage(page, '모임장이 보낸 메시지')).toHaveCount(1);
  const received = chatMessage(subLeaderPage, '모임장이 보낸 메시지');
  await expect(received).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
  await expect(received).toContainText(LEADER_NICKNAME);

  await registerChatMessageThroughScreen(subLeaderPage, clubId, '부모임장이 답한 메시지', MANAGER_CHAT);
  const answered = chatMessage(page, '부모임장이 답한 메시지');
  await expect(answered).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
  await expect(answered).toContainText(SUB_LEADER_NICKNAME);
  for (const chatPage of [page, subLeaderPage]) {
    await expect(chatMessage(chatPage, /보낸 메시지|답한 메시지/)).toHaveText([
      /모임장이 보낸 메시지/,
      /부모임장이 답한 메시지/,
    ]);
  }
  await expectSameDocument(subLeaderPage);

  await test.step('대화를 올려도 안내가 대화 영역 맨 위에 있다', async () => {
    const banner = text(page, TEXT.BANNER);
    const expectBannerOnTop = async () => {
      await expect(banner).toBeVisible();
      const [bannerBox, listBox] = [await banner.boundingBox(), await chatMessageList(page).boundingBox()];
      expect(Math.abs(bannerBox!.y + bannerBox!.height - listBox!.y), '안내와 대화 사이의 간격').toBeLessThanOrEqual(1);
    };
    await expect(text(subLeaderPage, TEXT.BANNER)).toBeVisible();
    const messageTextList = buildMessageTextList(40, '쌓인 메시지');
    await registerChatMessagesByApi(apiPage, subLeader, clubId, messageTextList, MANAGER_CHAT);
    await expect(chatMessage(page, messageTextList[39])).toBeInViewport();
    await expectBannerOnTop();
    await scrollChatToTop(page);
    await expect(chatMessage(page, '모임장이 보낸 메시지')).toBeInViewport();
    await expect(chatMessage(page, messageTextList[39])).not.toBeInViewport();
    await expectBannerOnTop();
  });
});

test('1000자를 넘으면 보낼 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  await openWritableChat(page, clubId, MANAGER_CHAT);
  const field = messageField(page);
  const exceededGuide = text(page, CHAT_TEXT.MAX_LENGTH_EXCEEDED);
  const maxLengthText = '가나다라마바사아자차'.repeat(MESSAGE_TEXT_MAX_LENGTH / 10);
  const getSendRequestCount = countRequests(page, 'POST', CHAT_API_PATH.MESSAGES(clubId, MANAGER_CHAT));

  await fillMessage(page, '공백으로 바꿀 글');
  await field.fill('   ');
  await field.press('Enter');

  await field.fill(maxLengthText);
  await expect(field).toHaveValue(maxLengthText);
  await expect(text(page, CHAT_TEXT.KEY_GUIDE)).toBeVisible();
  await expect(exceededGuide).toHaveCount(0);

  await field.press('End');
  await field.pressSequentially('타');
  await expect(exceededGuide).toBeVisible();
  await expect(field).toHaveValue(maxLengthText);

  await field.fill(`${maxLengthText}넘친 글`);
  await expect(exceededGuide).toBeVisible();
  await expect(field).toHaveValue(maxLengthText);

  const sent = await registerChatMessageThroughScreen(page, clubId, maxLengthText, MANAGER_CHAT);
  expect(sent.messageText).toBe(maxLengthText);
  await expect(chatMessage(page, maxLengthText)).toHaveCount(1);
  expect(getSendRequestCount(), '공백만 있는 글은 보내지 않았다').toBe(1);
});

test('관리자 톡방에는 숨기기가 없다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, subLeader } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  await openWritableChat(page, clubId, MANAGER_CHAT);
  await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
  const [theirText, myText] = ['모임장이 신고할 메시지', '모임장이 지울 메시지'];
  const { messageId: theirMessageId } = await registerChatMessageThroughScreen(
    subLeaderPage,
    clubId,
    theirText,
    MANAGER_CHAT
  );
  const theirs = chatMessage(page, theirText);
  await expect(theirs).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
  const { messageId: myMessageId } = await registerChatMessageThroughScreen(page, clubId, myText, MANAGER_CHAT);
  await expect(chatMessage(subLeaderPage, myText)).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });

  const expectMenu = async (messageText: string, itemNameList: readonly string[]) => {
    const menu = await openMessageMenu(page, chatMessage(page, messageText));
    await expect(menu.getByRole('menuitem')).toHaveText([...itemNameList]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
  };
  await expectMenu(theirText, [CHAT_TEXT.REPORT]);
  await expectMenu(myText, [CHAT_TEXT.DELETE]);

  await test.step('남의 메시지를 신고한다', async () => {
    const dialog = await openReportDialog(page, theirs);
    await dialog.getByRole('radio', { name: '광고·도배', exact: true }).click();
    const reported = page.waitForResponse((response) =>
      isChatResponse(response, 'POST', CHAT_API_PATH.MESSAGE_REPORTS(clubId, theirMessageId))
    );
    await chatButton(dialog, CHAT_TEXT.REPORT_SUBMIT).click();
    expect((await reported).status(), '메시지 신고 응답').toBe(200);
    await expect(chatToast(page, CHAT_TEXT.REPORTED)).toBeVisible();
    await expect(reportDialog(page)).toHaveCount(0);
    await expect(theirs, '신고한 메시지는 그대로 보인다').toBeVisible();

    await openWritableChat(page, clubId, MANAGER_CHAT);
    await expect(text(await openReportDialog(page, theirs), CHAT_TEXT.REPORT_ALREADY_EXISTS)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(reportDialog(page)).toHaveCount(0);
  });

  await test.step('내 메시지를 지운다', async () => {
    await deleteChatMessageThroughScreen(page, clubId, chatMessage(page, myText), myMessageId, MANAGER_CHAT);
    for (const chatPage of [page, subLeaderPage]) {
      const deleted = chatMessage(chatPage, CHAT_TEXT.DELETED_MESSAGE);
      await expect(deleted).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
      await expect(chatPage.getByText(myText)).toHaveCount(0);
      await expect(chatButton(deleted, CHAT_TEXT.MENU)).toHaveCount(0);
    }
  });
});

test('함께 보는 사람과 알림 토글이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, subLeader } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  const expectManagerList = async (scope: Locator) => {
    const managerList = scope.getByRole('listitem');
    await expect(managerList, '모임원은 목록에 없다').toHaveCount(2);
    await expect(managerList.nth(0)).toContainText(LEADER_NICKNAME);
    await expect(text(managerList.nth(0), TEXT.LEADER)).toBeAttached();
    await expect(managerList.nth(1)).toContainText(SUB_LEADER_NICKNAME);
    await expect(text(managerList.nth(1), TEXT.SUB_LEADER)).toBeAttached();
    await expect(text(scope, TEXT.GUIDE)).toBeVisible();
    await expect(scope.getByRole('button', { name: /나가기/ })).toHaveCount(0);
  };

  await openWritableChat(page, clubId, MANAGER_CHAT);
  await expect(heading(page, TEXT.MEMBER_COUNT(2))).toBeVisible();
  await expectManagerList(main(page).getByRole('complementary'));
  await expect(managerNotificationSwitch(page)).toBeChecked();
  const updated = page.waitForResponse((response) =>
    isChatResponse(response, 'PUT', CHAT_API_PATH.NOTIFICATION_ENABLED(clubId, MANAGER_CHAT))
  );
  await managerNotificationSwitch(page).click();
  const response = await updated;
  expect(response.status(), '이 방 알림 변경 응답').toBe(200);
  expect(response.request().postDataJSON()).toEqual({ notificationEnabled: false });
  await expect(managerNotificationSwitch(page)).not.toBeChecked();
  await openWritableChat(page, clubId, MANAGER_CHAT);
  await expect(managerNotificationSwitch(page), '다시 열어도 꺼져 있다').not.toBeChecked();

  await test.step('좁은 화면에서는 상단 바의 팝업으로 본다', async () => {
    const mobilePage = await openPageAs(openOtherPage, subLeader);
    await mobilePage.setViewportSize(MOBILE_VIEWPORT);
    await openWritableChat(mobilePage, clubId, MANAGER_CHAT);
    await expect(text(mobilePage, TEXT.BANNER)).toBeVisible();
    await expect(clubTab(mobilePage, TEXT.MANAGER_CHAT_TAB)).toHaveAttribute('aria-current', 'page');
    const infoButton = chatButton(mobilePage, TEXT.INFO);
    await expect(infoButton).toBeVisible();
    await expect(mobilePage.getByRole('banner'), '웹 머리말 대신 상단 바가 있다').toHaveCount(0);
    await expect(managerNotificationSwitch(mobilePage)).toHaveCount(0);

    await infoButton.click();
    const dialog = mobilePage.getByRole('dialog', { name: TEXT.MEMBER_COUNT(2), exact: true });
    await expect(dialog).toBeVisible();
    await expectManagerList(dialog);
    await expect(managerNotificationSwitch(dialog), '모임장이 끈 알림은 부모임장과 무관하다').toBeChecked();
    await mobilePage.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(messageField(mobilePage)).toBeEditable();
  });
});

test('이 방 알림을 끄면 안 읽은 표시가 보이지 않는다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, leader, subLeader, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  await updateChatEnabledByApi(apiPage, leader, clubId, true);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  const sendToChat = (messageTextList: readonly string[]) =>
    registerChatMessagesByApi(apiPage, leader, clubId, messageTextList);
  const sendToManagerChat = (messageTextList: readonly string[]) =>
    registerChatMessagesByApi(apiPage, leader, clubId, messageTextList, MANAGER_CHAT);
  const readUnreadCounts = () => readChatUnreadCountsByApi(apiPage, subLeader, clubId);
  const notificationRows = main(subLeaderPage).getByRole('list').getByRole('listitem');
  const openNotifications = async () => {
    await subLeaderPage.goto(ROUTE.NOTIFICATIONS);
    await waitForHydration(subLeaderPage);
    await expect(subLeaderPage.getByRole('heading', { name: TEXT.NOTIFICATIONS, level: 1 })).toBeVisible();
    await expect(notificationRows.filter({ hasText: TEXT.SUB_LEADER_ASSIGNED_NOTIFICATION })).toHaveCount(1);
  };
  await openNotifications();
  const notificationCount = await notificationRows.count();

  await test.step('두 방의 수를 합쳐 보인다', async () => {
    await sendToChat(['모임 채팅의 메시지 하나', '모임 채팅의 메시지 둘']);
    await sendToManagerChat(['톡방의 메시지 하나', '톡방의 메시지 둘', '톡방의 메시지 셋']);
    await openMyClubs(subLeaderPage, clubId, { chat: 2, managerChat: 3 });
    await gotoWithUnreadCounts(subLeaderPage, CHAT_ROUTE.HOME, clubId);
    await expectUnreadCount(subLeaderPage, clubId, 5);
    await gotoWithUnreadCounts(subLeaderPage, CHAT_ROUTE.CLUB_HOME(clubId), clubId);
    await expect(clubTab(subLeaderPage, toTabName(CHAT_TEXT.CHAT_TAB, 2))).toBeVisible();
    await expect(clubTab(subLeaderPage, toTabName(TEXT.MANAGER_CHAT_TAB, 3))).toBeVisible();
  });

  await test.step('모임 채팅을 보는 동안에도 톡방의 수는 남는다', async () => {
    await openChat(subLeaderPage, clubId);
    await expect(chatMessage(subLeaderPage, '모임 채팅의 메시지 둘')).toBeVisible();
    await expect.poll(readUnreadCounts, { message: '모임 채팅을 연 뒤' }).toEqual({ chat: 0, managerChat: 3 });
    await expect(clubTab(subLeaderPage, toTabName(TEXT.MANAGER_CHAT_TAB, 3))).toBeVisible();
    await expect(clubMenuLink(subLeaderPage)).toHaveAccessibleName(toClubMenuName(3));
  });

  await test.step('톡방을 열면 읽은 것이 되고 알림을 끈다', async () => {
    await openChat(subLeaderPage, clubId, MANAGER_CHAT);
    await expect(chatMessage(subLeaderPage, '톡방의 메시지 셋')).toBeVisible();
    await expect.poll(readUnreadCounts, { message: '톡방을 연 뒤' }).toEqual({ chat: 0, managerChat: 0 });
    const updated = subLeaderPage.waitForResponse((response) =>
      isChatResponse(response, 'PUT', CHAT_API_PATH.NOTIFICATION_ENABLED(clubId, MANAGER_CHAT))
    );
    await managerNotificationSwitch(subLeaderPage).click();
    expect((await updated).status(), '이 방 알림 변경 응답').toBe(200);
    await expect(managerNotificationSwitch(subLeaderPage)).not.toBeChecked();
  });

  await test.step('끈 동안 온 톡방의 메시지는 세지 않는다', async () => {
    // 톡방을 띄워 두면 온 메시지를 읽은 것으로 보므로 다른 화면으로 옮긴 뒤에 보낸다
    await openMyClubs(subLeaderPage, clubId, { chat: 0, managerChat: 0 });
    await sendToManagerChat(['알림을 끈 동안의 톡방 메시지']);
    await openMyClubs(subLeaderPage, clubId, { chat: 0, managerChat: 0 });

    await sendToChat(['알림을 끈 동안의 모임 채팅 메시지']);
    await openMyClubs(subLeaderPage, clubId, { chat: 1, managerChat: 0 });
    await gotoWithUnreadCounts(subLeaderPage, CHAT_ROUTE.CLUB_HOME(clubId), clubId);
    await expect(clubTab(subLeaderPage, toTabName(CHAT_TEXT.CHAT_TAB, 1))).toBeVisible();
    await expect(clubTab(subLeaderPage, TEXT.MANAGER_CHAT_TAB)).toBeVisible();
  });

  // 다시 켜면 보여야 위의 0 이 메시지가 없어서가 아니라 알림을 꺼서다
  await updateChatNotificationEnabledByApi(apiPage, subLeader, clubId, true, MANAGER_CHAT);
  await openMyClubs(subLeaderPage, clubId, { chat: 1, managerChat: 1 });

  await openNotifications();
  await expect(notificationRows, '알림 목록에는 항목이 생기지 않는다').toHaveCount(notificationCount);
});

test('모임 홈에 새 메시지 줄이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, subLeader, member, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  await updateChatEnabledByApi(apiPage, leader, clubId, true);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  const memberPage = await openPageAs(openOtherPage, member);
  const sendToManagerChat = (messageTextList: readonly string[]) =>
    registerChatMessagesByApi(apiPage, leader, clubId, messageTextList, MANAGER_CHAT);
  // 줄이 없는 화면은 수를 받기 전과 같아 보인다. 모임 채팅의 안 읽은 메시지를 하나 두고 헤더에 뜬 수로 받은 것을 확인한다
  await registerChatMessagesByApi(apiPage, leader, clubId, ['모임 채팅에 남겨 둔 메시지']);
  const openClubHomeWithUnreadCounts = async (clubHomePage: Page, managerChat: number) => {
    const unreadCounts = await gotoWithUnreadCounts(clubHomePage, CHAT_ROUTE.CLUB_HOME(clubId), clubId);
    expect(unreadCounts, '화면이 받은 안 읽은 수').toEqual({ chat: 1, managerChat });
    await expect(clubMenuLink(clubHomePage)).toHaveAccessibleName(toClubMenuName(1 + managerChat));
    await expectClubHomeVisible(clubHomePage, clubId);
  };

  await openClubHomeWithUnreadCounts(subLeaderPage, 0);
  await expect(unreadLink(subLeaderPage)).toHaveCount(0);

  await sendToManagerChat(['톡방의 메시지 하나', '톡방의 메시지 둘']);
  await openClubHomeWithUnreadCounts(memberPage, 0);
  await expect(unreadLink(memberPage), '모임원에게는 늘 없다').toHaveCount(0);
  await openClubHomeWithUnreadCounts(subLeaderPage, 2);
  await expect(unreadLink(subLeaderPage)).toHaveAccessibleName(TEXT.UNREAD_LINK(2));

  await unreadLink(subLeaderPage).click();
  await expect(subLeaderPage).toHaveURL((url) => url.pathname === ROUTE.MANAGER_CHAT(clubId));
  await expect(chatMessage(subLeaderPage, '톡방의 메시지 둘')).toBeVisible();
  await expect
    .poll(() => readChatUnreadCountsByApi(apiPage, subLeader, clubId), { message: '톡방을 연 뒤' })
    .toEqual({ chat: 1, managerChat: 0 });
  await openClubHomeWithUnreadCounts(subLeaderPage, 0);
  await expect(unreadLink(subLeaderPage), '읽으면 사라진다').toHaveCount(0);

  await updateChatNotificationEnabledByApi(apiPage, subLeader, clubId, false, MANAGER_CHAT);
  await sendToManagerChat(['알림을 끈 동안의 메시지']);
  await openClubHomeWithUnreadCounts(subLeaderPage, 0);
  await expect(unreadLink(subLeaderPage), '알림을 끈 모임 관리자에게는 없다').toHaveCount(0);
  await updateChatNotificationEnabledByApi(apiPage, subLeader, clubId, true, MANAGER_CHAT);
  await openClubHomeWithUnreadCounts(subLeaderPage, 1);
  await expect(unreadLink(subLeaderPage)).toHaveAccessibleName(TEXT.UNREAD_LINK(1));
});

test('부모임장이 없으면 처음 안내가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareManagerChatClub(page, openOtherPage, testInfo, { isSubLeaderAssigned: false });
  await openWritableChat(page, clubId, MANAGER_CHAT);
  await expect(heading(page, TEXT.MEMBER_COUNT(1))).toBeVisible();
  await expect(text(main(page), TEXT.ALONE)).toBeVisible();
  await expect(text(main(page), TEXT.EMPTY)).toHaveCount(0);
  await clubMembersLink(page).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.CLUB_MEMBERS(clubId));
  await expect(heading(page, TEXT.MEMBERS_TITLE(3))).toBeVisible();

  await openWritableChat(page, clubId, MANAGER_CHAT);
  await expect(text(main(page), TEXT.ALONE)).toBeVisible();
  await registerChatMessageThroughScreen(page, clubId, '혼자 남긴 메모', MANAGER_CHAT);
  const expectMemoOnly = async () => {
    await expect(chatMessage(page, '혼자 남긴 메모')).toBeVisible();
    await expect(text(main(page), TEXT.ALONE)).toHaveCount(0);
    await expect(clubMembersLink(page)).toHaveCount(0);
  };
  await expectMemoOnly();
  await openWritableChat(page, clubId, MANAGER_CHAT);
  await expectMemoOnly();
});

test('대화가 없으면 첫 이야기 안내가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, subLeader, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo, {
    isSubLeaderAssigned: false,
  });
  await openWritableChat(page, clubId, MANAGER_CHAT);
  await expect(text(main(page), TEXT.ALONE)).toBeVisible();
  await updateClubMemberRoleByApi(apiPage, leader, clubId, SUB_LEADER_NICKNAME, 'SUB_LEADER');
  await expect(heading(page, TEXT.MEMBER_COUNT(2)), '지정하면 열린 화면이 바로 바뀐다').toBeVisible({
    timeout: REALTIME_TIMEOUT_MS,
  });

  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
  for (const chatPage of [page, subLeaderPage]) {
    await expect(text(main(chatPage), TEXT.EMPTY)).toBeVisible();
    await expect(text(main(chatPage), TEXT.ALONE)).toHaveCount(0);
    await expect(clubMembersLink(chatPage)).toHaveCount(0);
  }

  await registerChatMessageThroughScreen(page, clubId, '첫 이야기예요', MANAGER_CHAT);
  for (const chatPage of [page, subLeaderPage]) {
    await expect(chatMessage(chatPage, '첫 이야기예요')).toBeVisible();
    await expect(text(main(chatPage), TEXT.EMPTY)).toHaveCount(0);
  }
});

test('끊기거나 보내지 못하면 다시 보낼 수 있다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, leader, subLeader, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  await openWritableChat(page, clubId, MANAGER_CHAT);
  await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
  const offlineBanner = text(subLeaderPage, CHAT_TEXT.OFFLINE);
  const expectDisconnected = async () => {
    await expect(text(subLeaderPage, CHAT_TEXT.DISCONNECTED)).toBeVisible({ timeout: DISCONNECTED_TIMEOUT_MS });
    await expect(offlineBanner, '띠는 하나다').toHaveCount(1);
    await expect(messageField(subLeaderPage)).toBeDisabled();
  };
  const expectConnected = async (missedText: string) => {
    await expect(offlineBanner).toHaveCount(0, { timeout: RECONNECT_TIMEOUT_MS });
    await expect(messageField(subLeaderPage)).toBeEditable();
    await expect(chatMessage(subLeaderPage, missedText)).toHaveCount(1);
  };

  await test.step('인터넷이 끊긴다', async () => {
    await subLeaderPage.context().setOffline(true);
    await expectDisconnected();
    await registerChatMessagesByApi(apiPage, leader, clubId, ['인터넷이 끊긴 동안의 메시지'], MANAGER_CHAT);
    const reconnected = waitForChatStream(subLeaderPage, clubId, RECONNECT_TIMEOUT_MS, MANAGER_CHAT);
    await subLeaderPage.context().setOffline(false);
    await reconnected;
    await expectConnected('인터넷이 끊긴 동안의 메시지');
  });

  await test.step('실시간 연결만 끊긴다', async () => {
    const unblockStream = await blockManagerChatStream(subLeaderPage, clubId);
    await expectDisconnected();
    await registerChatMessagesByApi(apiPage, leader, clubId, ['연결만 끊긴 동안의 메시지'], MANAGER_CHAT);
    const reconnected = waitForChatStream(subLeaderPage, clubId, RECONNECT_TIMEOUT_MS, MANAGER_CHAT);
    await unblockStream();
    expect((await reconnected).status(), '다시 연 연결의 응답').toBe(200);
    await expectConnected('연결만 끊긴 동안의 메시지');
  });

  // 5xx 는 실서버로 만들 수 없다
  let isNextSendFailing = false;
  const sentList: { messageText: string; messageRegisterReqId: string }[] = [];
  await subLeaderPage.route(
    (url) => url.pathname === CHAT_API_PATH.MESSAGES(clubId, MANAGER_CHAT),
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      sentList.push(route.request().postDataJSON() as (typeof sentList)[number]);
      if (!isNextSendFailing) return route.continue();
      isNextSendFailing = false;
      await route.fulfill({ status: 500, json: { code: '900000', message: 'server error', data: null } });
    }
  );
  const sendAndFail = async (messageText: string): Promise<Locator> => {
    await fillMessage(subLeaderPage, messageText);
    isNextSendFailing = true;
    await messageField(subLeaderPage).press('Enter');
    const failed = chatMessage(subLeaderPage, messageText);
    await expect(text(failed, CHAT_TEXT.SEND_FAILED)).toBeVisible();
    await expect(chatButton(failed, CHAT_TEXT.RESEND)).toBeVisible();
    await expect(chatButton(failed, CHAT_TEXT.DISCARD)).toBeVisible();
    return failed;
  };

  await test.step('보내지 못한 메시지를 다시 보낸다', async () => {
    const messageText = '다시 보낼 메시지';
    const failed = await sendAndFail(messageText);
    await chatButton(failed, CHAT_TEXT.RESEND).click();
    await expect(chatMessage(page, messageText)).toHaveCount(1);
    await expect(failed).toHaveCount(1);
    await expect(text(failed, CHAT_TEXT.SEND_FAILED)).toHaveCount(0);
    const reqIdList = sentList.map(({ messageRegisterReqId }) => messageRegisterReqId);
    // 토큰이 만료되면 갱신한 뒤 같은 요청을 한 번 더 보낸다
    expect(reqIdList.length).toBeGreaterThanOrEqual(2);
    expect(new Set(reqIdList).size, '같은 요청 번호로 다시 보낸다').toBe(1);
  });

  await test.step('보내지 못한 메시지를 지운다', async () => {
    const messageText = '보내지 않고 지울 메시지';
    const failed = await sendAndFail(messageText);
    await chatButton(failed, CHAT_TEXT.DISCARD).click();
    await expect(chatMessage(subLeaderPage, '다시 보낼 메시지')).toBeVisible();
    await expect(failed).toHaveCount(0);

    await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
    await expect(chatMessage(subLeaderPage, '다시 보낼 메시지')).toHaveCount(1);
    await expect(subLeaderPage.getByText(messageText)).toHaveCount(0);
  });
});

test('끝난 모임은 읽기만 된다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, subLeader, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['끝나기 전의 메시지'], MANAGER_CHAT);
  const subLeaderPage = await openPageAs(openOtherPage, subLeader);
  await openWritableChat(subLeaderPage, clubId, MANAGER_CHAT);
  await expect(chatMessage(subLeaderPage, '끝나기 전의 메시지')).toBeVisible();
  const expectReadOnly = async (chatPage: Page) => {
    await expect(text(chatPage, CHAT_TEXT.CLUB_CLOSED)).toBeVisible();
    await expect(messageField(chatPage)).toHaveCount(0);
    await expect(sendButton(chatPage)).toHaveCount(0);
  };

  await closeClubByApi(apiPage, leader, clubId);
  await expectReadOnly(subLeaderPage);
  await expect(chatMessage(subLeaderPage, '끝나기 전의 메시지')).toBeVisible();
  await openChat(subLeaderPage, clubId, MANAGER_CHAT);
  await expectReadOnly(subLeaderPage);
  await expect(chatMessage(subLeaderPage, '끝나기 전의 메시지')).toBeVisible();

  for (const { members, memberCount } of [
    { members: {}, memberCount: 1 },
    { members: { subLeader }, memberCount: 2 },
  ]) {
    await test.step(`대화가 없는 끝난 모임. 함께 보는 사람 ${memberCount}명`, async () => {
      const emptyClubId = await registerManagerChatClubByApi(apiPage, leader, members);
      await closeClubByApi(apiPage, leader, emptyClubId);
      await openChat(page, emptyClubId, MANAGER_CHAT);
      await expect(heading(page, TEXT.MEMBER_COUNT(memberCount))).toBeVisible();
      await expect(text(main(page), TEXT.CLUB_CLOSED_EMPTY)).toBeVisible();
      await expectReadOnly(page);
      await expect(clubMembersLink(page)).toHaveCount(0);
      for (const emptyText of [TEXT.ALONE, TEXT.EMPTY]) await expect(text(main(page), emptyText)).toHaveCount(0);
    });
  }
});

test('만료 뒤 관리자 톡방을 새로고침해도 다시 열린다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, leader, subLeader, apiPage } = await prepareManagerChatClub(page, openOtherPage, testInfo);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['만료되기 전의 메시지'], MANAGER_CHAT);
  const subLeaderPage = await openOtherPage();
  const path = ROUTE.MANAGER_CHAT(clubId);
  const getRefreshCount = countRequests(subLeaderPage, 'POST', API_PATH.REFRESH);
  const expectManagerChat = async () => {
    await expect(subLeaderPage).toHaveURL((url) => url.pathname === path);
    await expect(chatMessage(subLeaderPage, '만료되기 전의 메시지')).toBeVisible();
    await expect(messageField(subLeaderPage)).toBeEditable();
    await expectLoggedIn(subLeaderPage, subLeader.account.nickname);
  };

  // 로그인 뒤 문서를 새로 열면 로그인 응답을 읽을 수 없어, 주소를 먼저 열고 그 자리에서 로그인한다
  await subLeaderPage.goto(path);
  await expect(subLeaderPage).toHaveURL(
    (url) => url.pathname === '/login' && url.searchParams.get('returnTo') === path
  );
  await waitForHydration(subLeaderPage);
  const login = await submitLogin(subLeaderPage, subLeader.account);
  expect(login.status(), '로그인 응답').toBe(200);
  await expectManagerChat();
  const expiryWaitMs = await readAccessExpiryWaitMs(testInfo, login);
  await subLeaderPage.waitForTimeout(expiryWaitMs);
  let refreshCount = getRefreshCount();
  await subLeaderPage.reload();
  await waitForHydration(subLeaderPage);
  await expectManagerChat();
  expect(getRefreshCount() - refreshCount, '새로고침의 리프레시 수').toBe(1);
  if (expiryWaitMs === 0) return;

  await test.step('연 채로 만료돼도 방이 닫히지 않는다', async () => {
    refreshCount = getRefreshCount();
    await expect
      .poll(getRefreshCount, {
        message: '다시 묻는 요청이 토큰을 갱신한다',
        timeout: expiryWaitMs + ACCESS_END_LIMIT_MS + RESPONSE_MARGIN_MS,
      })
      .toBeGreaterThan(refreshCount);
    await registerChatMessagesByApi(apiPage, leader, clubId, ['만료된 뒤의 메시지'], MANAGER_CHAT);
    await expect(chatMessage(subLeaderPage, '만료된 뒤의 메시지')).toBeVisible();
    await expectManagerChat();
  });
});
