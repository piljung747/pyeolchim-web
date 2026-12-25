import { expect, type Locator, type Page } from '@playwright/test';

import { expectLoggedIn, loginThroughScreen, readAccessExpiryWaitMs } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, replaceGetData } from './helpers/backend';
import {
  CHAT_API_PATH,
  CHAT_MEMBER_NICKNAME,
  CHAT_ROUTE,
  CHAT_TEXT,
  REPORT_REASON_TEXT_LIST,
  chatButton,
  chatMessageList,
  chatMessage,
  chatToast,
  clubMenuLink,
  clubTab,
  deleteChatMessageByApi,
  deleteChatMessageThroughScreen,
  fillMessage,
  gotoWithUnreadCount,
  isChatRequest,
  isChatResponse,
  leaveChatThroughScreen,
  memberCount,
  messageField,
  notificationSwitch,
  openChat,
  openLeaveAlert,
  openMessageMenu,
  openPageAs,
  openReportDialog,
  openWritableChat,
  prepareChatClub,
  readChatUnreadCountByApi,
  reenterChatThroughScreen,
  registerChatMessageReportByApi,
  registerChatMessagesByApi,
  reportDialog,
  scrollChatToTop,
  sendButton,
  registerChatMessageThroughScreen,
  setDocumentVisibility,
  updateChatNotificationEnabledByApi,
  waitForChatStream,
  type E2eChatMessage,
} from './helpers/chat';
import { registerClubsByApi, requestByApi } from './helpers/club';
import {
  joinClubByInviteLinkByApi,
  readMemberAccountIdByApi,
  removeClubMemberByApi,
  signupClubTestAccountsByApi,
} from './helpers/club-member';
import { closeClubByApi, updateChatEnabledByApi } from './helpers/club-setting';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { addMinutesToDtm, toDtText } from './helpers/meeting';

const API_PATH = {
  REFRESH: '/v1/auth/refresh',
  OPEN_CHAT_URI: (clubId: number) => `/v1/clubs/${clubId}/open-chat-uri`,
} as const;

const OPEN_CHAT_URI = 'https://open.kakao.com/o/sE2eChat';
const LEADER_NICKNAME = '이투이';
const OUTSIDER_NICKNAME = '바깥사람';
const MESSAGE_TEXT_MAX_LENGTH = 1000;
const REPORT_REASON_TEXT_MAX_LENGTH = 300;
const FIRST_MESSAGE_COUNT = 100;
const PREVIOUS_MESSAGE_COUNT = 50;
const MINUTES_PER_DAY = 24 * 60;
const MOBILE_VIEWPORT = { width: 375, height: 812 } as const;
// 서버는 신호를 놓쳐도 15초마다 확인해 보낸다. 바로 뜨는지 보려면 그보다 짧게 기다려야 한다
const REALTIME_TIMEOUT_MS = 5_000;
// 채팅 연결만 끊기면 3초 뒤에 띠가 보인다
const DISCONNECTED_TIMEOUT_MS = 15_000;
// 끊긴 뒤 다시 여는 간격은 30초까지 늘어난다
const RECONNECT_TIMEOUT_MS = 60_000;
// 읽음은 1초에 한 번으로 모아 보낸다. 보내지 않는지 보려면 그보다 오래 둔다
const READ_IDLE_MS = 2_500;
const UNREAD_COUNT_REFETCH_WAIT_MS = 70_000;
const LONG_TEST_TIMEOUT_MS = 300_000;

test.beforeEach(() => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(180_000);
});

const main = (page: Page): Locator => page.getByRole('main');

const text = (scope: Page | Locator, value: string): Locator => scope.getByText(value, { exact: true });

const buildMessageTextList = (count: number, label: string): string[] =>
  Array.from({ length: count }, (_, index) => `${label} ${String(index + 1).padStart(3, '0')}`);

const clubCard = (page: Page, clubId: number): Locator =>
  main(page).locator(`a[href="${CHAT_ROUTE.CLUB_HOME(clubId)}"]`);

async function openMyClubs(page: Page, clubId: number, unreadCount: number): Promise<void> {
  expect(await gotoWithUnreadCount(page, CHAT_ROUTE.MY_CLUBS, clubId), '화면이 받은 안 읽은 수').toBe(unreadCount);
  await expectUnreadCountOnMyClubs(page, clubId, unreadCount);
}

// 0 이면 헤더의 이름에 수가 붙지 않는다. 헤더와 카드는 같은 조회를 읽는다
async function expectUnreadCountOnMyClubs(page: Page, clubId: number, unreadCount: number, timeout?: number): Promise<void> {
  if (unreadCount === 0) {
    await expect(clubMenuLink(page)).toHaveAccessibleName(CHAT_TEXT.CLUB_MENU, { timeout });
    await expect(clubCard(page, clubId)).toBeVisible();
    await expect(clubCard(page, clubId)).not.toContainText('안 읽은 메시지');
    return;
  }
  await expect(clubMenuLink(page)).toHaveAccessibleName(
    `${CHAT_TEXT.CLUB_MENU}, ${CHAT_TEXT.UNREAD_COUNT(unreadCount)}`,
    { timeout }
  );
  await expect(clubMenuLink(page).locator('span[aria-hidden="true"]')).toBeVisible();
  await expect(text(clubCard(page, clubId), CHAT_TEXT.UNREAD_COUNT(unreadCount))).toBeAttached();
}

function countRequests(page: Page, method: string, path: string): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (isChatRequest(request, method, path)) count += 1;
  });
  return () => count;
}

// 새로고침이나 전체 이동이 있었으면 이 표시가 사라진다
async function markDocument(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.assign(window, { e2eSameDocument: true });
  });
}

async function expectSameDocument(page: Page): Promise<void> {
  expect(await page.evaluate(() => 'e2eSameDocument' in window), '처음 연 문서 그대로다').toBe(true);
}

// 말풍선은 어느 조상에 불투명도를 주든 흐려 보이므로 글에서 줄까지 곱한다
async function readMessageOpacity(message: Locator, messageText: string): Promise<number> {
  return message.getByText(messageText, { exact: true }).evaluate((element) => {
    let opacity = 1;
    for (let current: Element | null = element; current !== null; current = current.parentElement) {
      opacity *= Number(getComputedStyle(current).opacity);
      if (current.getAttribute('role') === 'listitem' || current.tagName === 'LI') break;
    }
    return opacity;
  });
}

// 연결을 먼저 끊고 막으면 이미 열린 스트림이 남지 않는다. 브라우저는 다시 온라인이라 채팅 연결만 끊긴 상태가 된다
async function blockChatStream(page: Page, clubId: number): Promise<() => Promise<void>> {
  const isStreamPath = (url: URL) => url.pathname === CHAT_API_PATH.STREAM(clubId);
  await page.context().setOffline(true);
  await expect(text(page, CHAT_TEXT.OFFLINE)).toBeVisible();
  await page.route(isStreamPath, (route) => route.abort('failed'));
  await page.context().setOffline(false);
  return () => page.unroute(isStreamPath);
}

async function goOffline(page: Page): Promise<void> {
  await page.context().setOffline(true);
  await expect(text(page, CHAT_TEXT.OFFLINE)).toBeVisible();
  await expect(messageField(page)).toBeDisabled();
}

async function goOnline(page: Page, clubId: number): Promise<void> {
  const reconnected = waitForChatStream(page, clubId, RECONNECT_TIMEOUT_MS);
  await page.context().setOffline(false);
  await reconnected;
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
    return JSON.stringify(storedList);
  });
}

test('채팅을 켠 모임에만 채팅 탭이 있다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const [disabledClubId] = await registerClubsByApi(apiPage, leader, 1);
  await joinClubByInviteLinkByApi(apiPage, leader, disabledClubId, [member]);
  await requestByApi(apiPage, leader, 'PUT', API_PATH.OPEN_CHAT_URI(disabledClubId), { openChatUri: OPEN_CHAT_URI });
  const memberPage = await openPageAs(openOtherPage, member);
  const openChatLink = (clubPage: Page) => main(clubPage).getByRole('link', { name: CHAT_TEXT.OPEN_CHAT, exact: true });

  for (const clubPage of [page, memberPage]) {
    await clubPage.goto(CHAT_ROUTE.CLUB_HOME(clubId));
    await waitForHydration(clubPage);
    await expect(clubTab(clubPage, CHAT_TEXT.CHAT_TAB)).toHaveAttribute('href', CHAT_ROUTE.CHAT(clubId));
    await expect(openChatLink(clubPage)).toHaveCount(0);

    await clubPage.goto(CHAT_ROUTE.CLUB_HOME(disabledClubId));
    await waitForHydration(clubPage);
    await expect(openChatLink(clubPage)).toHaveAttribute('href', OPEN_CHAT_URI);
    await expect(openChatLink(clubPage)).toHaveAttribute('target', '_blank');
    await expect(clubTab(clubPage, '모임원')).toBeVisible();
    await expect(clubTab(clubPage, CHAT_TEXT.CHAT_TAB)).toHaveCount(0);
  }
});

test('채팅을 볼 수 없는 사람은 다른 화면으로 간다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const messageText = '모임원만 볼 메시지';
  await registerChatMessagesByApi(apiPage, leader, clubId, [messageText]);
  const [outsider] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [OUTSIDER_NICKNAME]);
  const outsiderPage = await openPageAs(openOtherPage, outsider);

  await outsiderPage.goto(CHAT_ROUTE.CHAT(clubId));
  await expect(
    outsiderPage.getByRole('heading', { name: CHAT_TEXT.CLUB_MEMBER_REQUIRED, exact: true })
  ).toBeVisible();
  await expect(outsiderPage.getByText(messageText)).toHaveCount(0);

  await openChat(page, clubId);
  await expect(chatMessage(page, messageText)).toBeVisible();
  const [disabledClubId] = await registerClubsByApi(apiPage, leader, 1);
  await page.goto(CHAT_ROUTE.CHAT(disabledClubId));
  await expect(chatToast(page, CHAT_TEXT.CHAT_DISABLED)).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === CHAT_ROUTE.CLUB_HOME(disabledClubId));
});

test('보낸 메시지가 다른 모임원 화면에 바로 뜬다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, member } = await prepareChatClub(page, openOtherPage, testInfo);
  const memberPage = await openPageAs(openOtherPage, member);
  await openWritableChat(page, clubId);
  await openWritableChat(memberPage, clubId);
  await markDocument(memberPage);

  await registerChatMessageThroughScreen(page, clubId, '모임장이 보낸 메시지');
  await expect(chatMessage(page, '모임장이 보낸 메시지')).toHaveCount(1);
  const received = chatMessage(memberPage, '모임장이 보낸 메시지');
  await expect(received).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
  await expect(received).toContainText(LEADER_NICKNAME);

  await registerChatMessageThroughScreen(memberPage, clubId, '모임원이 답한 메시지');
  const answered = chatMessage(page, '모임원이 답한 메시지');
  await expect(answered).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
  await expect(answered).toContainText(CHAT_MEMBER_NICKNAME);
  for (const chatPage of [page, memberPage]) {
    await expect(chatMessage(chatPage, /보낸 메시지|답한 메시지/)).toHaveText([/모임장이 보낸 메시지/, /모임원이 답한 메시지/]);
  }
  await expectSameDocument(memberPage);
});

test('1000자를 넘으면 보낼 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareChatClub(page, openOtherPage, testInfo);
  await openWritableChat(page, clubId);
  const field = messageField(page);
  const exceededGuide = text(page, CHAT_TEXT.MAX_LENGTH_EXCEEDED);
  const maxLengthText = '가나다라마바사아자차'.repeat(MESSAGE_TEXT_MAX_LENGTH / 10);

  await field.fill(maxLengthText);
  await expect(field).toHaveValue(maxLengthText);
  await expect(text(page, CHAT_TEXT.KEY_GUIDE)).toBeVisible();
  await expect(exceededGuide).toHaveCount(0);

  await field.press('End');
  await field.pressSequentially('타');
  await expect(exceededGuide).toBeVisible();
  await expect(field).toHaveValue(maxLengthText);

  await field.press('Backspace');
  await expect(text(page, CHAT_TEXT.KEY_GUIDE)).toBeVisible();
  await expect(exceededGuide).toHaveCount(0);

  await field.fill(`${maxLengthText}넘친 글`);
  await expect(exceededGuide).toBeVisible();
  await expect(field).toHaveValue(maxLengthText);

  const sent = await registerChatMessageThroughScreen(page, clubId, maxLengthText);
  expect(sent.messageText).toBe(maxLengthText);
  await expect(chatMessage(page, maxLengthText)).toHaveCount(1);

  await registerChatMessageThroughScreen(page, clubId, '한');
  await expect(text(chatMessageList(page), '한')).toBeVisible();
});

test('Enter 로 보내고 Shift+Enter 로 줄을 바꾼다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareChatClub(page, openOtherPage, testInfo);
  await openWritableChat(page, clubId);
  const field = messageField(page);
  const sentTextList: string[] = [];
  page.on('request', (request) => {
    if (!isChatRequest(request, 'POST', CHAT_API_PATH.MESSAGES(clubId))) return;
    sentTextList.push((request.postDataJSON() as { messageText: string }).messageText);
  });

  await field.fill('첫째 줄');
  await field.press('Shift+Enter');
  await field.pressSequentially('둘째 줄');
  await expect(field).toHaveValue('첫째 줄\n둘째 줄');
  expect(sentTextList, 'Shift+Enter 는 보내지 않는다').toEqual([]);

  await field.press('Enter');
  await expect(chatMessage(page, '둘째 줄')).toContainText('첫째 줄');
  await expect(field).toHaveValue('');

  await fillMessage(page, '버튼으로 보낼 메시지');
  await field.fill('   ');
  await field.press('Enter');
  await fillMessage(page, '버튼으로 보낸 메시지');
  await sendButton(page).click();
  await expect(chatMessage(page, '버튼으로 보낸 메시지')).toBeVisible();
  await expect
    .poll(() => sentTextList, { message: '공백만 있으면 보내지 않는다' })
    .toEqual(['첫째 줄\n둘째 줄', '버튼으로 보낸 메시지']);
});

test('위로 올리면 이전 메시지를 불러온다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const messageTextList = buildMessageTextList(FIRST_MESSAGE_COUNT + PREVIOUS_MESSAGE_COUNT + 10, '쌓인 메시지');
  const messageList = await registerChatMessagesByApi(apiPage, member, clubId, messageTextList);

  // 실서버로는 보낸 날을 지난날로 만들 수 없어 응답의 일시만 하루 앞당긴다. 개수와 순서는 받은 그대로다
  const lastPastIndex = 89;
  const lastPastMessageId = messageList[lastPastIndex].messageId;
  await replaceGetData<{ messageList: E2eChatMessage[] }>(page, CHAT_API_PATH.MESSAGES(clubId), (data) => ({
    ...data,
    messageList: data.messageList.map((message) =>
      message.messageId <= lastPastMessageId
        ? { ...message, sendDtm: addMinutesToDtm(message.sendDtm, -MINUTES_PER_DAY) }
        : message
    ),
  }));

  const rows = chatMessage(page, /쌓인 메시지 \d{3}/);
  // 올해가 아니면 앞에 연도가 붙는다
  const pastDt = chatMessageList(page).getByText(
    new RegExp(`^(\\d{4}년 )?${toDtText(addMinutesToDtm(messageList[lastPastIndex].sendDtm, -MINUTES_PER_DAY))}$`)
  );
  const today = text(chatMessageList(page), CHAT_TEXT.TODAY);
  const readTop = async (locator: Locator) => (await locator.boundingBox())?.y ?? Number.NaN;
  const expectSeparators = async () => {
    await expect(pastDt).toHaveCount(1);
    await expect(today).toHaveCount(1);
    const [lastPastTop, todayTop, firstTodayTop] = await Promise.all([
      readTop(chatMessage(page, messageTextList[lastPastIndex])),
      readTop(today),
      readTop(chatMessage(page, messageTextList[lastPastIndex + 1])),
    ]);
    expect(lastPastTop, "지난날의 마지막 메시지는 '오늘' 위에 있다").toBeLessThan(todayTop);
    expect(todayTop, "오늘의 첫 메시지는 '오늘' 아래에 있다").toBeLessThan(firstTodayTop);
  };
  const waitForPreviousMessages = () =>
    page.waitForResponse(
      (response) =>
        isChatResponse(response, 'GET', CHAT_API_PATH.MESSAGES(clubId)) &&
        new URL(response.url()).searchParams.has('firstMessageId')
    );

  await openChat(page, clubId);
  await expect(rows).toHaveCount(FIRST_MESSAGE_COUNT);
  await expect(rows.first()).toContainText(messageTextList[60]);
  await expect(rows.last()).toContainText(messageTextList[159]);
  await expect(rows.last()).toBeInViewport();
  await expectSeparators();

  const firstPrevious = waitForPreviousMessages();
  await scrollChatToTop(page);
  expect(new URL((await firstPrevious).url()).searchParams.get('firstMessageId')).toBe(String(messageList[60].messageId));
  await expect(rows).toHaveCount(FIRST_MESSAGE_COUNT + PREVIOUS_MESSAGE_COUNT);
  await expect(rows.first()).toContainText(messageTextList[10]);
  await expect(chatMessage(page, messageTextList[60]), '보던 메시지의 자리를 지킨다').toBeInViewport();
  await expectSeparators();

  const lastPrevious = waitForPreviousMessages();
  await scrollChatToTop(page);
  await lastPrevious;
  await expect(rows).toHaveCount(messageTextList.length);
  await expect(rows).toContainText(messageTextList);

  const getMessagesRequestCount = countRequests(page, 'GET', CHAT_API_PATH.MESSAGES(clubId));
  await scrollChatToTop(page);
  await expect(rows.first()).toBeInViewport();
  await registerChatMessagesByApi(apiPage, member, clubId, ['끝까지 올린 뒤에 온 메시지']);
  await expect(chatMessage(page, '끝까지 올린 뒤에 온 메시지')).toHaveCount(1);
  expect(getMessagesRequestCount(), '더 없으면 부르지 않는다').toBe(0);
});

test('채팅방에서 나가도 모임은 그대로다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['나가기 전의 메시지']);
  const memberPage = await openPageAs(openOtherPage, member);
  await openChat(page, clubId);
  await openChat(memberPage, clubId);
  for (const chatPage of [page, memberPage]) {
    await expect(chatMessage(chatPage, '나가기 전의 메시지')).toBeVisible();
    await expect(memberCount(chatPage, 2)).toBeVisible();
  }

  const getLeaveRequestCount = countRequests(memberPage, 'DELETE', CHAT_API_PATH.MY_CHAT_MEMBER(clubId));
  const alert = await openLeaveAlert(memberPage);
  await chatButton(alert, CHAT_TEXT.LEAVE_ALERT_CANCEL).click();
  await expect(alert).toHaveCount(0);
  await expect(chatMessage(memberPage, '나가기 전의 메시지')).toBeVisible();

  await leaveChatThroughScreen(memberPage, clubId);
  expect(getLeaveRequestCount(), '[돌아가기] 는 요청을 보내지 않는다').toBe(1);
  await expect(text(main(memberPage), CHAT_TEXT.LEFT)).toBeVisible();
  await expect(memberCount(memberPage, 1)).toBeVisible();
  await expect(memberPage.getByText('나가기 전의 메시지')).toHaveCount(0);
  await expect(messageField(memberPage)).toHaveCount(0);
  await expect(memberCount(page, 1)).toBeVisible();

  await expect(clubTab(memberPage, CHAT_TEXT.CHAT_TAB)).toBeVisible();
  await readMemberAccountIdByApi(apiPage, leader, clubId, CHAT_MEMBER_NICKNAME);
  await clubTab(memberPage, '모임원').click();
  await expect(memberPage).toHaveURL((url) => url.pathname === `/clubs/${clubId}/members`);
  await expect(main(memberPage).getByText(LEADER_NICKNAME, { exact: true }).first()).toBeVisible();
});

test('다시 들어가면 나가 있던 동안의 대화도 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['나가기 전의 메시지']);
  const memberPage = await openPageAs(openOtherPage, member);
  await openChat(memberPage, clubId);
  await expect(chatMessage(memberPage, '나가기 전의 메시지')).toBeVisible();

  await leaveChatThroughScreen(memberPage, clubId);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['나가 있는 동안의 메시지']);
  await memberPage.reload();
  await waitForHydration(memberPage);
  await expect(text(main(memberPage), CHAT_TEXT.LEFT)).toBeVisible();
  await expect(memberPage.getByText('나가 있는 동안의 메시지')).toHaveCount(0);

  await reenterChatThroughScreen(memberPage, clubId);
  await expect(chatMessage(memberPage, /동안의 메시지|전의 메시지/)).toHaveText([/나가기 전의 메시지/, /나가 있는 동안의 메시지/]);
  await expect(memberCount(memberPage, 2)).toBeVisible();
  await registerChatMessageThroughScreen(memberPage, clubId, '다시 들어와 보낸 메시지');
  await expect(chatMessage(memberPage, '다시 들어와 보낸 메시지')).toHaveCount(1);
});

test('내 메시지를 지우면 삭제된 메시지로 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, member } = await prepareChatClub(page, openOtherPage, testInfo);
  const memberPage = await openPageAs(openOtherPage, member);
  await openWritableChat(page, clubId);
  await openWritableChat(memberPage, clubId);
  const messageText = '곧 지울 메시지';
  const { messageId } = await registerChatMessageThroughScreen(page, clubId, messageText);

  const received = chatMessage(memberPage, messageText);
  await expect(received).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
  await expect((await openMessageMenu(memberPage, received)).getByRole('menuitem')).toHaveText([CHAT_TEXT.REPORT]);
  await memberPage.keyboard.press('Escape');
  await expect(memberPage.getByRole('menu')).toHaveCount(0);

  await expect((await openMessageMenu(page, chatMessage(page, messageText))).getByRole('menuitem')).toHaveText([
    CHAT_TEXT.DELETE,
  ]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);

  await deleteChatMessageThroughScreen(page, clubId, chatMessage(page, messageText), messageId);
  for (const chatPage of [page, memberPage]) {
    const deleted = chatMessage(chatPage, CHAT_TEXT.DELETED_MESSAGE);
    await expect(deleted).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
    await expect(chatPage.getByText(messageText)).toHaveCount(0);
    await expect(chatButton(deleted, CHAT_TEXT.MENU)).toHaveCount(0);
  }
});

test('남의 메시지를 신고한다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const [{ messageId }] = await registerChatMessagesByApi(apiPage, member, clubId, ['신고할 메시지']);
  await openWritableChat(page, clubId);
  await registerChatMessageThroughScreen(page, clubId, '내가 보낸 메시지');
  const myMenu = await openMessageMenu(page, chatMessage(page, '내가 보낸 메시지'));
  await expect(myMenu.getByRole('menuitem')).toHaveText([CHAT_TEXT.DELETE]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);

  const dialog = await openReportDialog(page, chatMessage(page, '신고할 메시지'));
  const submitButton = chatButton(dialog, CHAT_TEXT.REPORT_SUBMIT);
  const radio = (name: string) => dialog.getByRole('radio', { name, exact: true });
  await expect(text(dialog, CHAT_TEXT.REPORT_GUIDE)).toBeVisible();
  await expect(dialog.getByRole('radio')).toHaveCount(REPORT_REASON_TEXT_LIST.length);
  for (const reasonText of REPORT_REASON_TEXT_LIST) await expect(radio(reasonText)).not.toBeChecked();
  await expect(submitButton).toBeDisabled();

  await radio('욕설·비방').click();
  await expect(submitButton).toBeEnabled();
  await radio('기타').click();
  const reasonField = dialog.getByPlaceholder(CHAT_TEXT.REPORT_REASON_PLACEHOLDER);
  await expect(reasonField).toBeVisible();
  await expect(submitButton).toBeDisabled();
  await reasonField.fill('   ');
  await expect(submitButton).toBeDisabled();
  await reasonField.fill('가');
  await expect(submitButton).toBeEnabled();
  const maxLengthReason = '나'.repeat(REPORT_REASON_TEXT_MAX_LENGTH);
  await reasonField.fill(`${maxLengthReason}다`);
  await expect(reasonField).toHaveValue(maxLengthReason);
  await expect(submitButton).toBeEnabled();

  const reported = page.waitForResponse((response) =>
    isChatResponse(response, 'POST', CHAT_API_PATH.MESSAGE_REPORTS(clubId, messageId))
  );
  await submitButton.click();
  const response = await reported;
  expect(response.status(), '메시지 신고 응답').toBe(200);
  expect(response.request().postDataJSON()).toEqual({ reportReason: 'ETC', reportReasonText: maxLengthReason });
  await expect(chatToast(page, CHAT_TEXT.REPORTED)).toBeVisible();
  await expect(reportDialog(page)).toHaveCount(0);
  await expect(chatMessage(page, '신고할 메시지')).toBeVisible();
});

test('같은 메시지는 한 번만 신고한다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const [{ messageId }] = await registerChatMessagesByApi(apiPage, member, clubId, ['한 번만 신고할 메시지']);
  await openWritableChat(page, clubId);
  const message = chatMessage(page, '한 번만 신고할 메시지');
  const expectAlreadyReported = async (dialog: Locator) => {
    await expect(text(dialog, CHAT_TEXT.REPORT_ALREADY_EXISTS)).toBeVisible();
    await expect(chatButton(dialog, CHAT_TEXT.REPORT_SUBMIT)).toHaveCount(0);
  };

  // 팝업을 연 뒤 같은 사람이 다른 곳에서 먼저 신고하면 화면은 거부를 받고서야 안다
  const dialog = await openReportDialog(page, message);
  await dialog.getByRole('radio', { name: '광고·도배', exact: true }).click();
  await registerChatMessageReportByApi(apiPage, leader, clubId, messageId);
  const rejected = page.waitForResponse((response) =>
    isChatResponse(response, 'POST', CHAT_API_PATH.MESSAGE_REPORTS(clubId, messageId))
  );
  await chatButton(dialog, CHAT_TEXT.REPORT_SUBMIT).click();
  const rejectedResponse = await rejected;
  expect(rejectedResponse.status(), '두 번째 신고 응답').toBe(409);
  expect(((await rejectedResponse.json()) as { code: string }).code).toBe('200067');
  await expectAlreadyReported(dialog);
  await chatButton(dialog, CHAT_TEXT.REPORT_CANCEL).click();
  await expect(reportDialog(page)).toHaveCount(0);

  await expectAlreadyReported(await openReportDialog(page, message));
  await openWritableChat(page, clubId);
  await expectAlreadyReported(await openReportDialog(page, message));
  await page.keyboard.press('Escape');
  await expect(reportDialog(page)).toHaveCount(0);

  await test.step('접수됐는데 응답이 끊기면 다시 확인해 접수로 끝낸다', async () => {
    const messageText = '응답이 끊긴 채 신고할 메시지';
    const [{ messageId: lostMessageId }] = await registerChatMessagesByApi(apiPage, member, clubId, [messageText]);
    const isReportPath = (url: URL) => url.pathname === CHAT_API_PATH.MESSAGE_REPORTS(clubId, lostMessageId);
    const lostMessage = chatMessage(page, messageText);
    await expect(lostMessage).toBeVisible({ timeout: REALTIME_TIMEOUT_MS });
    const bodyList: unknown[] = [];
    // 응답 끊김은 실서버로 만들 수 없다. 서버에 실제로 접수하고 첫 응답만 버린다
    await page.route(isReportPath, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      bodyList.push(route.request().postDataJSON());
      if (bodyList.length > 1) return route.continue();
      expect((await route.fetch()).status(), '서버에 접수된 신고의 응답').toBe(200);
      await route.abort('failed');
    });

    const lostDialog = await openReportDialog(page, lostMessage);
    const radio = lostDialog.getByRole('radio', { name: '욕설·비방', exact: true });
    await radio.click();
    await chatButton(lostDialog, CHAT_TEXT.REPORT_SUBMIT).click();
    await expect(chatToast(page, CHAT_TEXT.UNKNOWN_RESULT)).toBeVisible();
    await expect(lostDialog).toBeVisible();
    await expect(radio, '고른 사유를 지킨다').toBeChecked();

    const checked = page.waitForResponse((response) =>
      isChatResponse(response, 'POST', CHAT_API_PATH.MESSAGE_REPORTS(clubId, lostMessageId))
    );
    await chatButton(page, CHAT_TEXT.UNKNOWN_RESULT_RETRY).click();
    expect((await checked).status(), '다시 확인한 신고의 응답').toBe(409);
    await expect(chatToast(page, CHAT_TEXT.REPORTED)).toBeVisible();
    await expect(reportDialog(page)).toHaveCount(0);
    expect(bodyList[1], '같은 신고를 다시 낸다').toEqual(bodyList[0]);
    await page.unroute(isReportPath);
    await expectAlreadyReported(await openReportDialog(page, lostMessage));
  });
});

test('알림을 끄면 안 읽은 점이 보이지 않는다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const memberPage = await openPageAs(openOtherPage, member);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['안 읽은 메시지 하나', '안 읽은 메시지 둘']);

  await openMyClubs(memberPage, clubId, 2);
  await gotoWithUnreadCount(memberPage, CHAT_ROUTE.HOME, clubId);
  await expect(text(clubCard(memberPage, clubId), CHAT_TEXT.UNREAD_COUNT(2))).toBeAttached();
  await gotoWithUnreadCount(memberPage, CHAT_ROUTE.CLUB_HOME(clubId), clubId);
  await expect(clubTab(memberPage, `${CHAT_TEXT.CHAT_TAB} ${CHAT_TEXT.UNREAD_COUNT(2)}`)).toBeVisible();

  await openChat(memberPage, clubId);
  await expect
    .poll(() => readChatUnreadCountByApi(apiPage, member, clubId), { message: '채팅을 연 뒤 안 읽은 수' })
    .toBe(0);
  await expect(notificationSwitch(memberPage)).toBeChecked();
  const updated = memberPage.waitForResponse((response) =>
    isChatResponse(response, 'PUT', CHAT_API_PATH.NOTIFICATION_ENABLED(clubId))
  );
  await notificationSwitch(memberPage).click();
  expect((await updated).status(), '채팅 알림 변경 응답').toBe(200);
  await expect(notificationSwitch(memberPage)).not.toBeChecked();

  // 채팅을 띄워 두면 온 메시지를 읽은 것으로 보므로 다른 화면으로 옮긴 뒤에 보낸다
  await openMyClubs(memberPage, clubId, 0);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['알림을 끈 동안의 메시지']);
  await openMyClubs(memberPage, clubId, 0);
  expect(await gotoWithUnreadCount(memberPage, CHAT_ROUTE.CLUB_HOME(clubId), clubId)).toBe(0);
  await expect(clubTab(memberPage, CHAT_TEXT.CHAT_TAB)).toBeVisible();

  // 다시 켜면 보여야 위의 0 이 메시지가 없어서가 아니라 알림을 꺼서다
  await updateChatNotificationEnabledByApi(apiPage, member, clubId, true);
  await openMyClubs(memberPage, clubId, 1);
});

test('위를 보는 중에 새 메시지 띠가 뜬다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const messageTextList = buildMessageTextList(40, '쌓인 메시지');
  await registerChatMessagesByApi(apiPage, member, clubId, messageTextList);
  await openWritableChat(page, clubId);
  const unseenButton = (count: number) => chatButton(page, CHAT_TEXT.UNSEEN_MESSAGE_COUNT(count));
  const anyUnseenButton = page.getByRole('button', { name: /^새 메시지 \d+개$/ });

  await expect(chatMessage(page, messageTextList[39])).toBeInViewport();
  await registerChatMessagesByApi(apiPage, member, clubId, ['맨 아래에서 받은 메시지']);
  await expect(chatMessage(page, '맨 아래에서 받은 메시지')).toBeInViewport();
  await expect(anyUnseenButton).toHaveCount(0);

  await scrollChatToTop(page);
  await expect(chatMessage(page, messageTextList[0])).toBeInViewport();
  await registerChatMessagesByApi(apiPage, member, clubId, ['위를 볼 때 온 메시지 하나', '위를 볼 때 온 메시지 둘']);
  await expect(unseenButton(2)).toBeVisible();
  await expect(chatMessage(page, messageTextList[0]), '보던 자리를 지킨다').toBeInViewport();
  await expect(chatMessage(page, '위를 볼 때 온 메시지 둘')).not.toBeInViewport();

  await unseenButton(2).click();
  await expect(chatMessage(page, '위를 볼 때 온 메시지 둘')).toBeInViewport();
  await expect(anyUnseenButton).toHaveCount(0);
});

test('대화가 없으면 첫 인사 안내가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareChatClub(page, openOtherPage, testInfo);
  await openWritableChat(page, clubId);
  await expect(text(main(page), CHAT_TEXT.EMPTY)).toBeVisible();
  await expect(text(main(page), CHAT_TEXT.EMPTY_GUIDE)).toBeVisible();

  await registerChatMessageThroughScreen(page, clubId, '첫 인사예요');
  await expect(chatMessage(page, '첫 인사예요')).toBeVisible();
  await expect(text(main(page), CHAT_TEXT.EMPTY)).toHaveCount(0);
});

test('끊겼다 다시 연결되면 놓친 메시지를 불러온다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['끊기기 전의 메시지']);
  const memberPage = await openPageAs(openOtherPage, member);
  await openWritableChat(memberPage, clubId);
  await expect(chatMessage(memberPage, '끊기기 전의 메시지')).toBeVisible();
  const offlineBanner = text(memberPage, CHAT_TEXT.OFFLINE);
  const getMessagesRequestCount = countRequests(memberPage, 'GET', CHAT_API_PATH.MESSAGES(clubId));
  const expectDisconnected = async (timeout?: number) => {
    await expect(offlineBanner).toBeVisible({ timeout });
    await expect(offlineBanner, '띠는 하나다').toHaveCount(1);
    await expect(messageField(memberPage)).toBeDisabled();
    await expect(text(memberPage, CHAT_TEXT.DISCONNECTED)).toBeVisible();
  };
  const expectConnected = async () => {
    await expect(offlineBanner).toHaveCount(0, { timeout: RECONNECT_TIMEOUT_MS });
    await expect(messageField(memberPage)).toBeEditable();
  };

  await test.step('브라우저가 인터넷 끊김을 안다', async () => {
    await memberPage.context().setOffline(true);
    await expectDisconnected();
    await registerChatMessagesByApi(apiPage, leader, clubId, buildMessageTextList(3, '인터넷이 끊긴 동안의 메시지'));
    await goOnline(memberPage, clubId);
    await expectConnected();
    await expect(chatMessage(memberPage, /인터넷이 끊긴 동안의 메시지 \d{3}/)).toHaveCount(3);
  });

  await test.step('채팅 연결만 끊긴 동안 120개가 온다', async () => {
    const unblockChatStream = await blockChatStream(memberPage, clubId);
    await expectDisconnected(DISCONNECTED_TIMEOUT_MS);
    const missedTextList = buildMessageTextList(120, '연결이 끊긴 동안의 메시지');
    await registerChatMessagesByApi(apiPage, leader, clubId, missedTextList);
    await expectDisconnected();
    await expect(chatMessage(memberPage, '끊기기 전의 메시지')).toHaveCount(1);
    const missed = chatMessage(memberPage, /연결이 끊긴 동안의 메시지 \d{3}/);
    await expect(missed, '막힌 동안에는 오지 않는다').toHaveCount(0);

    const reconnected = waitForChatStream(memberPage, clubId, RECONNECT_TIMEOUT_MS);
    await unblockChatStream();
    expect((await reconnected).status(), '다시 연 연결의 응답').toBe(200);
    await expectConnected();
    await expect(missed).toHaveCount(missedTextList.length);
    await expect(missed).toContainText(missedTextList);
    await expect(chatMessage(memberPage, '끊기기 전의 메시지')).toHaveCount(1);
  });

  await test.step('서버가 다시 연결을 거부하면 창으로 돌아올 때마다 한 번씩 다시 연다', async () => {
    const isStreamPath = (url: URL) => url.pathname === CHAT_API_PATH.STREAM(clubId);
    const getStreamRequestCount = countRequests(memberPage, 'GET', CHAT_API_PATH.STREAM(clubId));
    await goOffline(memberPage);
    // 접근이 끝난 것이 아닌 4xx 는 실서버로 만들 수 없다
    await memberPage.route(isStreamPath, (route) =>
      route.fulfill({ status: 400, json: { code: '900004', message: 'bad request', data: null } })
    );
    await memberPage.context().setOffline(false);
    await expect.poll(getStreamRequestCount, { timeout: RECONNECT_TIMEOUT_MS }).toBeGreaterThan(0);
    await expectDisconnected(DISCONNECTED_TIMEOUT_MS);
    const rejectedCount = getStreamRequestCount();
    // 간격을 두고 되풀이했다면 그 사이에 다시 냈을 시간이다
    await memberPage.waitForTimeout(4_000);
    expect(getStreamRequestCount(), '간격을 두고 되풀이하지 않는다').toBe(rejectedCount);

    await setDocumentVisibility(memberPage, 'visible');
    await expect.poll(getStreamRequestCount).toBe(rejectedCount + 1);
    await expectDisconnected();
    await registerChatMessagesByApi(apiPage, leader, clubId, ['거부된 동안의 메시지']);
    await memberPage.unroute(isStreamPath);
    await setDocumentVisibility(memberPage, 'visible');
    await expectConnected();
    await expect(chatMessage(memberPage, '거부된 동안의 메시지')).toHaveCount(1);
  });
  expect(getMessagesRequestCount(), '처음부터 다시 받지 않고 이어 받는다').toBe(0);
});

test('보내지 못한 메시지를 다시 보낸다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, member } = await prepareChatClub(page, openOtherPage, testInfo);
  const memberPage = await openPageAs(openOtherPage, member);
  await openWritableChat(page, clubId);
  await openWritableChat(memberPage, clubId);

  // 5xx 와 응답 끊김은 실서버로 만들 수 없다. 저장된 경우만 서버에 실제로 보내고 응답을 버린다
  let failure: 'none' | 'serverError' | 'lostUnsaved' | 'lostSaved' = 'none';
  const sentList: { messageText: string; messageRegisterReqId: string }[] = [];
  const savedStatusList: number[] = [];
  await page.route(
    (url) => url.pathname === CHAT_API_PATH.MESSAGES(clubId),
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      sentList.push(route.request().postDataJSON() as (typeof sentList)[number]);
      const currentFailure = failure;
      failure = 'none';
      if (currentFailure === 'none') return route.continue();
      if (currentFailure === 'serverError') {
        return route.fulfill({ status: 500, json: { code: '900000', message: 'server error', data: null } });
      }
      if (currentFailure === 'lostSaved') savedStatusList.push((await route.fetch()).status());
      await route.abort('failed');
    }
  );
  const sendWith = async (nextFailure: typeof failure, messageText: string) => {
    await fillMessage(page, messageText);
    failure = nextFailure;
    await messageField(page).press('Enter');
  };
  const readReqIdList = (messageText: string) =>
    sentList.filter((sent) => sent.messageText === messageText).map((sent) => sent.messageRegisterReqId);
  const expectSentOnce = async (messageText: string) => {
    const sent = chatMessage(page, messageText);
    await expect(chatMessage(memberPage, messageText)).toHaveCount(1, { timeout: RECONNECT_TIMEOUT_MS });
    await expect(sent).toHaveCount(1);
    await expect
      .poll(() => readMessageOpacity(sent, messageText), { message: '보낸 말풍선은 진하다', timeout: RECONNECT_TIMEOUT_MS })
      .toBe(1);
    await expect(text(sent, CHAT_TEXT.SEND_FAILED)).toHaveCount(0);
  };

  await test.step('실패한 메시지를 다시 보낸다', async () => {
    const messageText = '다시 보낼 메시지';
    await sendWith('serverError', messageText);
    const failed = chatMessage(page, messageText);
    await expect(text(failed, CHAT_TEXT.SEND_FAILED)).toBeVisible();
    expect(await readMessageOpacity(failed, messageText), '보내지 못한 말풍선은 흐리다').toBeLessThan(1);
    await expect(chatButton(failed, CHAT_TEXT.DISCARD)).toBeVisible();
    await expect(chatButton(failed, CHAT_TEXT.MENU)).toHaveCount(0);
    await chatButton(failed, CHAT_TEXT.RESEND).click();
    await expectSentOnce(messageText);
    const reqIdList = readReqIdList(messageText);
    expect(reqIdList).toHaveLength(2);
    expect(new Set(reqIdList).size, '같은 요청 번호로 다시 보낸다').toBe(1);
  });

  await test.step('실패한 메시지를 지운다', async () => {
    const messageText = '보내지 않고 지울 메시지';
    await sendWith('serverError', messageText);
    const failed = chatMessage(page, messageText);
    await chatButton(failed, CHAT_TEXT.DISCARD).click();
    await expect(chatMessage(page, '다시 보낼 메시지')).toBeVisible();
    await expect(failed).toHaveCount(0);
    await expect(text(chatMessageList(page), CHAT_TEXT.DELETED_MESSAGE)).toHaveCount(0);
  });

  await test.step('저장됐는데 응답이 끊겼다', async () => {
    const messageText = '저장된 채 응답이 끊긴 메시지';
    await sendWith('lostSaved', messageText);
    await expectSentOnce(messageText);
    expect(savedStatusList, '서버에 저장된 보내기의 응답').toEqual([200]);
    expect(new Set(readReqIdList(messageText)).size, '다시 냈더라도 같은 요청 번호다').toBe(1);
  });

  await test.step('저장되지 않고 응답이 끊겼다', async () => {
    const messageText = '저장되지 않고 끊긴 메시지';
    await sendWith('lostUnsaved', messageText);
    await expectSentOnce(messageText);
    const reqIdList = readReqIdList(messageText);
    expect(reqIdList, '다시 연결된 뒤 한 번 더 낸다').toHaveLength(2);
    expect(new Set(reqIdList).size, '같은 요청 번호로 다시 보낸다').toBe(1);
  });

  // 새로 연 화면은 말풍선이 아니라 서버에 저장된 것만 보인다
  await openWritableChat(page, clubId);
  await expect(
    chatMessage(page, /다시 보낼 메시지|저장된 채 응답이 끊긴 메시지|저장되지 않고 끊긴 메시지/)
  ).toHaveCount(3);
  await expect(page.getByText('보내지 않고 지울 메시지')).toHaveCount(0);
});

test('끝난 모임은 읽기만 된다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['끝나기 전의 메시지']);
  const memberPage = await openPageAs(openOtherPage, member);
  await openWritableChat(memberPage, clubId);
  await expect(chatMessage(memberPage, '끝나기 전의 메시지')).toBeVisible();
  const expectReadOnly = async () => {
    await expect(text(memberPage, CHAT_TEXT.CLUB_CLOSED)).toBeVisible();
    await expect(chatMessage(memberPage, '끝나기 전의 메시지')).toBeVisible();
    await expect(messageField(memberPage)).toHaveCount(0);
    await expect(sendButton(memberPage)).toHaveCount(0);
  };

  await closeClubByApi(apiPage, leader, clubId);
  await expectReadOnly();
  await openChat(memberPage, clubId);
  await expectReadOnly();
});

test('끝난 모임에서도 지우고 신고할 수 있다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const [mine] = await registerChatMessagesByApi(apiPage, member, clubId, ['끝난 뒤 지울 메시지']);
  const [theirs] = await registerChatMessagesByApi(apiPage, leader, clubId, ['끝난 뒤 신고할 메시지']);
  await closeClubByApi(apiPage, leader, clubId);
  const memberPage = await openPageAs(openOtherPage, member);
  await openChat(memberPage, clubId);
  await expect(text(memberPage, CHAT_TEXT.CLUB_CLOSED)).toBeVisible();

  await deleteChatMessageThroughScreen(memberPage, clubId, chatMessage(memberPage, '끝난 뒤 지울 메시지'), mine.messageId);
  await expect(chatMessage(memberPage, CHAT_TEXT.DELETED_MESSAGE)).toBeVisible();

  const dialog = await openReportDialog(memberPage, chatMessage(memberPage, '끝난 뒤 신고할 메시지'));
  await dialog.getByRole('radio', { name: '개인정보 노출', exact: true }).click();
  const reported = memberPage.waitForResponse((response) =>
    isChatResponse(response, 'POST', CHAT_API_PATH.MESSAGE_REPORTS(clubId, theirs.messageId))
  );
  await chatButton(dialog, CHAT_TEXT.REPORT_SUBMIT).click();
  expect((await reported).status(), '메시지 신고 응답').toBe(200);
  await expect(chatToast(memberPage, CHAT_TEXT.REPORTED)).toBeVisible();

  for (const isEnabled of [false, true]) {
    const updated = memberPage.waitForResponse((response) =>
      isChatResponse(response, 'PUT', CHAT_API_PATH.NOTIFICATION_ENABLED(clubId))
    );
    await notificationSwitch(memberPage).click();
    expect((await updated).status(), '채팅 알림 변경 응답').toBe(200);
    await expect(notificationSwitch(memberPage)).toBeChecked({ checked: isEnabled });
  }

  await leaveChatThroughScreen(memberPage, clubId);
  await reenterChatThroughScreen(memberPage, clubId);
  await expect(chatMessage(memberPage, '끝난 뒤 신고할 메시지')).toBeVisible();
  await expect(text(memberPage, CHAT_TEXT.CLUB_CLOSED)).toBeVisible();
});

test('다시 연결되면 화면의 메시지를 서버에 맞춘다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const [deletedText, keptText, myText] = ['끊긴 동안 지워질 메시지', '그대로 남을 메시지', '모임원이 직접 보낸 메시지'];
  const [deletedMessage] = await registerChatMessagesByApi(apiPage, leader, clubId, [deletedText, keptText]);
  const memberPage = await openPageAs(openOtherPage, member);
  await openWritableChat(memberPage, clubId);
  await expect(chatMessage(memberPage, deletedText)).toBeVisible();
  await registerChatMessageThroughScreen(memberPage, clubId, myText);
  await expect(chatMessage(memberPage, myText)).toBeVisible();
  const expectNoStoredMessage = async () => {
    const storedText = await readStoredText(memberPage);
    for (const messageText of [deletedText, keptText, myText]) expect(storedText).not.toContain(messageText);
  };
  await expectNoStoredMessage();

  await goOffline(memberPage);
  await deleteChatMessageByApi(apiPage, leader, clubId, deletedMessage.messageId);
  await goOnline(memberPage, clubId);
  await expect(chatMessage(memberPage, CHAT_TEXT.DELETED_MESSAGE)).toHaveCount(1);
  await expect(memberPage.getByText(deletedText)).toHaveCount(0);
  await expect(chatMessage(memberPage, keptText)).toBeVisible();

  await goOffline(memberPage);
  await expectNoStoredMessage();
  await removeClubMemberByApi(apiPage, leader, clubId, CHAT_MEMBER_NICKNAME);
  await memberPage.context().setOffline(false);
  await expect(memberPage.getByRole('heading', { name: CHAT_TEXT.CLUB_MEMBER_REQUIRED, exact: true })).toBeVisible({
    timeout: RECONNECT_TIMEOUT_MS,
  });
  for (const messageText of [keptText, myText, CHAT_TEXT.DELETED_MESSAGE]) {
    await expect(memberPage.getByText(messageText)).toHaveCount(0);
  }
  await expectNoStoredMessage();
});

test('만료 뒤 채팅 화면을 새로고침해도 다시 열린다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['만료되기 전의 메시지']);
  const memberPage = await openOtherPage();
  const login = await loginThroughScreen(memberPage, member.account);
  expect(login.status()).toBe(200);
  await expectLoggedIn(memberPage);
  const expiryWaitMs = await readAccessExpiryWaitMs(testInfo, login);
  const getRefreshCount = countRequests(memberPage, 'POST', API_PATH.REFRESH);
  const expectChat = async () => {
    await expect(memberPage).toHaveURL((url) => url.pathname === CHAT_ROUTE.CHAT(clubId));
    await expect(chatMessage(memberPage, '만료되기 전의 메시지')).toBeVisible();
    await expect(messageField(memberPage)).toBeEditable();
    await expectLoggedIn(memberPage);
  };

  await openWritableChat(memberPage, clubId);
  await memberPage.waitForTimeout(expiryWaitMs);
  let refreshCount = getRefreshCount();
  await memberPage.reload();
  await waitForHydration(memberPage);
  await expectChat();
  expect(getRefreshCount() - refreshCount, '새로고침의 리프레시 수').toBe(1);

  // 연결을 연 채 토큰이 만료되면 서버는 닫지 않고, 다시 연결할 때 갱신한다
  await memberPage.waitForTimeout(expiryWaitMs);
  refreshCount = getRefreshCount();
  await goOffline(memberPage);
  await registerChatMessagesByApi(apiPage, leader, clubId, ['만료된 뒤 끊긴 동안의 메시지']);
  await goOnline(memberPage, clubId);
  await expect(chatMessage(memberPage, '만료된 뒤 끊긴 동안의 메시지')).toBeVisible();
  await expectChat();
  if (expiryWaitMs > 0) expect(getRefreshCount() - refreshCount, '다시 연결할 때의 리프레시 수').toBe(1);
});

test('채팅을 열면 모두 읽은 것이 된다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  await registerChatMessagesByApi(apiPage, leader, clubId, buildMessageTextList(3, '읽기 전의 메시지'));
  const memberPage = await openPageAs(openOtherPage, member);
  await openMyClubs(memberPage, clubId, 3);
  const readUnreadCount = () => readChatUnreadCountByApi(apiPage, member, clubId);

  await clubCard(memberPage, clubId).click();
  await clubTab(memberPage, `${CHAT_TEXT.CHAT_TAB} ${CHAT_TEXT.UNREAD_COUNT(3)}`).click();
  await expect(chatMessage(memberPage, '읽기 전의 메시지 003')).toBeVisible();
  await expect(clubMenuLink(memberPage)).toHaveAccessibleName(CHAT_TEXT.CLUB_MENU);
  await expect.poll(readUnreadCount, { message: '채팅을 연 뒤 안 읽은 수' }).toBe(0);

  await registerChatMessagesByApi(apiPage, leader, clubId, ['띄워 둔 동안의 메시지']);
  await expect(chatMessage(memberPage, '띄워 둔 동안의 메시지')).toBeVisible();
  await expect.poll(readUnreadCount, { message: '띄워 둔 동안 온 메시지의 안 읽은 수' }).toBe(0);
  await clubTab(memberPage, '모임원').click();
  await expect(memberPage).toHaveURL((url) => url.pathname === `/clubs/${clubId}/members`);
  await expect(clubTab(memberPage, CHAT_TEXT.CHAT_TAB)).toBeVisible();
  await expect(clubMenuLink(memberPage)).toHaveAccessibleName(CHAT_TEXT.CLUB_MENU);

  await clubTab(memberPage, CHAT_TEXT.CHAT_TAB).click();
  await expect(chatMessage(memberPage, '띄워 둔 동안의 메시지')).toBeVisible();
  await setDocumentVisibility(memberPage, 'hidden');
  await registerChatMessagesByApi(apiPage, leader, clubId, ['다른 탭을 보는 동안의 메시지']);
  await expect(chatMessage(memberPage, '다른 탭을 보는 동안의 메시지')).toHaveCount(1);
  await memberPage.waitForTimeout(READ_IDLE_MS);
  expect(await readUnreadCount(), '다른 탭을 보는 동안은 안 읽은 것으로 남는다').toBe(1);

  await setDocumentVisibility(memberPage, 'visible');
  await expect.poll(readUnreadCount, { message: '채팅으로 돌아온 뒤 안 읽은 수' }).toBe(0);
});

test('안 읽은 점은 알림 종과 같은 때에 바뀐다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(LONG_TEST_TIMEOUT_MS);
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const memberPage = await openPageAs(openOtherPage, member);
  await openMyClubs(memberPage, clubId, 0);
  await markDocument(memberPage);

  await test.step('화면을 옮긴다', async () => {
    await registerChatMessagesByApi(apiPage, leader, clubId, ['화면을 옮기기 전의 메시지']);
    await memberPage.getByRole('banner').getByRole('link', { name: '찾기', exact: true }).click();
    await expect(memberPage).toHaveURL((url) => url.pathname === '/search');
    await expect(clubMenuLink(memberPage)).toHaveAccessibleName(`${CHAT_TEXT.CLUB_MENU}, ${CHAT_TEXT.UNREAD_COUNT(1)}`);
    await clubMenuLink(memberPage).click();
    await expect(memberPage).toHaveURL((url) => url.pathname === CHAT_ROUTE.MY_CLUBS);
    await expectUnreadCountOnMyClubs(memberPage, clubId, 1);
  });

  await test.step('창으로 돌아온다', async () => {
    await setDocumentVisibility(memberPage, 'hidden');
    await registerChatMessagesByApi(apiPage, leader, clubId, ['창으로 돌아오기 전의 메시지']);
    await setDocumentVisibility(memberPage, 'visible');
    await expectUnreadCountOnMyClubs(memberPage, clubId, 2);
  });

  await test.step('60초가 지난다', async () => {
    await registerChatMessagesByApi(apiPage, leader, clubId, ['그대로 기다리는 동안의 메시지']);
    await expectUnreadCountOnMyClubs(memberPage, clubId, 3, UNREAD_COUNT_REFETCH_WAIT_MS);
  });
  await expectSameDocument(memberPage);
});

test('좁은 화면에서는 채팅이 화면 전체를 쓴다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, apiPage } = await prepareChatClub(page, openOtherPage, testInfo);
  const messageTextList = buildMessageTextList(30, '좁은 화면의 메시지');
  await registerChatMessagesByApi(apiPage, leader, clubId, messageTextList);
  const memberPage = await openPageAs(openOtherPage, member);
  const footer = memberPage.getByRole('contentinfo');
  const bell = memberPage.getByRole('link', { name: /^알림/ });
  const infoButton = chatButton(memberPage, CHAT_TEXT.INFO);

  await openWritableChat(memberPage, clubId);
  await expect(footer).toBeVisible();
  await expect(bell).toBeVisible();
  await expect(notificationSwitch(memberPage)).toBeVisible();
  await expect(infoButton).toHaveCount(0);

  await memberPage.setViewportSize(MOBILE_VIEWPORT);
  await expect(infoButton).toBeVisible();
  await expect(footer).toHaveCount(0);
  await expect(bell).toHaveCount(0);
  await expect(notificationSwitch(memberPage)).toHaveCount(0);
  await expect(chatButton(memberPage, CHAT_TEXT.LEAVE)).toHaveCount(0);

  const expectFixedMessageForm = async () => {
    await expect(messageField(memberPage)).toBeInViewport({ ratio: 1 });
    const { bottom, scrollableHeight } = await messageField(memberPage).evaluate((field) => ({
      bottom: window.innerHeight - field.getBoundingClientRect().bottom,
      scrollableHeight: document.documentElement.scrollHeight - window.innerHeight,
    }));
    expect(bottom, '입력칸 아래의 남는 높이').toBeLessThanOrEqual(24);
    expect(scrollableHeight, '화면 자체는 스크롤하지 않는다').toBeLessThanOrEqual(0);
  };
  await openWritableChat(memberPage, clubId);
  await expect(chatMessage(memberPage, messageTextList[29])).toBeInViewport();
  await expectFixedMessageForm();
  await scrollChatToTop(memberPage);
  await expect(chatMessage(memberPage, messageTextList[0])).toBeInViewport();
  await expectFixedMessageForm();

  await infoButton.click();
  const dialog = memberPage.getByRole('dialog');
  await expect(dialog.getByText(CHAT_TEXT.MEMBER_COUNT(2), { exact: true })).toBeVisible();
  await expect(dialog.getByText(LEADER_NICKNAME, { exact: true })).toBeVisible();
  await expect(dialog.getByRole('switch', { name: CHAT_TEXT.NOTIFICATION_ENABLED, exact: true })).toBeChecked();
  await chatButton(dialog, CHAT_TEXT.LEAVE).click();
  const alert = memberPage.getByRole('alertdialog');
  await expect(alert).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await chatButton(alert, CHAT_TEXT.LEAVE_ALERT_CANCEL).click();
  await expect(alert).toHaveCount(0);
  await expect(messageField(memberPage)).toBeVisible();
});
