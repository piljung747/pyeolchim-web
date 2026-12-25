import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page, type Request, type Response, type TestInfo } from '@playwright/test';

import { buildHeaders, type ApiResponse } from './backend';
import {
  loginAs,
  loginByApi,
  registerClubsByApi,
  requestByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './club';
import { joinClubByInviteLinkByApi, signupClubTestAccountsByApi } from './club-member';
import { updateChatEnabledByApi } from './club-setting';
import { waitForHydration } from './hydration';

// 모임 채팅과 관리자 톡방은 화면과 API 의 이 마디만 다르다. 신고는 두 방이 모두 모임 채팅의 경로를 쓴다
export type ChatRoomSegment = 'chat' | 'manager-chat';

export const CHAT_API_PATH = {
  CHAT: (clubId: number, segment: ChatRoomSegment = 'chat') => `/v1/clubs/${clubId}/${segment}`,
  MESSAGES: (clubId: number, segment: ChatRoomSegment = 'chat') => `/v1/clubs/${clubId}/${segment}/messages`,
  STREAM: (clubId: number, segment: ChatRoomSegment = 'chat') => `/v1/clubs/${clubId}/${segment}/stream`,
  MESSAGE: (clubId: number, messageId: number, segment: ChatRoomSegment = 'chat') =>
    `/v1/clubs/${clubId}/${segment}/messages/${messageId}`,
  MESSAGE_REPORTS: (clubId: number, messageId: number) => `/v1/clubs/${clubId}/chat/messages/${messageId}/reports`,
  READ: (clubId: number) => `/v1/clubs/${clubId}/chat/read`,
  NOTIFICATION_ENABLED: (clubId: number, segment: ChatRoomSegment = 'chat') =>
    `/v1/clubs/${clubId}/${segment}/notification-enabled`,
  MY_CHAT_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/chat/members/me`,
  UNREAD_COUNTS: '/v1/clubs/me/chat/unread-counts',
} as const;

export const CHAT_ROUTE = {
  CHAT: (clubId: number, segment: ChatRoomSegment = 'chat') => `/clubs/${clubId}/${segment}`,
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MY_CLUBS: '/clubs/me',
  HOME: '/',
} as const;

export const CHAT_TEXT = {
  MESSAGE_LIST: '대화',
  PLACEHOLDER: '메시지를 입력해 주세요',
  SEND: '보내기',
  KEY_GUIDE: 'Enter 보내기 · Shift+Enter 줄바꿈',
  MAX_LENGTH_EXCEEDED: '1000자까지 보낼 수 있어요',
  TODAY: '오늘',
  EMPTY: '첫 인사를 남겨 보세요',
  EMPTY_GUIDE: '이 모임 모임원만 볼 수 있어요',
  DELETED_MESSAGE: '삭제된 메시지예요',
  UNSEEN_MESSAGE_COUNT: (count: number) => `새 메시지 ${count}개`,

  SEND_FAILED: '보내지 못했어요',
  RESEND: '다시 보내기',
  DISCARD: '지우기',

  OFFLINE: '인터넷 연결이 끊겼어요. 연결되면 다시 불러올게요',
  DISCONNECTED: '연결되면 보낼 수 있어요',
  CLUB_CLOSED: '끝난 모임이라 읽기만 할 수 있어요',
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
  CHAT_DISABLED: '이 모임은 채팅을 쓰지 않아요',

  MENU: '메시지 메뉴',
  DELETE: '지우기',
  REPORT: '신고',
  REPORT_TITLE: '메시지 신고',
  REPORT_GUIDE: '신고한 사람은 상대에게 알려지지 않아요',
  REPORT_REASON_PLACEHOLDER: '사유를 적어 주세요',
  REPORT_SUBMIT: '신고하기',
  REPORT_CANCEL: '취소',
  REPORTED: '신고를 접수했어요',
  REPORT_ALREADY_EXISTS: '이미 신고했어요',
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
  UNKNOWN_RESULT_RETRY: '다시 확인',

  INFO: '채팅 정보',
  MEMBER_COUNT: (count: number) => `채팅 모임원 ${count}명`,
  NOTIFICATION_ENABLED: '이 모임 채팅 알림',
  LEAVE: '채팅방 나가기',
  LEAVE_ALERT_TEXT_LIST: ['채팅방에서 나갈까요?', '모임은 그대로예요.', '채팅 탭에서 언제든 다시 들어올 수 있어요.'],
  LEAVE_ALERT_CANCEL: '돌아가기',
  LEAVE_ALERT_CONFIRM: '나가기',
  LEFT: '채팅방에서 나갔어요',
  REENTER: '다시 들어가기',

  CHAT_TAB: '채팅',
  CLUB_TABS: '모임 탭',
  CLUB_MENU: '모임',
  UNREAD_COUNT: (count: number) => `안 읽은 메시지 ${count}개`,
  OPEN_CHAT: '오픈채팅',
} as const;

export const REPORT_REASON_TEXT_LIST = ['욕설·비방', '개인정보 노출', '광고·도배', '기타'] as const;

export const CHAT_MEMBER_NICKNAME = '채팅모임원';

// 액세스 토큰이 20초인 백엔드에서도 여러 개를 보내는 동안 만료되지 않게 이만큼마다 다시 로그인한다
const MESSAGE_COUNT_PER_LOGIN = 40;

export interface ChatClub {
  clubId: number;
  leader: ClubTestAccount;
  member: ClubTestAccount;
  apiPage: Page;
}

export interface E2eChatMessage {
  messageId: number;
  accountId: number;
  messageText: string | null;
  sendDtm: string;
  deleted: boolean;
}

// page 는 모임장으로 로그인된 채 남는다. 회차가 없는 모임이라 언제든 끝낼 수 있다
export async function prepareChatClub(
  page: Page,
  openOtherPage: () => Promise<Page>,
  testInfo: TestInfo
): Promise<ChatClub> {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [member] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [CHAT_MEMBER_NICKNAME]);
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [member]);
  await updateChatEnabledByApi(apiPage, leader, clubId, true);
  return { clubId, leader, member, apiPage };
}

// 사람마다 컨텍스트를 나눈다. 한 컨텍스트는 HTTP/1.1 에서 같은 주소의 연결이 여섯까지라 채팅을 여럿 열면 다른 요청이 기다린다
export async function openPageAs(openOtherPage: () => Promise<Page>, testAccount: ClubTestAccount): Promise<Page> {
  const otherPage = await openOtherPage();
  await loginAs(otherPage, testAccount);
  return otherPage;
}

export function isChatRequest(request: Request, method: string, path: string): boolean {
  return request.method() === method && new URL(request.url()).pathname === path;
}

// 문서를 새로 열면 첫 요청이 401 을 받고 갱신한 뒤 다시 나가므로 401 은 세지 않는다
export function isChatResponse(response: Response, method: string, path: string): boolean {
  return isChatRequest(response.request(), method, path) && response.status() !== 401;
}

export function waitForChatStream(
  page: Page,
  clubId: number,
  timeout?: number,
  segment?: ChatRoomSegment
): Promise<Response> {
  return page.waitForResponse((response) => isChatResponse(response, 'GET', CHAT_API_PATH.STREAM(clubId, segment)), {
    timeout,
  });
}

export const chatMessageList = (page: Page): Locator => page.getByLabel(CHAT_TEXT.MESSAGE_LIST, { exact: true });

export const chatMessage = (page: Page, text: string | RegExp): Locator =>
  chatMessageList(page).getByRole('listitem').filter({ hasText: text });

export const messageField = (page: Page): Locator => page.getByPlaceholder(CHAT_TEXT.PLACEHOLDER, { exact: true });

export const sendButton = (page: Page): Locator => page.getByRole('button', { name: CHAT_TEXT.SEND, exact: true });

export const chatButton = (scope: Page | Locator, name: string): Locator =>
  scope.getByRole('button', { name, exact: true });

// 화면의 제목과 토스트가 같은 글을 쓰는 자리가 있어 토스트 자리 안에서만 찾는다
export const chatToast = (page: Page, message: string): Locator =>
  page.locator('[data-toast-viewport]').getByText(message, { exact: true });

export const notificationSwitch = (page: Page): Locator =>
  page.getByRole('switch', { name: CHAT_TEXT.NOTIFICATION_ENABLED, exact: true });

export const memberCount = (page: Page, count: number): Locator =>
  page.getByText(CHAT_TEXT.MEMBER_COUNT(count), { exact: true });

export const reportDialog = (page: Page): Locator =>
  page.getByRole('dialog', { name: CHAT_TEXT.REPORT_TITLE, exact: true });

export const clubMenuLink = (page: Page): Locator => page.getByRole('banner').getByRole('link', { name: /^모임/ });

export const clubTab = (page: Page, name: string): Locator =>
  page.getByRole('navigation', { name: CHAT_TEXT.CLUB_TABS, exact: true }).getByRole('link', { name, exact: true });

export async function openChat(page: Page, clubId: number, segment?: ChatRoomSegment): Promise<void> {
  const streamOpened = waitForChatStream(page, clubId, undefined, segment);
  await page.goto(CHAT_ROUTE.CHAT(clubId, segment));
  await waitForHydration(page);
  expect((await streamOpened).status(), '채팅 연결 응답').toBe(200);
  await expect(chatMessageList(page)).toBeVisible();
}

export async function openWritableChat(page: Page, clubId: number, segment?: ChatRoomSegment): Promise<void> {
  await openChat(page, clubId, segment);
  await expect(messageField(page)).toBeEditable();
}

// 앞 메시지를 보내는 동안은 Enter 도 잠긴다. 빈 칸의 버튼도 aria-disabled 라 글을 채운 뒤에 풀렸는지 본다
export async function fillMessage(page: Page, messageText: string): Promise<void> {
  await messageField(page).fill(messageText);
  await expect(sendButton(page)).toBeEnabled();
}

export async function registerChatMessageThroughScreen(
  page: Page,
  clubId: number,
  messageText: string,
  segment?: ChatRoomSegment
): Promise<E2eChatMessage> {
  const sent = page.waitForResponse((response) =>
    isChatResponse(response, 'POST', CHAT_API_PATH.MESSAGES(clubId, segment))
  );
  await fillMessage(page, messageText);
  await messageField(page).press('Enter');
  const response = await sent;
  expect(response.status(), `메시지 보내기 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as ApiResponse<E2eChatMessage>).data;
}

export async function registerChatMessagesByApi(
  apiPage: Page,
  sender: ClubTestAccount,
  clubId: number,
  messageTextList: readonly string[],
  segment?: ChatRoomSegment
): Promise<E2eChatMessage[]> {
  const messageList: E2eChatMessage[] = [];
  let accessToken = '';
  for (const [index, messageText] of messageTextList.entries()) {
    if (index % MESSAGE_COUNT_PER_LOGIN === 0) accessToken = await loginByApi(apiPage, sender);
    const response = await apiPage.request.post(`${sender.apiOrigin}${CHAT_API_PATH.MESSAGES(clubId, segment)}`, {
      data: { messageText, messageRegisterReqId: randomUUID() },
      headers: buildHeaders(accessToken),
    });
    expect(response.status(), `메시지 보내기 응답 ${await response.text()}`).toBe(200);
    messageList.push(((await response.json()) as ApiResponse<E2eChatMessage>).data);
  }
  return messageList;
}

export async function deleteChatMessageByApi(
  apiPage: Page,
  sender: ClubTestAccount,
  clubId: number,
  messageId: number
): Promise<void> {
  await requestByApi(apiPage, sender, 'DELETE', CHAT_API_PATH.MESSAGE(clubId, messageId));
}

export async function registerChatMessageReportByApi(
  apiPage: Page,
  reporter: ClubTestAccount,
  clubId: number,
  messageId: number
): Promise<void> {
  await requestByApi(apiPage, reporter, 'POST', CHAT_API_PATH.MESSAGE_REPORTS(clubId, messageId), {
    reportReason: 'SPAM',
    reportReasonText: null,
  });
}

export async function updateChatNotificationEnabledByApi(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  notificationEnabled: boolean,
  segment?: ChatRoomSegment
): Promise<void> {
  await requestByApi(apiPage, testAccount, 'PUT', CHAT_API_PATH.NOTIFICATION_ENABLED(clubId, segment), {
    notificationEnabled,
  });
}

interface E2eChatUnreadCount {
  clubId: number;
  unreadCount: number;
  // 모임 관리자인 모임에만 있다
  managerChatUnreadCount?: number;
}

export interface ChatUnreadCounts {
  chat: number;
  managerChat: number;
}

const findUnreadCounts = (unreadCountList: readonly E2eChatUnreadCount[], clubId: number): ChatUnreadCounts => {
  const unreadCount = unreadCountList.find((item) => item.clubId === clubId);
  return { chat: unreadCount?.unreadCount ?? 0, managerChat: unreadCount?.managerChatUnreadCount ?? 0 };
};

export async function readChatUnreadCountsByApi(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number
): Promise<ChatUnreadCounts> {
  return findUnreadCounts(
    await requestByApi<E2eChatUnreadCount[]>(apiPage, testAccount, 'GET', CHAT_API_PATH.UNREAD_COUNTS),
    clubId
  );
}

export async function readChatUnreadCountByApi(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number
): Promise<number> {
  return (await readChatUnreadCountsByApi(apiPage, testAccount, clubId)).chat;
}

// 수가 없는 화면은 응답이 오기 전과 모양이 같아, 화면이 받은 응답의 값을 함께 돌려준다
export async function gotoWithUnreadCounts(page: Page, path: string, clubId: number): Promise<ChatUnreadCounts> {
  // 떠나는 화면이 막 보낸 조회를 잡으면 옛 수이거나 본문이 버려진 뒤다. 새 문서로 바뀐 뒤부터 기다린다
  await page.goto(path, { waitUntil: 'commit' });
  const counted = page.waitForResponse((response) => isChatResponse(response, 'GET', CHAT_API_PATH.UNREAD_COUNTS));
  await waitForHydration(page);
  const response = await counted;
  expect(response.status(), '안 읽은 메시지 수 응답').toBe(200);
  return findUnreadCounts(((await response.json()) as ApiResponse<E2eChatUnreadCount[]>).data, clubId);
}

export async function gotoWithUnreadCount(page: Page, path: string, clubId: number): Promise<number> {
  return (await gotoWithUnreadCounts(page, path, clubId)).chat;
}

// ··· 은 마우스를 올린 줄에서만 보인다
export async function openMessageMenu(page: Page, message: Locator): Promise<Locator> {
  await message.scrollIntoViewIfNeeded();
  await message.hover();
  await chatButton(message, CHAT_TEXT.MENU).click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  return menu;
}

export async function openReportDialog(page: Page, message: Locator): Promise<Locator> {
  const menu = await openMessageMenu(page, message);
  await menu.getByRole('menuitem', { name: CHAT_TEXT.REPORT, exact: true }).click();
  const dialog = reportDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function deleteChatMessageThroughScreen(
  page: Page,
  clubId: number,
  message: Locator,
  messageId: number,
  segment?: ChatRoomSegment
): Promise<void> {
  const deleted = page.waitForResponse((response) =>
    isChatResponse(response, 'DELETE', CHAT_API_PATH.MESSAGE(clubId, messageId, segment))
  );
  const menu = await openMessageMenu(page, message);
  await menu.getByRole('menuitem', { name: CHAT_TEXT.DELETE, exact: true }).click();
  expect((await deleted).status(), '메시지 지우기 응답').toBe(200);
}

export async function openLeaveAlert(page: Page): Promise<Locator> {
  await chatButton(page, CHAT_TEXT.LEAVE).click();
  const alert = page.getByRole('alertdialog');
  await expect(alert).toBeVisible();
  for (const text of CHAT_TEXT.LEAVE_ALERT_TEXT_LIST) await expect(alert).toContainText(text);
  return alert;
}

export async function leaveChatThroughScreen(page: Page, clubId: number): Promise<void> {
  const left = page.waitForResponse((response) =>
    isChatResponse(response, 'DELETE', CHAT_API_PATH.MY_CHAT_MEMBER(clubId))
  );
  await chatButton(await openLeaveAlert(page), CHAT_TEXT.LEAVE_ALERT_CONFIRM).click();
  expect((await left).status(), '채팅방 나가기 응답').toBe(200);
  await expect(chatToast(page, CHAT_TEXT.LEFT)).toBeVisible();
  await expect(chatButton(page, CHAT_TEXT.REENTER)).toBeVisible();
}

export async function reenterChatThroughScreen(page: Page, clubId: number): Promise<void> {
  const reentered = page.waitForResponse((response) =>
    isChatResponse(response, 'PUT', CHAT_API_PATH.MY_CHAT_MEMBER(clubId))
  );
  await chatButton(page, CHAT_TEXT.REENTER).click();
  expect((await reentered).status(), '다시 들어가기 응답').toBe(200);
  await expect(chatMessageList(page)).toBeVisible();
}

// 휠은 사람이 올리는 것과 같은 길로 스크롤 이벤트를 낸다
export async function scrollChatToTop(page: Page): Promise<void> {
  await chatMessageList(page).hover();
  await page.mouse.wheel(0, -1_000_000);
}

// 브라우저 탭을 옮겨도 헤드리스 크롬은 늘 visible 이라 값과 이벤트를 직접 준다
export async function setDocumentVisibility(page: Page, visibilityState: 'hidden' | 'visible'): Promise<void> {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value === 'hidden' });
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  }, visibilityState);
}
