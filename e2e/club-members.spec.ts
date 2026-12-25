import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { expectLoggedIn, submitLogin, submitLogout } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import { registerClubsByApi, signupClubTestAccountThroughScreen, type ClubTestAccount } from './helpers/club';
import {
  joinClubByInviteLinkByApi,
  readInviteLinkTokenByApi,
  releaseRemovedMemberByApi,
  removeClubMemberByApi,
  signupClubTestAccountsByApi,
  transferLeaderByApi,
  updateClubMemberRoleByApi,
} from './helpers/club-member';
import { expectSameDocument, markDocument } from './helpers/document';
import { waitForHydration } from './helpers/hydration';
import {
  closeInviteShareDialog,
  inviteShareDialog,
  openInvitePage,
  readInviteShare,
  signupOtherUserThroughScreen,
  test,
  waitForClubInviteSettled,
} from './helpers/invite';
import {
  buildSearchToken,
  joinClubByInviteCodeByApi,
  joinRequestBox,
  joinRequestDialog,
  openClubIntroduction,
  processOnlyJoinRequestByApi,
  readJoinRequestListByApi,
  readRegionPairByApi,
  registerJoinRequestByApi,
  registerPublicClubByApi,
  toClubTestAccount,
} from './helpers/join-request';
import { abortKakaoSdk } from './helpers/kakao-share';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { getKstNow } from './helpers/meeting';

const API_PATH = {
  LOGOUT: '/v1/auth/logout',
  CLUB_MEMBERS: (clubId: number) => `/v1/clubs/${clubId}/members`,
  REMOVED_MEMBERS: (clubId: number) => `/v1/clubs/${clubId}/removed-members`,
  JOIN_REQUESTS: (clubId: number) => `/v1/clubs/${clubId}/join-requests`,
  INTRODUCTION: (clubId: number) => `/v1/clubs/${clubId}/introduction`,
  PUBLIC_INTRODUCTION: (clubId: number) => `/v1/clubs/public/${clubId}/introduction`,
  SEARCH: '/v1/clubs/search',
  PUBLIC_SEARCH: '/v1/clubs/public/search',
  INVITE: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}`,
  PUBLIC_INVITE: (inviteLinkToken: string) => `/v1/clubs/public/invite-links/${inviteLinkToken}`,
  CLUB_MEMBER: /^\/v1\/clubs\/\d+\/members\/\d+$/,
  CLUB_MEMBER_ROLE: /^\/v1\/clubs\/\d+\/members\/\d+\/role$/,
  LEADER_TRANSFER: /^\/v1\/clubs\/\d+\/members\/\d+\/transfer-leader$/,
  REMOVED_MEMBER_RELEASE: /^\/v1\/clubs\/\d+\/removed-members\/\d+\/release$/,
  NOTIFICATION_READ: /^\/v1\/notifications\/\d+\/read$/,
  JOIN_REQUEST_APPROVE: /^\/v1\/clubs\/\d+\/join-requests\/\d+\/approve$/,
  JOIN_REQUEST_REJECT: /^\/v1\/clubs\/\d+\/join-requests\/\d+\/reject$/,
} as const;

const ERROR_CODE = {
  FORBIDDEN: '900005',
  CLUB_MEMBER_REQUIRED: '200014',
  CLUB_MEMBER_NOT_FOUND: '200034',
  REMOVED_MEMBER_ALREADY_RELEASED: '200036',
} as const;

const TEXT = {
  MEMBERS_TITLE: (memberCount: number, maxMemberCount: number) => `모임원 ${memberCount}/${maxMemberCount}`,
  ATTENDED_MEETING_COUNT: (count: number) => `${count}회`,
  JOINED_BY_INVITE_CODE: '코드로 들어옴',
  MYSELF: '(나)',
  LEADER: '모임장',
  SUB_LEADER: '부모임장',
  MEMBER: '모임원',
  INVITE: '초대하기',
  MEMBER_MENU: (nickname: string) => `${nickname} 관리 메뉴`,
  ASSIGN_SUB_LEADER: '부모임장으로 지정',
  UNASSIGN_SUB_LEADER: '부모임장 해제',
  TRANSFER_LEADER: '모임장 넘기기',
  REMOVE: '내보내기',
  MORE_MEMBERS: (count: number) => `모임원 ${count}명 더 보기`,
  BACK: '돌아가기',
  TRANSFER_ALERT_TITLE: (nickname: string) => `${nickname}님에게 모임장을 넘길까요?`,
  TRANSFER_ALERT_DESCRIPTION: '나는 부모임장이 돼요.',
  TRANSFER: '넘기기',
  REMOVE_ALERT_TITLE: (nickname: string) => `${nickname}님을 내보낼까요?`,
  REMOVE_ALERT_DESCRIPTION: /남긴 기록은 그대로 있어요\.\s*다시 받기 전까지 이 모임에 다시 신청할 수 없어요\./,
  SUB_LEADER_ASSIGNED: (nickname: string) => `${nickname}님을 부모임장으로 지정했어요`,
  SUB_LEADER_UNASSIGNED: (nickname: string) => `${nickname}님의 부모임장을 해제했어요`,
  LEADER_TRANSFERRED: (nickname: string) => `${nickname}님이 모임장이 됐어요`,
  REMOVED: (nickname: string) => `${nickname}님을 내보냈어요`,
  RELEASED: (nickname: string) => `${nickname}님이 다시 신청할 수 있어요`,
  CLUB_MEMBER_NOT_FOUND: '모임에 없는 모임원이에요',
  ALREADY_RELEASED: '이미 다시 받을 수 있게 했어요',
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',
  REMOVED_DT: (dtText: string) => `${dtText} 내보냄`,
  RELEASE: (nickname: string) => `${nickname} 다시 받을 수 있게`,
  RELEASE_GUIDE: '다시 받을 수 있게 하면 그 사람이 다시 신청할 수 있어요. 신청하면 늘 승인 대기예요',
  JOIN_BLOCKED: '이 모임에는 다시 신청할 수 없어요',
  JOIN_BLOCKED_CARD: '다시 신청할 수 없는 모임이에요',
  JOIN_REQUEST: '참여 신청',
  JOIN_REQUEST_SUBMIT: '신청하기',
  JOIN_REQUEST_PENDING: '승인을 기다리는 중',
  JOIN_BY_LINK: '참여하기',
  CLUB_TABS: '모임 탭',
  CLUB_HOME_TAB: '모임 홈',
  MEETINGS_TAB: '회차',
  VOTES_TAB: '투표',
  PHOTOS_TAB: '사진첩',
  BOOKSHELF_TAB: '책장',
  MANAGER_CHAT_TAB: '관리자 톡방',
  MEMBERS_TAB: '모임원',
  ANNOUNCEMENTS_TAB: '공지',
  SETTING_TAB: '설정',
  ALL_MEMBERS: '모두 보기',
  ALL_MEMBERS_LABEL: '모임원 모두 보기',
  SEARCH: '찾기',
  SEARCH_BOX: '모임 검색어',
  LOGIN: '로그인',
  APPROVE: '승인',
  REJECT: '거절',
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
  KAKAO_SHARE: '카카오톡으로 보내기',
  KAKAO_SHARE_DESCRIPTION: (leaderNickname: string) => `${leaderNickname}님이 초대했어요`,
  NOTIFICATIONS: '알림',
  SUB_LEADER_ASSIGNED_NOTIFICATION: (clubName: string) => `${clubName} 부모임장이 됐어요`,
  DANGER_SECTION: '위험 구역',
  CLUB_CLOSE: '모임 끝내기',
  LEADER_TRANSFERRED_NOTIFICATION: (clubName: string) => `${clubName} 모임장을 넘겨받았어요`,
} as const;

const COLUMN_NAME_LIST = ['이름', '역할', '가입일', '참석'] as const;
const JOIN_REQUEST_SECTION_NAME_PATTERN = /^참여 신청 \d+$/;
const REMOVED_MEMBER_TOGGLE_NAME_PATTERN = /내보낸 사람 \d+/;
const JOIN_DT_PATTERN = /\d{4}년 \d{1,2}월 \d{1,2}일/;

// signupClubTestAccountThroughScreen 이 모임장에게 주는 닉네임이다. 줄을 닉네임으로 고르므로 아래 이름은 서로를 품지 않는다
const LEADER_NICKNAME = '이투이';
const [HANEUL, BADA, GUREUM, NAMU, NOEUL, BYEOL] = ['김하늘', '박바다', '최구름', '정나무', '한노을', '오별빛'];
const LONGEST_NICKNAME = '가나다라마바사아자차카타';
// registerClubsByApi 가 짓는 첫 모임 이름과 그 모임의 정원이다
const API_CLUB_NAME = '이투이 모임 1';
const DEFAULT_MAX_MEMBER_COUNT = 20;
const VISIBLE_MEMBER_COUNT = 6;
// 토스트는 3초 뒤에 사라진다. 같은 문구의 다음 토스트를 가리려고 앞의 것이 없어지기를 기다린다
const TOAST_GONE_TIMEOUT_MS = 10_000;
const TEST_TIMEOUT_MS = 180_000;
// 화면 셋을 저마다 비로그인으로 열고 다시 로그인한다
const SESSION_CHANGE_TEST_TIMEOUT_MS = 300_000;
// 화면이 그려진 뒤 늦게 나가거나 되풀이하는 로그인 조회까지 잡으려고 지켜보는 시간이다
const MEMBER_FETCH_OBSERVE_MS = 2_000;
// 옛 초대 정보가 캐시에 남아 있으면 새 응답보다 먼저 공유되도록 버튼을 누르는 시간보다 길게 잡는다
const PUBLIC_INVITE_DELAY_MS = 1_000;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

interface ClubSetup {
  leader: ClubTestAccount;
  // API 로그인은 그 컨텍스트의 쿠키를 바꾸므로 화면을 열지 않는 컨텍스트에서만 부른다
  apiPage: Page;
  clubId: number;
}

// 가입 승인을 끈 비공개 모임이고, 모임원은 닉네임 목록의 순서로 들어온다
async function prepareClub(
  leaderPage: Page,
  openOtherPage: () => Promise<Page>,
  testInfo: TestInfo,
  nicknameList: readonly string[]
): Promise<ClubSetup> {
  const leader = await signupClubTestAccountThroughScreen(leaderPage, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const memberList = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, nicknameList);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, memberList);
  return { leader, apiPage, clubId };
}

// 참여 신청이 오는 공개 모임이다. 모임원은 모임장 API 의 승인으로 한 명씩 들어온다
async function preparePublicClub(
  leaderPage: Page,
  openOtherPage: () => Promise<Page>,
  testInfo: TestInfo,
  clubName: string
): Promise<ClubSetup> {
  const leader = await signupClubTestAccountThroughScreen(leaderPage, testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  return { leader, apiPage, clubId: await registerPublicClubByApi(apiPage, leader, { clubName, region }) };
}

async function joinPublicClubByApi(
  { leader, apiPage, clubId }: ClubSetup,
  memberList: readonly ClubTestAccount[]
): Promise<void> {
  for (const member of memberList) {
    await registerJoinRequestByApi(apiPage, member, clubId, null);
    await processOnlyJoinRequestByApi(apiPage, leader, clubId, 'approve');
  }
}

async function joinThroughScreenSession(
  memberPage: Page,
  testInfo: TestInfo,
  { leader, apiPage, clubId }: ClubSetup,
  nickname: string
): Promise<ClubTestAccount> {
  const member = toClubTestAccount(await signupOtherUserThroughScreen(memberPage, testInfo, nickname), leader.apiOrigin);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [member]);
  return member;
}

function waitForApiResponse(page: Page, method: string, path: string | RegExp): Promise<Response> {
  return page.waitForResponse((response) => {
    const { pathname } = new URL(response.url());
    return (
      response.request().method() === method &&
      (typeof path === 'string' ? pathname === path : path.test(pathname)) &&
      response.status() !== 401
    );
  });
}

function recordGetPaths(page: Page): string[] {
  const pathList: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'GET') pathList.push(new URL(request.url()).pathname);
  });
  return pathList;
}

async function readErrorCode(response: Response): Promise<string> {
  return ((await response.json()) as { code: string }).code;
}

function memberTable(page: Page): Locator {
  return page.getByRole('main').getByRole('table');
}

function memberRows(page: Page): Locator {
  return memberTable(page)
    .getByRole('row')
    .filter({ has: page.getByRole('cell') });
}

function memberRow(page: Page, nickname: string): Locator {
  return memberRows(page).filter({ hasText: nickname });
}

function roleBadge(page: Page, nickname: string): Locator {
  return memberRow(page, nickname).locator('[data-slot="badge"]').filter({ visible: true });
}

function memberMenuButton(page: Page, nickname: string): Locator {
  return memberTable(page).getByRole('button', { name: TEXT.MEMBER_MENU(nickname), exact: true });
}

function memberMenuButtons(page: Page): Locator {
  return memberTable(page).getByRole('button', { name: / 관리 메뉴$/ });
}

function membersHeading(page: Page, memberCount: number): Locator {
  return page
    .getByRole('main')
    .getByRole('heading', { name: TEXT.MEMBERS_TITLE(memberCount, DEFAULT_MAX_MEMBER_COUNT), level: 2, exact: true });
}

function removedMemberToggle(page: Page): Locator {
  return page.getByRole('main').getByRole('button', { name: REMOVED_MEMBER_TOGGLE_NAME_PATTERN });
}

function releaseButton(page: Page, nickname: string): Locator {
  return page.getByRole('main').getByRole('button', { name: TEXT.RELEASE(nickname), exact: true });
}

function joinRequestSection(page: Page): Locator {
  return page.getByRole('main').getByRole('region', { name: JOIN_REQUEST_SECTION_NAME_PATTERN });
}

function inviteButtons(page: Page): Locator {
  return page.getByRole('main').getByRole('button', { name: TEXT.INVITE, exact: true });
}

function searchCard(page: Page, clubName: string): Locator {
  return page.getByRole('main').getByRole('link', { name: new RegExp(clubName) });
}

function removeAlert(page: Page, nickname: string): Locator {
  return page.getByRole('alertdialog', { name: TEXT.REMOVE_ALERT_TITLE(nickname) });
}

function transferAlert(page: Page, nickname: string): Locator {
  return page.getByRole('alertdialog', { name: TEXT.TRANSFER_ALERT_TITLE(nickname) });
}

function toast(page: Page, message: string): Locator {
  return page.getByText(message, { exact: true });
}

// 관리자 화면에서 '내보낸 사람' 이 없다는 단언은 그 목록이 온 뒤라야 뜻이 있어 함께 기다린다
async function openClubMembers(page: Page, clubId: number, { isManager }: { isManager: boolean }): Promise<void> {
  const receivedList = [
    waitForApiResponse(page, 'GET', API_PATH.CLUB_MEMBERS(clubId)),
    ...(isManager ? [waitForApiResponse(page, 'GET', API_PATH.REMOVED_MEMBERS(clubId))] : []),
  ];
  await page.goto(`/clubs/${clubId}/members`);
  for (const response of await Promise.all(receivedList)) {
    expect(response.status(), `${new URL(response.url()).pathname} 응답`).toBe(200);
  }
  await waitForHydration(page);
  await expect(memberTable(page)).toBeVisible();
}

// 초대 페이지에는 헤더도 다른 화면으로 가는 링크도 없다. 문서를 새로 열지 않고 드나들려고 앱의 라우터를 직접 부른다
async function pushInApp(page: Page, path: string): Promise<void> {
  await page.evaluate(
    (target) =>
      (window as unknown as { next: { router: { push: (href: string) => void } } }).next.router.push(target),
    path
  );
  await expect(page).toHaveURL((url) => url.pathname === path);
}

async function openClubHome(page: Page, clubId: number, clubName: string): Promise<void> {
  await page.goto(`/clubs/${clubId}`);
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
}

async function chooseMemberMenuItem(page: Page, nickname: string, itemName: string): Promise<void> {
  await memberMenuButton(page, nickname).click();
  await page.getByRole('menuitem', { name: itemName, exact: true }).click();
}

// 항목의 배열을 통째로 비교하므로 없어야 할 항목이 하나라도 있으면 실패한다
async function expectMemberMenu(page: Page, nickname: string, itemNameList: readonly string[]): Promise<void> {
  const row = memberRow(page, nickname);
  await expect(row).toBeVisible();
  if (itemNameList.length === 0) {
    await expect(row.getByRole('button'), `${nickname} 줄에는 메뉴 버튼이 없다`).toHaveCount(0);
    return;
  }
  await memberMenuButton(page, nickname).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem'), `${nickname} 줄의 메뉴`).toHaveText([...itemNameList]);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
}

async function submitAndReadResponse(
  page: Page,
  method: string,
  path: RegExp,
  submit: () => Promise<void>
): Promise<Response> {
  const received = waitForApiResponse(page, method, path);
  await submit();
  return received;
}

async function updateMemberRoleThroughMenu(page: Page, nickname: string, itemName: string): Promise<Response> {
  return submitAndReadResponse(page, 'PUT', API_PATH.CLUB_MEMBER_ROLE, () =>
    chooseMemberMenuItem(page, nickname, itemName)
  );
}

async function transferLeaderThroughAlert(page: Page, nickname: string): Promise<Response> {
  await chooseMemberMenuItem(page, nickname, TEXT.TRANSFER_LEADER);
  const alert = transferAlert(page, nickname);
  await expect(alert).toBeVisible();
  return submitAndReadResponse(page, 'POST', API_PATH.LEADER_TRANSFER, () =>
    alert.getByRole('button', { name: TEXT.TRANSFER, exact: true }).click()
  );
}

async function removeMemberThroughAlert(page: Page, nickname: string): Promise<Response> {
  await chooseMemberMenuItem(page, nickname, TEXT.REMOVE);
  const alert = removeAlert(page, nickname);
  await expect(alert).toBeVisible();
  return submitAndReadResponse(page, 'DELETE', API_PATH.CLUB_MEMBER, () =>
    alert.getByRole('button', { name: TEXT.REMOVE, exact: true }).click()
  );
}

async function processJoinRequestThroughButton(page: Page, path: RegExp, buttonName: string): Promise<Response> {
  return submitAndReadResponse(page, 'POST', path, () =>
    joinRequestSection(page).getByRole('button', { name: buttonName, exact: true }).click()
  );
}

async function expandRemovedMembers(page: Page): Promise<void> {
  const toggle = removedMemberToggle(page);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

async function releaseThroughButton(page: Page, nickname: string): Promise<Response> {
  return submitAndReadResponse(page, 'POST', API_PATH.REMOVED_MEMBER_RELEASE, () =>
    releaseButton(page, nickname).click()
  );
}

test('모임원은 표만 보고 관리 메뉴가 없다', async ({ page, openOtherPage }, testInfo) => {
  const leaderPage = await openOtherPage();
  const setup = await prepareClub(leaderPage, openOtherPage, testInfo, [GUREUM]);
  const { leader, apiPage, clubId } = setup;
  await joinThroughScreenSession(page, testInfo, setup, HANEUL);
  const [codeMember] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [BADA]);
  await joinClubByInviteCodeByApi(apiPage, leader, codeMember, clubId);
  await removeClubMemberByApi(apiPage, leader, clubId, GUREUM);
  const [year, month, day] = getKstNow().slice(0, 10).split('-').map(Number);
  const joinDtText = `${year}년 ${month}월 ${day}일`;

  await openClubMembers(leaderPage, clubId, { isManager: true });
  await expect(removedMemberToggle(leaderPage)).toBeVisible();
  await expect(leaderPage.getByRole('main').getByRole('button', { name: TEXT.INVITE }).first()).toBeVisible();
  await expect(memberMenuButtons(leaderPage)).toHaveCount(2);

  const getPathList = recordGetPaths(page);
  await openClubMembers(page, clubId, { isManager: false });
  await expect(membersHeading(page, 3)).toBeVisible();
  for (const columnName of COLUMN_NAME_LIST) {
    await expect(memberTable(page).getByRole('columnheader', { name: columnName, exact: true })).toBeVisible();
  }
  await expect(memberRows(page)).toHaveCount(3);
  for (const [nickname, roleText] of [
    [LEADER_NICKNAME, TEXT.LEADER],
    [HANEUL, TEXT.MEMBER],
    [BADA, TEXT.MEMBER],
  ] as const) {
    const row = memberRow(page, nickname);
    await expect(roleBadge(page, nickname)).toHaveText(roleText);
    await expect(row, `${nickname} 가입일`).toContainText(joinDtText);
    await expect(row, `${nickname} 참석 횟수`).toContainText(TEXT.ATTENDED_MEETING_COUNT(0));
  }
  await expect(memberRow(page, HANEUL)).toContainText(`${HANEUL} ${TEXT.MYSELF}`);
  await expect(memberRow(page, BADA)).toContainText(TEXT.JOINED_BY_INVITE_CODE);
  await expect(memberRow(page, HANEUL)).not.toContainText(TEXT.JOINED_BY_INVITE_CODE);

  await expect(memberTable(page).getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('button', { name: TEXT.INVITE })).toHaveCount(0);
  await expect(removedMemberToggle(page)).toHaveCount(0);
  expect(getPathList, '요청 기록이 모임원 목록 조회를 잡았다').toContain(API_PATH.CLUB_MEMBERS(clubId));
  for (const path of [API_PATH.JOIN_REQUESTS(clubId), API_PATH.REMOVED_MEMBERS(clubId), API_PATH.INTRODUCTION(clubId)]) {
    expect(getPathList, '모임원에게는 모임 관리자용 조회를 부르지 않는다').not.toContain(path);
  }
});

test('역할마다 보이는 메뉴가 권한표와 같다', async ({ page, openOtherPage }, testInfo) => {
  const setup = await prepareClub(page, openOtherPage, testInfo, [BADA, GUREUM]);
  const { leader, apiPage, clubId } = setup;
  const subLeaderPage = await openOtherPage();
  await joinThroughScreenSession(subLeaderPage, testInfo, setup, HANEUL);
  for (const nickname of [HANEUL, BADA]) {
    await updateClubMemberRoleByApi(apiPage, leader, clubId, nickname, 'SUB_LEADER');
  }

  await openClubMembers(page, clubId, { isManager: true });
  await expect(memberRows(page)).toHaveCount(4);
  await expect(memberMenuButtons(page), '모임장은 내 줄 말고 모든 줄에 메뉴가 있다').toHaveCount(3);
  await expectMemberMenu(page, LEADER_NICKNAME, []);
  await expectMemberMenu(page, HANEUL, [TEXT.UNASSIGN_SUB_LEADER, TEXT.TRANSFER_LEADER]);
  await expectMemberMenu(page, BADA, [TEXT.UNASSIGN_SUB_LEADER, TEXT.TRANSFER_LEADER]);
  await expectMemberMenu(page, GUREUM, [TEXT.ASSIGN_SUB_LEADER, TEXT.TRANSFER_LEADER, TEXT.REMOVE]);

  await openClubMembers(subLeaderPage, clubId, { isManager: true });
  await expect(memberRows(subLeaderPage)).toHaveCount(4);
  await expect(memberMenuButtons(subLeaderPage), '부모임장은 모임원 줄에만 메뉴가 있다').toHaveCount(1);
  await expectMemberMenu(subLeaderPage, GUREUM, [TEXT.REMOVE]);
  for (const nickname of [LEADER_NICKNAME, HANEUL, BADA]) {
    await expectMemberMenu(subLeaderPage, nickname, []);
  }
});

test('부모임장을 지정하고 해제한다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo, [HANEUL]);
  const alert = page.getByRole('alertdialog');

  await openClubMembers(page, clubId, { isManager: true });
  await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.MEMBER);
  const assigned = await updateMemberRoleThroughMenu(page, HANEUL, TEXT.ASSIGN_SUB_LEADER);
  expect(assigned.status(), '지정 응답').toBe(200);
  await expect(toast(page, TEXT.SUB_LEADER_ASSIGNED(HANEUL))).toBeVisible();
  await expect(alert, '확인 알럿 없이 바로 처리한다').toHaveCount(0);
  await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.SUB_LEADER);

  const unassigned = await updateMemberRoleThroughMenu(page, HANEUL, TEXT.UNASSIGN_SUB_LEADER);
  expect(unassigned.status(), '해제 응답').toBe(200);
  await expect(toast(page, TEXT.SUB_LEADER_UNASSIGNED(HANEUL))).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.MEMBER);
});

test('모임장을 넘기면 나는 부모임장이 된다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo, [HANEUL, BADA]);

  await openClubMembers(page, clubId, { isManager: true });
  await expect(roleBadge(page, LEADER_NICKNAME)).toHaveText(TEXT.LEADER);
  await expect(memberMenuButtons(page)).toHaveCount(2);
  await chooseMemberMenuItem(page, HANEUL, TEXT.TRANSFER_LEADER);
  const alert = transferAlert(page, HANEUL);
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(TEXT.TRANSFER_ALERT_DESCRIPTION);
  await expect(alert.getByRole('button')).toHaveText([TEXT.BACK, TEXT.TRANSFER]);

  const transferred = await submitAndReadResponse(page, 'POST', API_PATH.LEADER_TRANSFER, () =>
    alert.getByRole('button', { name: TEXT.TRANSFER, exact: true }).click()
  );
  expect(transferred.status(), '넘기기 응답').toBe(200);
  await expect(toast(page, TEXT.LEADER_TRANSFERRED(HANEUL))).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/members`);
  await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.LEADER);
  await expect(roleBadge(page, LEADER_NICKNAME)).toHaveText(TEXT.SUB_LEADER);
  await expect(memberMenuButtons(page), '내 메뉴가 부모임장의 것으로 바뀐다').toHaveCount(1);
  await expectMemberMenu(page, BADA, [TEXT.REMOVE]);
});

test('모임원을 내보내면 내보낸 사람 묶음에 들어간다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo, [HANEUL, BADA]);

  await openClubMembers(page, clubId, { isManager: true });
  await expect(membersHeading(page, 3)).toBeVisible();
  await expect(removedMemberToggle(page)).toHaveCount(0);
  await chooseMemberMenuItem(page, HANEUL, TEXT.REMOVE);
  const alert = removeAlert(page, HANEUL);
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(TEXT.REMOVE_ALERT_DESCRIPTION);
  await expect(alert.getByRole('button')).toHaveText([TEXT.BACK, TEXT.REMOVE]);
  await alert.getByRole('button', { name: TEXT.BACK, exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(memberRow(page, HANEUL)).toBeVisible();

  expect((await removeMemberThroughAlert(page, HANEUL)).status(), '내보내기 응답').toBe(200);
  const removeDtText = getKstNow().slice(0, 10).replaceAll('-', '.');
  await expect(toast(page, TEXT.REMOVED(HANEUL))).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(memberRow(page, HANEUL)).toHaveCount(0);
  await expect(memberRow(page, BADA)).toBeVisible();
  await expect(membersHeading(page, 2)).toBeVisible();

  await expect(removedMemberToggle(page)).toHaveAccessibleName(/내보낸 사람 1(?!\d)/);
  await expect(releaseButton(page, HANEUL), '처음에는 접혀 있다').toHaveCount(0);
  await expandRemovedMembers(page);
  const main = page.getByRole('main');
  await expect(main.getByText(HANEUL, { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.REMOVED_DT(removeDtText), { exact: true })).toBeVisible();
  await expect(releaseButton(page, HANEUL)).toBeVisible();
  await expect(main.getByText(TEXT.RELEASE_GUIDE, { exact: true })).toBeVisible();
});

test('내보내진 사람은 신청과 초대 참여가 막힌다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const token = buildSearchToken();
  const blockedClubName = `${token} 막힌 모임`;
  const otherClubName = `${token} 다른 모임`;
  const blockedClubId = await registerPublicClubByApi(apiPage, leader, { clubName: blockedClubName, region });
  await registerPublicClubByApi(apiPage, leader, { clubName: otherClubName, region });
  const removedMember = toClubTestAccount(await signupOtherUserThroughScreen(page, testInfo, HANEUL), leader.apiOrigin);
  await joinClubByInviteCodeByApi(apiPage, leader, removedMember, blockedClubId);
  await removeClubMemberByApi(apiPage, leader, blockedClubId, HANEUL);
  const inviteLinkToken = await readInviteLinkTokenByApi(apiPage, leader, blockedClubId);

  await openClubIntroduction(page, blockedClubId, blockedClubName);
  const box = joinRequestBox(page);
  await expect(box.getByRole('button', { name: TEXT.JOIN_BLOCKED, exact: true })).toBeDisabled();
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true })).toHaveCount(0);

  const openSearch = async (searchPage: Page) => {
    await searchPage.goto(`/search?${new URLSearchParams({ query: token })}`);
    await waitForHydration(searchPage);
    await expect(searchPage.getByRole('heading', { name: TEXT.SEARCH, level: 1 })).toBeVisible();
    await expect(searchCard(searchPage, blockedClubName)).toBeVisible();
    await expect(searchCard(searchPage, otherClubName)).toBeVisible();
  };
  await openSearch(page);
  await expect(searchCard(page, blockedClubName).getByText(TEXT.JOIN_BLOCKED_CARD, { exact: true })).toBeVisible();
  await expect(searchCard(page, otherClubName).getByText(TEXT.JOIN_BLOCKED_CARD, { exact: true })).toHaveCount(0);
  await searchCard(page, blockedClubName).click();
  await expect(page).toHaveURL((url) => url.pathname === `/introduction/${blockedClubId}`);
  await expect(box.getByRole('button', { name: TEXT.JOIN_BLOCKED, exact: true })).toBeDisabled();

  const guestPage = await openOtherPage();
  await openSearch(guestPage);
  await expect(guestPage.getByText(TEXT.JOIN_BLOCKED_CARD, { exact: true }), '비로그인 찾기').toHaveCount(0);

  const settled = waitForClubInviteSettled(page, inviteLinkToken);
  await openInvitePage(page, `/invite/${inviteLinkToken}`, blockedClubName);
  await settled;
  const joinRequest = page.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true });
  await expect(joinRequest).toBeDisabled();
  await expect(joinRequest).toHaveAccessibleDescription(TEXT.JOIN_BLOCKED);
  await expect(page.getByText(TEXT.JOIN_BLOCKED, { exact: true })).toBeVisible();
});

test('내보낸 사람을 풀면 다시 신청할 수 있다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const clubName = '풀고 다시 신청할 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region });
  const memberPage = await openOtherPage();
  const member = toClubTestAccount(await signupOtherUserThroughScreen(memberPage, testInfo, HANEUL), leader.apiOrigin);
  await joinClubByInviteCodeByApi(apiPage, leader, member, clubId);
  await removeClubMemberByApi(apiPage, leader, clubId, HANEUL);

  await openClubMembers(page, clubId, { isManager: true });
  await expandRemovedMembers(page);
  expect((await releaseThroughButton(page, HANEUL)).status(), '풀기 응답').toBe(200);
  await expect(toast(page, TEXT.RELEASED(HANEUL))).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(releaseButton(page, HANEUL)).toHaveCount(0);
  await expect(removedMemberToggle(page), '마지막 사람을 풀면 묶음이 없어진다').toHaveCount(0);

  await openClubIntroduction(memberPage, clubId, clubName);
  const box = joinRequestBox(memberPage);
  await box.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true }).click();
  const dialog = joinRequestDialog(memberPage);
  await expect(dialog).toBeVisible();
  const registered = memberPage.waitForResponse((response) => isPost(response, API_PATH.JOIN_REQUESTS(clubId)));
  await dialog.getByRole('button', { name: TEXT.JOIN_REQUEST_SUBMIT, exact: true }).click();
  expect((await registered).status(), '참여 신청 응답').toBe(200);
  await expect(dialog).toBeHidden();
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST_PENDING, exact: true })).toBeDisabled();

  // 가입 승인을 끈 비공개 모임의 링크는 원래 [참여하기] 다. 풀린 사람에게만 신청으로 바뀐다
  const [privateClubId] = await registerClubsByApi(apiPage, leader, 1);
  await joinClubByInviteLinkByApi(apiPage, leader, privateClubId, [member]);
  await removeClubMemberByApi(apiPage, leader, privateClubId, HANEUL);
  await releaseRemovedMemberByApi(apiPage, leader, privateClubId, HANEUL);
  const inviteLinkToken = await readInviteLinkTokenByApi(apiPage, leader, privateClubId);
  await openInvitePage(memberPage, `/invite/${inviteLinkToken}`, API_CLUB_NAME);
  await expect(memberPage.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true })).toBeEnabled();
  await expect(memberPage.getByRole('button', { name: TEXT.JOIN_BY_LINK, exact: true })).toHaveCount(0);
});

test('먼저 풀린 사람은 안내만 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo, [HANEUL]);
  const [subLeader] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [BADA]);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [subLeader]);
  await updateClubMemberRoleByApi(apiPage, leader, clubId, BADA, 'SUB_LEADER');
  await removeClubMemberByApi(apiPage, leader, clubId, HANEUL);

  await openClubMembers(page, clubId, { isManager: true });
  await expandRemovedMembers(page);
  await expect(releaseButton(page, HANEUL)).toBeVisible();

  await releaseRemovedMemberByApi(apiPage, subLeader, clubId, HANEUL);
  const response = await releaseThroughButton(page, HANEUL);
  expect(response.status(), '이미 풀린 사람의 풀기 응답').toBe(409);
  expect(await readErrorCode(response)).toBe(ERROR_CODE.REMOVED_MEMBER_ALREADY_RELEASED);
  await expect(toast(page, TEXT.ALREADY_RELEASED)).toBeVisible();
  await expect(releaseButton(page, HANEUL)).toHaveCount(0);
  await expect(removedMemberToggle(page)).toHaveCount(0);
});

test('초대하기로 공유 팝업을 연다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo, []);

  await openClubMembers(page, clubId, { isManager: true });
  // 모임 머리에도 [초대하기] 가 있어 모임원 수 옆의 것을 고른다
  const membersRegion = page
    .getByRole('main')
    .getByRole('region', { name: TEXT.MEMBERS_TITLE(1, DEFAULT_MAX_MEMBER_COUNT), exact: true });
  await membersRegion.getByRole('button', { name: TEXT.INVITE, exact: true }).click();
  await readInviteShare(page);
});

test('처리 뒤 목록이 바로 바뀐다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo, [BADA, GUREUM, HANEUL]);
  const expectRowOrder = (nicknameList: readonly string[]) =>
    expect(memberRows(page)).toHaveText(nicknameList.map((nickname) => new RegExp(nickname)));

  await openClubMembers(page, clubId, { isManager: true });
  await markDocument(page);
  await expectRowOrder([LEADER_NICKNAME, BADA, GUREUM, HANEUL]);
  await expect(removedMemberToggle(page)).toHaveCount(0);

  expect((await updateMemberRoleThroughMenu(page, HANEUL, TEXT.ASSIGN_SUB_LEADER)).status(), '지정 응답').toBe(200);
  await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.SUB_LEADER);
  await expectRowOrder([LEADER_NICKNAME, HANEUL, BADA, GUREUM]);

  expect((await updateMemberRoleThroughMenu(page, HANEUL, TEXT.UNASSIGN_SUB_LEADER)).status(), '해제 응답').toBe(200);
  await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.MEMBER);
  await expectRowOrder([LEADER_NICKNAME, BADA, GUREUM, HANEUL]);

  expect((await removeMemberThroughAlert(page, BADA)).status(), '내보내기 응답').toBe(200);
  await expectRowOrder([LEADER_NICKNAME, GUREUM, HANEUL]);
  await expect(membersHeading(page, 3)).toBeVisible();
  await expect(removedMemberToggle(page)).toHaveAccessibleName(/내보낸 사람 1(?!\d)/);

  await expandRemovedMembers(page);
  expect((await releaseThroughButton(page, BADA)).status(), '풀기 응답').toBe(200);
  await expect(releaseButton(page, BADA)).toHaveCount(0);
  await expect(removedMemberToggle(page)).toHaveCount(0);

  expect((await transferLeaderThroughAlert(page, GUREUM)).status(), '넘기기 응답').toBe(200);
  await expectRowOrder([GUREUM, LEADER_NICKNAME, HANEUL]);
  await expect(roleBadge(page, GUREUM)).toHaveText(TEXT.LEADER);
  await expect(roleBadge(page, LEADER_NICKNAME)).toHaveText(TEXT.SUB_LEADER);
  await expect(memberMenuButtons(page)).toHaveCount(1);
  await expectSameDocument(page);
});

test('모임원이 많으면 더 보기로 편다', async ({ page, openOtherPage }, testInfo) => {
  const setup = await prepareClub(page, openOtherPage, testInfo, [HANEUL, BADA, GUREUM, NAMU, NOEUL]);
  const { leader, apiPage, clubId } = setup;
  const moreMembers = page.getByRole('main').getByRole('button', { name: /더 보기$/ });

  await openClubMembers(page, clubId, { isManager: true });
  await expect(membersHeading(page, VISIBLE_MEMBER_COUNT)).toBeVisible();
  await expect(memberRows(page)).toHaveCount(VISIBLE_MEMBER_COUNT);
  await expect(moreMembers).toHaveCount(0);

  const [seventhMember] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [BYEOL]);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [seventhMember]);
  await openClubMembers(page, clubId, { isManager: true });
  await expect(membersHeading(page, VISIBLE_MEMBER_COUNT + 1)).toBeVisible();
  await expect(memberRows(page)).toHaveCount(VISIBLE_MEMBER_COUNT);
  await expect(memberRow(page, BYEOL)).toHaveCount(0);
  await expect(moreMembers).toHaveAccessibleName(TEXT.MORE_MEMBERS(1));

  await moreMembers.click();
  await expect(memberRows(page)).toHaveCount(VISIBLE_MEMBER_COUNT + 1);
  await expect(memberRow(page, BYEOL)).toBeVisible();
  await expect(moreMembers).toHaveCount(0);
});

test('모임원 탭은 모든 모임원에게 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leaderPage = await openOtherPage();
  const leader = await signupClubTestAccountThroughScreen(leaderPage, testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const clubName = '모두에게 보이는 탭 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region });
  const member = toClubTestAccount(await signupOtherUserThroughScreen(page, testInfo, HANEUL), leader.apiOrigin);
  await joinClubByInviteCodeByApi(apiPage, leader, member, clubId);
  const [applicant] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [BADA]);
  await registerJoinRequestByApi(apiPage, applicant, clubId, null);
  const managerPathList = [
    API_PATH.JOIN_REQUESTS(clubId),
    API_PATH.REMOVED_MEMBERS(clubId),
    API_PATH.INTRODUCTION(clubId),
  ];

  const leaderPathList = recordGetPaths(leaderPage);
  await openClubMembers(leaderPage, clubId, { isManager: true });
  await expect(joinRequestSection(leaderPage)).toBeVisible();
  await expect
    .poll(() => managerPathList.filter((path) => !leaderPathList.includes(path)), {
      message: '모임 관리자에게는 부르는 조회다',
    })
    .toEqual([]);

  const memberPathList = recordGetPaths(page);
  await openClubHome(page, clubId, clubName);
  const tabs = page.getByRole('navigation', { name: TEXT.CLUB_TABS });
  await expect(tabs.getByRole('link')).toHaveText([
    TEXT.CLUB_HOME_TAB,
    TEXT.MEETINGS_TAB,
    TEXT.VOTES_TAB,
    TEXT.PHOTOS_TAB,
    TEXT.BOOKSHELF_TAB,
    TEXT.MEMBERS_TAB,
    TEXT.ANNOUNCEMENTS_TAB,
  ]);
  const membersTab = tabs.getByRole('link', { name: TEXT.MEMBERS_TAB, exact: true });
  await membersTab.click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/members`);
  await expect(membersTab).toHaveAttribute('aria-current', 'page');
  await expect(memberRows(page)).toHaveCount(2);
  await expect(joinRequestSection(page)).toHaveCount(0);
  expect(memberPathList, '요청 기록이 모임원 목록 조회를 잡았다').toContain(API_PATH.CLUB_MEMBERS(clubId));
  for (const path of managerPathList) {
    expect(memberPathList, '모임원에게는 모임 관리자용 조회를 부르지 않는다').not.toContain(path);
  }
});

test('저장이 실패하면 그대로 두고 알린다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo, [HANEUL, BADA]);
  await removeClubMemberByApi(apiPage, leader, clubId, BADA);
  const failedToast = toast(page, TEXT.REQ_FAILED);

  // 실서버로는 만들 수 없는 실패라 내보내기와 풀기 요청에만 주입한다. 저마다 첫 요청은 통신을 끊고 다음 요청부터 500 봉투로 바꾼다
  for (const [method, path] of [
    ['DELETE', API_PATH.CLUB_MEMBER],
    ['POST', API_PATH.REMOVED_MEMBER_RELEASE],
  ] as const) {
    let isDisconnected = false;
    await page.route(
      (url) => path.test(url.pathname),
      (route) => {
        if (route.request().method() !== method) return route.fallback();
        if (isDisconnected) {
          return route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } });
        }
        isDisconnected = true;
        return route.abort('failed');
      }
    );
  }
  const waitForDisconnected = (method: string, path: RegExp) =>
    page.waitForEvent(
      'requestfailed',
      (request) => request.method() === method && path.test(new URL(request.url()).pathname)
    );

  await openClubMembers(page, clubId, { isManager: true });
  const alert = removeAlert(page, HANEUL);
  const confirmRemove = alert.getByRole('button', { name: TEXT.REMOVE, exact: true });
  await chooseMemberMenuItem(page, HANEUL, TEXT.REMOVE);
  const removeDisconnected = waitForDisconnected('DELETE', API_PATH.CLUB_MEMBER);
  await confirmRemove.click();
  await removeDisconnected;
  await expect(failedToast).toBeVisible();
  await expect(alert, '통신이 실패하면 알럿이 남는다').toBeVisible();
  await expect(confirmRemove, '다시 누를 수 있다').toBeEnabled();
  await expect(failedToast).toHaveCount(0, { timeout: TOAST_GONE_TIMEOUT_MS });

  const removeFailed = await submitAndReadResponse(page, 'DELETE', API_PATH.CLUB_MEMBER, () => confirmRemove.click());
  expect(removeFailed.status(), '내보내기 응답').toBe(500);
  await expect(failedToast).toBeVisible();
  await expect(alert, '서버가 실패해도 알럿이 남는다').toBeVisible();
  await expect(confirmRemove).toBeEnabled();
  await alert.getByRole('button', { name: TEXT.BACK, exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(memberRow(page, HANEUL)).toBeVisible();
  await expect(failedToast).toHaveCount(0, { timeout: TOAST_GONE_TIMEOUT_MS });

  await expandRemovedMembers(page);
  const releaseDisconnected = waitForDisconnected('POST', API_PATH.REMOVED_MEMBER_RELEASE);
  await releaseButton(page, BADA).click();
  await releaseDisconnected;
  await expect(failedToast).toBeVisible();
  await expect(releaseButton(page, BADA), '줄이 남아 다시 누를 수 있다').toBeEnabled();
  await expect(failedToast).toHaveCount(0, { timeout: TOAST_GONE_TIMEOUT_MS });

  expect((await releaseThroughButton(page, BADA)).status(), '풀기 응답').toBe(500);
  await expect(failedToast).toBeVisible();
  await expect(releaseButton(page, BADA), '줄이 남아 다시 누를 수 있다').toBeEnabled();
  await expect(removedMemberToggle(page)).toHaveAccessibleName(/내보낸 사람 1(?!\d)/);
});

// 화면을 연 뒤 API 로 내보낸다. 실패할 때마다 화면이 목록을 다시 받으므로 다음 대상은 그 목록이 온 뒤에 내보낸다
test('그새 나간 모임원은 바꿀 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo, [HANEUL, BADA, GUREUM]);
  await updateClubMemberRoleByApi(apiPage, leader, clubId, BADA, 'SUB_LEADER');
  const notFoundToast = toast(page, TEXT.CLUB_MEMBER_NOT_FOUND);
  const expectMemberNotFound = async (response: Response, nickname: string) => {
    expect(response.status(), `${nickname} 응답`).toBe(404);
    expect(await readErrorCode(response)).toBe(ERROR_CODE.CLUB_MEMBER_NOT_FOUND);
    await expect(notFoundToast).toBeVisible();
    await expect(memberRow(page, nickname), '목록을 다시 받는다').toHaveCount(0);
    await expect(notFoundToast).toHaveCount(0, { timeout: TOAST_GONE_TIMEOUT_MS });
  };

  await openClubMembers(page, clubId, { isManager: true });
  await expect(memberRows(page)).toHaveCount(4);
  await removeClubMemberByApi(apiPage, leader, clubId, HANEUL);
  await expectMemberNotFound(await updateMemberRoleThroughMenu(page, HANEUL, TEXT.ASSIGN_SUB_LEADER), HANEUL);

  await expect(roleBadge(page, BADA)).toHaveText(TEXT.SUB_LEADER);
  await updateClubMemberRoleByApi(apiPage, leader, clubId, BADA, 'MEMBER');
  await removeClubMemberByApi(apiPage, leader, clubId, BADA);
  await expectMemberNotFound(await updateMemberRoleThroughMenu(page, BADA, TEXT.UNASSIGN_SUB_LEADER), BADA);

  await removeClubMemberByApi(apiPage, leader, clubId, GUREUM);
  const response = await transferLeaderThroughAlert(page, GUREUM);
  await expect(transferAlert(page, GUREUM)).toHaveCount(0);
  await expectMemberNotFound(response, GUREUM);
  await expect(roleBadge(page, LEADER_NICKNAME)).toHaveText(TEXT.LEADER);
});

// 모임원으로 모임 홈을 본 뒤에 역할이 바뀌고, 문서를 새로 열지 않고 종으로 간다. 새로 열면 옛 역할의 캐시가 비어 낡은 화면을 잡지 못한다
test('역할 알림을 누르면 정한 화면으로 간다', async ({ page, openOtherPage }, testInfo) => {
  const setup = await prepareClub(await openOtherPage(), openOtherPage, testInfo, []);
  const { leader, apiPage, clubId } = setup;
  await joinThroughScreenSession(page, testInfo, setup, HANEUL);
  const tabs = page.getByRole('navigation', { name: TEXT.CLUB_TABS }).getByRole('link');
  const memberTabList = [
    TEXT.CLUB_HOME_TAB,
    TEXT.MEETINGS_TAB,
    TEXT.VOTES_TAB,
    TEXT.PHOTOS_TAB,
    TEXT.BOOKSHELF_TAB,
    TEXT.MEMBERS_TAB,
    TEXT.ANNOUNCEMENTS_TAB,
  ];
  const managerTabList = [
    TEXT.CLUB_HOME_TAB,
    TEXT.MEETINGS_TAB,
    TEXT.VOTES_TAB,
    TEXT.PHOTOS_TAB,
    TEXT.BOOKSHELF_TAB,
    TEXT.MANAGER_CHAT_TAB,
    TEXT.MEMBERS_TAB,
    TEXT.ANNOUNCEMENTS_TAB,
    TEXT.SETTING_TAB,
  ];
  const openClubHomeAsMember = async () => {
    await openClubHome(page, clubId, API_CLUB_NAME);
    await expect(tabs, '바뀌기 전의 역할로 그렸다').toHaveText(memberTabList);
    await markDocument(page);
  };
  const openNotificationThroughBell = async (text: string) => {
    await page.getByRole('banner').getByRole('link', { name: /^알림/ }).click();
    await expect(page.getByRole('heading', { name: TEXT.NOTIFICATIONS, level: 1 })).toBeVisible();
    const row = page.getByRole('main').getByRole('list').getByRole('listitem').filter({ hasText: text });
    await expect(row).toBeVisible();
    const read = await submitAndReadResponse(page, 'PUT', API_PATH.NOTIFICATION_READ, () =>
      row.getByRole('link').click()
    );
    expect(read.status(), '읽음 표시 응답').toBe(200);
  };

  await openClubHomeAsMember();
  await updateClubMemberRoleByApi(apiPage, leader, clubId, HANEUL, 'SUB_LEADER');
  await openNotificationThroughBell(TEXT.SUB_LEADER_ASSIGNED_NOTIFICATION(API_CLUB_NAME));
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}`);
  await expect(page.getByRole('heading', { name: API_CLUB_NAME, level: 1 })).toBeVisible();
  await expect(tabs, '새 역할로 그린다').toHaveText(managerTabList);
  await expectSameDocument(page);

  await updateClubMemberRoleByApi(apiPage, leader, clubId, HANEUL, 'MEMBER');
  await openClubHomeAsMember();
  await transferLeaderByApi(apiPage, leader, clubId, HANEUL);
  await openNotificationThroughBell(TEXT.LEADER_TRANSFERRED_NOTIFICATION(API_CLUB_NAME));
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/settings`);
  const dangerSection = page.getByRole('main').getByRole('region', { name: TEXT.DANGER_SECTION, exact: true });
  await expect(
    dangerSection.getByRole('button', { name: TEXT.CLUB_CLOSE, exact: true }),
    '모임장에게만 있는 버튼이다'
  ).toBeVisible();
  await expectSameDocument(page);
});

test('모임 홈에서 모두 보기로 모임원 화면을 연다', async ({ page, openOtherPage }, testInfo) => {
  const setup = await prepareClub(await openOtherPage(), openOtherPage, testInfo, []);
  const { clubId } = setup;
  await joinThroughScreenSession(page, testInfo, setup, HANEUL);

  await openClubHome(page, clubId, API_CLUB_NAME);
  const memberSection = page.getByRole('main').getByRole('region', { name: /^모임원/ });
  const allMembers = memberSection.getByRole('link', { name: TEXT.ALL_MEMBERS_LABEL, exact: true });
  await expect(allMembers).toHaveText(TEXT.ALL_MEMBERS);
  await allMembers.click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/members`);
  await expect(memberRows(page)).toHaveCount(2);
  await expect(memberRow(page, HANEUL)).toContainText(TEXT.MYSELF);
});

test('좁은 화면에서는 두 줄로 쌓인다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo, []);
  // 가로로 넘치기 쉬운 줄을 만든다. 가장 긴 닉네임, 부모임장 배지, '코드로 들어옴', 메뉴 버튼이 한 줄에 모인다
  const [member] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [LONGEST_NICKNAME]);
  await joinClubByInviteCodeByApi(apiPage, leader, member, clubId);
  await updateClubMemberRoleByApi(apiPage, leader, clubId, LONGEST_NICKNAME, 'SUB_LEADER');
  const row = memberRow(page, LONGEST_NICKNAME);
  const isJoinDtBelowNickname = async (): Promise<boolean> => {
    const nicknameBox = await visibleText(row, LONGEST_NICKNAME).boundingBox();
    const joinDtBox = await visibleText(row, JOIN_DT_PATTERN).boundingBox();
    if (nicknameBox === null || joinDtBox === null) throw new Error('닉네임과 가입일이 그려져야 위치를 잴 수 있다');
    return joinDtBox.y >= nicknameBox.y + nicknameBox.height - 1;
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  await openClubMembers(page, clubId, { isManager: true });
  await expect(row).toContainText(TEXT.JOINED_BY_INVITE_CODE);
  await expect.poll(isJoinDtBelowNickname, { message: '1440 에서는 가입일이 닉네임 옆에 있다' }).toBe(false);

  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(isJoinDtBelowNickname, { message: '375 에서는 가입일이 닉네임 아래에 있다' }).toBe(true);
  await expect(memberMenuButton(page, LONGEST_NICKNAME)).toBeVisible();
  const mobile = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(mobile.innerWidth, '375 폭으로 그렸다').toBe(375);
  expect(mobile.clientWidth, '문서 폭을 잴 수 있다').toBeGreaterThan(0);
  expect(mobile.scrollWidth, '모임원 화면의 가로 넘침').toBeLessThanOrEqual(mobile.clientWidth);
});

test('권한이 없어지면 화면이 새 역할에 맞는다', async ({ page, openOtherPage }, testInfo) => {
  const leaderPage = await openOtherPage();
  const setup = await preparePublicClub(leaderPage, openOtherPage, testInfo, '역할이 바뀌는 모임');
  const { leader, apiPage, clubId } = setup;
  const subLeader = toClubTestAccount(await signupOtherUserThroughScreen(page, testInfo, HANEUL), leader.apiOrigin);
  const [member, removedMember, applicant] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [
    BADA,
    GUREUM,
    NAMU,
  ]);
  await joinPublicClubByApi(setup, [subLeader, member, removedMember]);
  await removeClubMemberByApi(apiPage, leader, clubId, GUREUM);
  await registerJoinRequestByApi(apiPage, applicant, clubId, null);

  const openAsSubLeader = async () => {
    await updateClubMemberRoleByApi(apiPage, leader, clubId, HANEUL, 'SUB_LEADER');
    await openClubMembers(page, clubId, { isManager: true });
    await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.SUB_LEADER);
    await expect(memberMenuButton(page, BADA)).toBeVisible();
    await expect(joinRequestSection(page)).toBeVisible();
    await expect(removedMemberToggle(page)).toBeVisible();
    await expect(inviteButtons(page).first()).toBeVisible();
  };
  const unassignSubLeader = () => updateClubMemberRoleByApi(apiPage, leader, clubId, HANEUL, 'MEMBER');
  // 알럿이 열린 동안에는 뒤 화면이 접근성 트리에서 빠져 '없다' 가 늘 참이다. 표의 줄이 다시 보인 뒤에 없음을 본다
  const expectMemberScreen = async (response: Response) => {
    expect(response.status(), '권한이 없어진 요청의 응답').toBe(403);
    expect(await readErrorCode(response)).toBe(ERROR_CODE.FORBIDDEN);
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(toast(page, TEXT.REQ_FAILED)).toBeVisible();
    await expect(memberRow(page, BADA)).toBeVisible();
    await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.MEMBER);
    await expect(memberMenuButtons(page)).toHaveCount(0);
    await expect(joinRequestSection(page)).toHaveCount(0);
    await expect(removedMemberToggle(page)).toHaveCount(0);
    await expect(inviteButtons(page)).toHaveCount(0);
  };

  await openAsSubLeader();
  await chooseMemberMenuItem(page, BADA, TEXT.REMOVE);
  const alert = removeAlert(page, BADA);
  await expect(alert).toBeVisible();
  await unassignSubLeader();
  await expect(alert, '누르기 전에는 화면이 바뀌지 않았다').toBeVisible();
  await expectMemberScreen(
    await submitAndReadResponse(page, 'DELETE', API_PATH.CLUB_MEMBER, () =>
      alert.getByRole('button', { name: TEXT.REMOVE, exact: true }).click()
    )
  );

  for (const [path, buttonName] of [
    [API_PATH.JOIN_REQUEST_APPROVE, TEXT.APPROVE],
    [API_PATH.JOIN_REQUEST_REJECT, TEXT.REJECT],
  ] as const) {
    await test.step(`신청 ${buttonName}`, async () => {
      await openAsSubLeader();
      await unassignSubLeader();
      await expectMemberScreen(await processJoinRequestThroughButton(page, path, buttonName));
      const joinRequestList = await readJoinRequestListByApi(apiPage, leader, clubId);
      expect(joinRequestList.map(({ nickname }) => nickname), '신청이 처리되지 않았다').toEqual([NAMU]);
    });
  }

  await openClubMembers(leaderPage, clubId, { isManager: true });
  await expect(memberRows(leaderPage)).toHaveCount(3);
  await expect(memberRow(leaderPage, BADA), '내보내려던 사람은 모임원으로 남아 있다').toBeVisible();
  await expect(joinRequestSection(leaderPage)).toContainText(NAMU);
});

test('내보내진 사람이 동작을 누르면 모임원 전용 화면이 된다', async ({ page, openOtherPage }, testInfo) => {
  const leaderPage = await openOtherPage();
  const setup = await preparePublicClub(leaderPage, openOtherPage, testInfo, '그새 내보내는 모임');
  const { leader, apiPage, clubId } = setup;
  const otherSubLeaderPage = await openOtherPage();
  const subLeaderList = [
    toClubTestAccount(await signupOtherUserThroughScreen(page, testInfo, HANEUL), leader.apiOrigin),
    toClubTestAccount(await signupOtherUserThroughScreen(otherSubLeaderPage, testInfo, BADA), leader.apiOrigin),
  ];
  const [member, applicant] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [GUREUM, NAMU]);
  await joinPublicClubByApi(setup, [...subLeaderList, member]);
  await registerJoinRequestByApi(apiPage, applicant, clubId, null);
  for (const nickname of [HANEUL, BADA]) {
    await updateClubMemberRoleByApi(apiPage, leader, clubId, nickname, 'SUB_LEADER');
  }
  const expectMemberRequired = async (membersPage: Page, response: Response) => {
    expect(response.status(), '내보내진 사람의 요청 응답').toBe(403);
    expect(await readErrorCode(response)).toBe(ERROR_CODE.CLUB_MEMBER_REQUIRED);
    await expect(membersPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
    await expect(membersPage.getByRole('alertdialog')).toHaveCount(0);
    await expect(memberTable(membersPage)).toHaveCount(0);
    await expect(joinRequestSection(membersPage)).toHaveCount(0);
  };

  for (const membersPage of [page, otherSubLeaderPage]) {
    await openClubMembers(membersPage, clubId, { isManager: true });
    await expect(memberMenuButton(membersPage, GUREUM)).toBeVisible();
    await expect(joinRequestSection(membersPage)).toBeVisible();
  }
  // 부모임장은 바로 내보낼 수 없어 먼저 해제한다
  for (const nickname of [HANEUL, BADA]) {
    await updateClubMemberRoleByApi(apiPage, leader, clubId, nickname, 'MEMBER');
    await removeClubMemberByApi(apiPage, leader, clubId, nickname);
  }

  await expect(memberMenuButton(page, GUREUM), '누르기 전에는 화면이 바뀌지 않았다').toBeVisible();
  await expectMemberRequired(page, await removeMemberThroughAlert(page, GUREUM));
  await expect(joinRequestSection(otherSubLeaderPage), '누르기 전에는 화면이 바뀌지 않았다').toBeVisible();
  await expectMemberRequired(
    otherSubLeaderPage,
    await processJoinRequestThroughButton(otherSubLeaderPage, API_PATH.JOIN_REQUEST_APPROVE, TEXT.APPROVE)
  );

  await openClubMembers(leaderPage, clubId, { isManager: true });
  await expect(memberRows(leaderPage)).toHaveCount(2);
  await expect(memberRow(leaderPage, GUREUM), '내보내려던 사람은 모임원으로 남아 있다').toBeVisible();
  await expect(joinRequestSection(leaderPage)).toContainText(NAMU);
});

interface JoinBlockScreen {
  uri: string;
  memberPath: string;
  publicPath: string;
  expectBlocked: () => Promise<void>;
  expectNotBlocked: () => Promise<void>;
}

// 문서를 새로 열면 옛 로그인 상태가 남는 결함이 가려진다. 로그인 상태가 바뀐 뒤에는 그 자리에 있거나 뒤로 · 앞으로 가기로 돌아온다
test('로그인 상태가 바뀌면 막힘 표시가 따라 바뀐다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(SESSION_CHANGE_TEST_TIMEOUT_MS);
  const searchToken = buildSearchToken();
  const clubName = `${searchToken} 막힌 모임`;
  const setup = await preparePublicClub(await openOtherPage(), openOtherPage, testInfo, clubName);
  const { leader, apiPage, clubId } = setup;
  const removedMember = toClubTestAccount(await signupOtherUserThroughScreen(page, testInfo, HANEUL), leader.apiOrigin);
  await joinPublicClubByApi(setup, [removedMember]);
  await removeClubMemberByApi(apiPage, leader, clubId, HANEUL);
  const inviteLinkToken = await readInviteLinkTokenByApi(apiPage, leader, clubId);
  const invitePath = `/invite/${inviteLinkToken}`;

  const card = searchCard(page, clubName);
  const introductionBox = joinRequestBox(page);
  const inviteJoinRequest = (invitePage: Page) =>
    invitePage.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true });
  const expectInviteBlocked = async (invitePage: Page) => {
    await expect(inviteJoinRequest(invitePage)).toBeDisabled();
    await expect(invitePage.getByText(TEXT.JOIN_BLOCKED, { exact: true })).toBeVisible();
  };
  const search: JoinBlockScreen = {
    uri: `/search?${new URLSearchParams({ query: searchToken })}`,
    memberPath: API_PATH.SEARCH,
    publicPath: API_PATH.PUBLIC_SEARCH,
    expectBlocked: () => expect(card.getByText(TEXT.JOIN_BLOCKED_CARD, { exact: true })).toBeVisible(),
    // 다시 받는 동안 카드가 잠깐 없을 수 있어 막힘 줄이 없는 카드가 보이는지를 한 번에 본다
    expectNotBlocked: () => expect(card.filter({ hasNotText: TEXT.JOIN_BLOCKED_CARD })).toBeVisible(),
  };
  const introduction: JoinBlockScreen = {
    uri: `/introduction/${clubId}`,
    memberPath: API_PATH.INTRODUCTION(clubId),
    publicPath: API_PATH.PUBLIC_INTRODUCTION(clubId),
    expectBlocked: () =>
      expect(introductionBox.getByRole('button', { name: TEXT.JOIN_BLOCKED, exact: true })).toBeDisabled(),
    expectNotBlocked: async () => {
      await expect(introductionBox.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true })).toBeEnabled();
      await expect(introductionBox.getByRole('button', { name: TEXT.JOIN_BLOCKED, exact: true })).toHaveCount(0);
    },
  };
  const invite: JoinBlockScreen = {
    uri: invitePath,
    memberPath: API_PATH.INVITE(inviteLinkToken),
    publicPath: API_PATH.PUBLIC_INVITE(inviteLinkToken),
    expectBlocked: () => expectInviteBlocked(page),
    expectNotBlocked: async () => {
      await expect(inviteJoinRequest(page)).toBeEnabled();
      await expect(page.getByText(TEXT.JOIN_BLOCKED, { exact: true })).toHaveCount(0);
    },
  };

  const getPathList = recordGetPaths(page);
  // 로그아웃 응답이 오기 전에 나간 로그인 조회는 정상이므로, 비로그인 요청은 응답이 온 순간부터 센다
  let logoutIndex = 0;
  page.on('response', (response) => {
    if (isPost(response, API_PATH.LOGOUT)) logoutIndex = getPathList.length;
  });
  const expectGuestScreen = async (screen: JoinBlockScreen, startIndex: number) => {
    await screen.expectNotBlocked();
    await page.waitForTimeout(MEMBER_FETCH_OBSERVE_MS);
    const fetchedPathList = getPathList.slice(startIndex);
    expect(fetchedPathList, '비로그인 조회로 그린다').toContain(screen.publicPath);
    expect(fetchedPathList, '비로그인이면 로그인 조회를 부르지 않는다').not.toContain(screen.memberPath);
    await screen.expectNotBlocked();
  };
  const logoutInPlace = async (screen: JoinBlockScreen) => {
    await submitLogout(page);
    await expect(page.getByRole('banner').getByRole('link', { name: TEXT.LOGIN, exact: true })).toBeVisible();
    await expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === screen.uri);
  };
  const returnAfterLogin = async (screen: JoinBlockScreen, openLogin: () => Promise<void>) => {
    const guestIndex = getPathList.length;
    await page.goto(screen.uri);
    await waitForHydration(page);
    await expectGuestScreen(screen, guestIndex);
    await markDocument(page);
    await openLogin();
    await expect(page).toHaveURL((url) => url.pathname === '/login');
    expect((await submitLogin(page, removedMember.account)).status(), '로그인 응답').toBe(200);
    await expectLoggedIn(page, HANEUL);
    await expectSameDocument(page);
    const returnIndex = getPathList.length;
    await page.goBack();
    await expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === screen.uri);
    await screen.expectBlocked();
    await expectSameDocument(page);
    expect(getPathList.slice(returnIndex), '요청 기록이 로그인 조회를 잡았다').toContain(screen.memberPath);
  };
  const openLoginThroughHeader = () =>
    page.getByRole('banner').getByRole('link', { name: TEXT.LOGIN, exact: true }).click();

  await test.step('찾기', async () => {
    await page.getByRole('banner').getByRole('link', { name: TEXT.SEARCH, exact: true }).click();
    const searchBox = page.getByRole('searchbox', { name: TEXT.SEARCH_BOX });
    await searchBox.fill(searchToken);
    // 검색 전 목록에도 같은 카드가 있어 화면만으로는 검색이 끝났는지 알 수 없다
    const searched = page.waitForResponse((response) => {
      const { pathname, searchParams } = new URL(response.url());
      return pathname === API_PATH.SEARCH && searchParams.get('query') === searchToken && response.status() !== 401;
    });
    await searchBox.press('Enter');
    expect((await searched).status(), '검색어를 넣은 찾기 응답').toBe(200);
    await search.expectBlocked();
    await logoutInPlace(search);
    await expectGuestScreen(search, logoutIndex);
    await returnAfterLogin(search, openLoginThroughHeader);
  });

  await test.step('모임 소개', async () => {
    await card.click();
    await expect(page).toHaveURL((url) => url.pathname === introduction.uri);
    await introduction.expectBlocked();
    await logoutInPlace(introduction);
    await expectGuestScreen(introduction, logoutIndex);
    await returnAfterLogin(introduction, openLoginThroughHeader);
  });

  await test.step('초대 링크', async () => {
    await pushInApp(page, invite.uri);
    await invite.expectBlocked();
    // 초대 페이지에서는 로그아웃할 수 없어 모임 소개로 돌아가 로그아웃하고 앞으로 가기로 다시 온다
    await page.goBack();
    await introduction.expectBlocked();
    await logoutInPlace(introduction);
    await page.goForward();
    await expect(page).toHaveURL((url) => url.pathname === invite.uri);
    await expectGuestScreen(invite, logoutIndex);
    await expectSameDocument(page);
    await returnAfterLogin(invite, () => pushInApp(page, '/login'));
  });

  await test.step('초대 링크의 버튼으로 로그인하고 돌아온다', async () => {
    const guestPage = await openOtherPage();
    await openInvitePage(guestPage, invitePath, clubName);
    await expect(inviteJoinRequest(guestPage)).toBeEnabled();
    await inviteJoinRequest(guestPage).click();
    await expect(guestPage).toHaveURL((url) => url.pathname === '/login');
    await waitForHydration(guestPage);
    expect((await submitLogin(guestPage, removedMember.account)).status(), '로그인 응답').toBe(200);
    await expect(guestPage).toHaveURL((url) => url.pathname === invitePath);
    await expectInviteBlocked(guestPage);
  });
});

test('모임장을 넘긴 뒤 공유하면 새 모임장 이름이 나온다', async ({ page, openOtherPage }, testInfo) => {
  const isKakaoSdkAborted = await abortKakaoSdk(page);
  const sharedDescriptionList: string[] = [];
  await page.exposeFunction('e2eReceiveKakaoShareDescription', (description: string) => {
    sharedDescriptionList.push(description);
  });
  // 키가 없는 빌드에서도 공유 코드가 이 대역에 닿는다
  await page.addInitScript(() => {
    const receive = (description: string) =>
      (
        window as unknown as { e2eReceiveKakaoShareDescription: (description: string) => Promise<void> }
      ).e2eReceiveKakaoShareDescription(description);
    Object.assign(window, {
      Kakao: {
        init: () => undefined,
        isInitialized: () => true,
        Share: {
          sendDefault: (settings: { content: { description: string } }) => void receive(settings.content.description),
        },
      },
    });
  });
  const { clubId } = await prepareClub(page, openOtherPage, testInfo, [HANEUL]);
  const shareThroughDialog = async () => {
    await inviteButtons(page).first().click();
    await inviteShareDialog(page).getByRole('button', { name: TEXT.KAKAO_SHARE, exact: true }).click();
  };

  await openClubMembers(page, clubId, { isManager: true });
  await shareThroughDialog();
  await expect.poll(() => sharedDescriptionList).toEqual([TEXT.KAKAO_SHARE_DESCRIPTION(LEADER_NICKNAME)]);
  await closeInviteShareDialog(page);

  await page.route(`**${API_PATH.PUBLIC_INVITE('*')}`, async (route) => {
    await page.waitForTimeout(PUBLIC_INVITE_DELAY_MS);
    await route.continue();
  });
  expect((await transferLeaderThroughAlert(page, HANEUL)).status(), '넘기기 응답').toBe(200);
  await expect(roleBadge(page, HANEUL)).toHaveText(TEXT.LEADER);
  // 문서를 새로 열거나 팝업이 다시 받기를 기다리면 넘기기 전 이름이 남는 결함이 가려지므로 버튼이 보이는 대로 누른다
  await shareThroughDialog();
  await expect
    .poll(() => sharedDescriptionList)
    .toEqual([TEXT.KAKAO_SHARE_DESCRIPTION(LEADER_NICKNAME), TEXT.KAKAO_SHARE_DESCRIPTION(HANEUL)]);
  testInfo.annotations.push({
    type: 'kakao-sdk',
    description: isKakaoSdkAborted() ? '키 있음 — SDK 로드 실패를 주입했다' : '키 없음 — 주입 없이 대역만 썼다',
  });
});
