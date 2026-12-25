import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { submitLogin, waitForAccessExpired } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import {
  CLUB_INTRODUCTION,
  chooseFirstRegion,
  chooseOption,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import {
  joinClubByInviteLinkByApi,
  readInviteLinkTokenByApi,
  signupClubTestAccountsByApi,
  updateClubMemberRoleByApi,
} from './helpers/club-member';
import { closeClubByApi, updateChatEnabledByApi } from './helpers/club-setting';
import { waitForHydration } from './helpers/hydration';
import {
  INVITE_CODE_PATTERN,
  inviteCodeManageDialog,
  openInvitePage,
  signupOtherUserThroughScreen,
  test,
} from './helpers/invite';
import {
  JOIN_QUESTION,
  joinClubByInviteCodeByApi,
  joinRequestBox,
  openClubIntroduction,
  processOnlyJoinRequestByApi,
  readRegionPairByApi,
  registerJoinRequestByApi,
  registerPublicClubByApi,
  toClubTestAccount,
  type E2eRegion,
  type PublicClubInput,
} from './helpers/join-request';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { getKstNow, registerMeetingByApi, registerRegularClubByApi } from './helpers/meeting';
import { cancelMeetingByApi, updateMyRsvpByApi } from './helpers/rsvp';

const API_PATH = {
  REFRESH: '/v1/auth/refresh',
  CLUB: (clubId: number) => `/v1/clubs/${clubId}`,
  CLUB_SETTING: (clubId: number) => `/v1/clubs/${clubId}/settings`,
  BASIC_INFO: (clubId: number) => `/v1/clubs/${clubId}/basic-info`,
  VISIBILITY: (clubId: number) => `/v1/clubs/${clubId}/visibility`,
  RECRUIT: (clubId: number) => `/v1/clubs/${clubId}/recruit`,
  CHAT_ENABLED: (clubId: number) => `/v1/clubs/${clubId}/chat-enabled`,
  OPEN_CHAT_URI: (clubId: number) => `/v1/clubs/${clubId}/open-chat-uri`,
  JOIN_SETTING: (clubId: number) => `/v1/clubs/${clubId}/join-setting`,
  REGULAR_SCHEDULE: (clubId: number) => `/v1/clubs/${clubId}/regular-schedule`,
  INVITE_LINK_REISSUE: (clubId: number) => `/v1/clubs/${clubId}/invite-link/reissue`,
  COVER_IMAGE: (clubId: number) => `/v1/clubs/${clubId}/cover-image`,
  CLUB_CLOSE: (clubId: number) => `/v1/clubs/${clubId}/close`,
  MY_CLUB_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/members/me`,
  MY_CLUBS: '/v1/clubs/me',
} as const;

const CLUB_MEMBER_ROLE_PATH_PATTERN = /^\/v1\/clubs\/\d+\/members\/\d+\/role$/;

const ROUTE = {
  HOME: '/',
  LOGIN: '/login',
  MY_CLUBS: '/clubs/me',
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  CLUB_MEMBERS: (clubId: number) => `/clubs/${clubId}/members`,
  CLUB_SETTING: (clubId: number) => `/clubs/${clubId}/settings`,
  INVITE: (inviteLinkToken: string) => `/invite/${inviteLinkToken}`,
} as const;

const FIELD_INVALID_CODE = '900004';
const CLUB_CLOSED_CODE = '200039';

const SECTION = {
  BASIC_INFO: '기본 정보',
  CHAT: '모임 채팅',
  VISIBILITY: '공개 설정',
  RECRUIT: '모집',
  REGULAR_SCHEDULE: '정기 일정',
  JOIN_SETTING: '가입',
  DANGER: '위험 구역',
} as const;

const TEXT = {
  SAVE: '저장',
  SAVED: '저장했어요',
  CHANGE: '바꾸기',
  CANCEL: '취소',
  BACK: '돌아가기',
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',
  CLUB_MANAGER_REQUIRED: '모임 관리자만 열 수 있어요',

  CLUB_TABS: '모임 탭',
  CLUB_HOME_TAB: '모임 홈',
  MEETINGS_TAB: '회차',
  VOTES_TAB: '투표',
  PHOTOS_TAB: '사진첩',
  BOOKSHELF_TAB: '책장',
  CHAT_TAB: '채팅',
  MANAGER_CHAT_TAB: '관리자 톡방',
  MEMBERS_TAB: '모임원',
  ANNOUNCEMENTS_TAB: '공지',
  SETTING_TAB: '설정',
  INVITE: '초대하기',
  CLUB_MENU: '모임 메뉴',
  COVER_IMAGE_CHANGE_IN_HOME: '이미지 바꾸기',
  REGULAR_CLUB: '정기',
  ONE_TIME_CLUB: '한 번',
  PUBLIC: '공개',
  PRIVATE: '비공개',
  CLOSED_CLUB: '끝난 모임',
  MEMBER_COUNT_AND_LEADER: (memberCount: number, maxMemberCount: number, leaderNickname: string) =>
    `모임원 ${memberCount}/${maxMemberCount}명 · 모임장 ${leaderNickname}`,

  REPRESENTATIVE_IMAGE_RATIO: '대표 1:1',
  COVER_IMAGE_RATIO: '커버 24:7',
  REPRESENTATIVE_IMAGE_CHANGE: '대표 이미지 바꾸기',
  COVER_IMAGE_CHANGE: '커버 이미지 바꾸기',
  COVER_IMAGE: '커버 이미지',
  COVER_IMAGE_CHANGED: '커버 이미지를 바꿨어요',
  DEFAULT_IMAGE: (defaultImageId: number) => `기본 ${defaultImageId}`,
  CLUB_NAME: '모임 이름',
  INTRODUCTION: '소개',
  MAX_MEMBER_COUNT: '모임 정원',
  OFFLINE: '오프라인',
  ONLINE: '온라인',
  SIDO: '시·도',
  SIGUNGU: '구·군',
  MAX_MEMBER_COUNT_BELOW_MEMBER_COUNT: (memberCount: number) =>
    `모임원 ${memberCount}명보다 작게 정할 수 없어요`,
  INTRODUCTION_REQUIRED: '어떤 모임인지 20자 이상 적어 주세요',
  REGION_REQUIRED: '모임 지역을 골라 주세요',

  CHAT_TOGGLE: '채팅 켜기',
  CHAT_ON: '모임 채팅을 켰어요',
  CHAT_OFF: '모임 채팅을 껐어요',
  OPEN_CHAT_URI: '오픈채팅 링크 (선택)',
  OPEN_CHAT_URI_INVALID: '오픈채팅 링크를 확인해 주세요',

  CHANGED_TO_PRIVATE: '비공개로 바꿨어요',
  SAVE_BEFORE_PUBLIC: '소개와 지역을 먼저 저장해 주세요',
  RECRUIT_OPEN_GUIDE: "찾기에 '모집 중'으로 나와요",
  RECRUIT_CLOSED_GUIDE: "찾기에 '모집 마감'으로 나와요",
  RECRUIT_CLOSE: '모집 닫기',
  RECRUIT_REOPEN: '모집 다시 열기',
  RECRUIT_CLOSED: '모집을 닫았어요',
  RECRUIT_REOPENED: '모집을 다시 열었어요',
  CLUB_MEMBER_COUNT_EXCEEDED: '모임 인원이 가득 찼어요',
  INTRODUCTION_RECRUIT_CLOSED: '모집이 마감됐어요',
  JOIN_REQUEST: '참여 신청',

  WEDNESDAY_SCHEDULE: '매주 수요일 오후 7:30',
  WEDNESDAY_SCHEDULE_RANGE: '매주 수요일 오후 7:30~9:30',
  FRIDAY_SCHEDULE_RANGE: '매주 금요일 오후 8:00~9:30',
  WEEKLY: '매주',
  NO_REGULAR_SCHEDULE: '정하지 않음',
  DAY_OF_WEEK: '요일',
  START_TM: '시작 시간',
  END_TM: '끝 시간',
  REGULAR_SCHEDULE_DELETE: '정기 일정 끝내기',
  REGULAR_SCHEDULE_DELETED: '정기 일정을 끝냈어요',

  JOIN_APPROVAL: '가입 승인',
  JOIN_APPROVAL_PUBLIC_GUIDE: '공개 모임은 모임 관리자가 승인해야 참여돼요',
  JOIN_QUESTION: '신청 질문',
  INVITE_LINK: '초대 링크',
  INVITE_LINK_REISSUE: '새로 만들기',
  INVITE_LINK_REISSUED: '새 초대 링크를 만들었어요',
  LINK_CHANGED: '초대 링크가 바뀌었어요. 모임장에게 새 링크를 받아 주세요',
  INVITE_CODE_REGISTER: '코드 만들기',
  INVITE_CODE_MANAGE: '코드 관리',
  UNUSED_INVITE_CODE_COUNT: (count: number) => `쓰지 않은 코드 ${count}개`,
  UNUSED_INVITE_CODE_COUNT_WITH_GUIDE: (count: number) =>
    `쓰지 않은 코드 ${count}개 · 코드로 온 사람은 승인 없이 바로 들어와요`,

  CLUB_CLOSE: '모임 끝내기',
  CLUB_CLOSED: '모임을 끝냈어요',
  MEETING_NOT_ENDED: '진행 중인 회차가 끝난 뒤 끝낼 수 있어요',
  CLUB_DELETE: '모임 삭제',
  CLUB_DELETED: '모임을 삭제했어요',
  CLUB_LEAVE: '모임 나가기',
  CLUB_LEFT: '모임에서 나왔어요',
  LEADER_LEAVE_GUIDE: '모임장을 넘긴 뒤 나갈 수 있어요',
  CLUB_MEMBERS_LINK: '모임원 관리로',

  CLOSED_CLUB_TITLE: '끝난 모임이에요',
  CLOSED_CLUB_GUIDE: (dt: string) => {
    const [year, month, day] = dt.split('-').map(Number);
    return `${year}년 ${month}월 ${day}일에 모임을 마쳤어요. 지난 회차와 기록은 계속 볼 수 있어요`;
  },
  MEETING_REGISTER: '회차 만들기',
  MY_CLUBS: '내 모임',
  PARTICIPATING_TAB: (count: number) => `참여 중 ${count}`,
  CLOSED_TAB: (count: number) => `끝난 모임 ${count}`,
  PARTICIPATING_CLUB_COUNT: (count: number) => `${count}/10`,
  TRANSFER_LEADER: '모임장 넘기기',
  ASSIGN_SUB_LEADER: '부모임장으로 지정',
  REMOVE_MEMBER: '내보내기',

  HOME_MY_CLUB: (count: number) => `내 모임 ${count}`,
  HOME_EMPTY: '아직 참여한 모임이 없어요',
} as const;

interface AlertText {
  title: string;
  description: string;
  confirm: string;
}

const ALERT = {
  DELETE: (clubNameWithParticle: string): AlertText => ({
    title: `${clubNameWithParticle} 삭제할까요?`,
    description: '회차와 기록이 모두 지워지고 되돌릴 수 없어요.',
    confirm: '삭제하기',
  }),
  PRIVATE: (pendingJoinRequestCount: number): AlertText => ({
    title: '비공개로 바꿀까요?',
    description:
      pendingJoinRequestCount > 0
        ? `찾기에서 빠지고, 기다리는 신청 ${pendingJoinRequestCount}건은 취소돼요.`
        : '찾기에서 빠져요.',
    confirm: '바꾸기',
  }),
  CLOSE: {
    title: '모임을 끝낼까요?',
    description: '찾기에서 빠지고 새 회차를 열 수 없어요. 기록은 그대로 남아요.',
    confirm: '끝내기',
  },
  INVITE_LINK_REISSUE: {
    title: '초대 링크를 새로 만들까요?',
    description: '이전 링크로는 더 이상 들어올 수 없어요. 만들어 둔 초대 코드는 그대로 쓸 수 있어요.',
    confirm: '새로 만들기',
  },
  CHAT_OFF: {
    title: '모임 채팅을 끌까요?',
    description: '모임원 모두 채팅을 볼 수 없고, 30일이 지나면 대화가 지워져요.',
    confirm: '끄기',
  },
  REGULAR_SCHEDULE_DELETE: {
    title: '정기 일정을 끝낼까요?',
    description: '준비 중인 회차도 함께 지워져요.',
    confirm: '끝내기',
  },
  LEAVE: {
    title: '모임에서 나갈까요?',
    description: '남긴 기록은 그대로 있어요.',
    confirm: '나가기',
  },
} as const;

const LEADER_SECTION_LIST = [
  SECTION.BASIC_INFO,
  SECTION.CHAT,
  SECTION.VISIBILITY,
  SECTION.REGULAR_SCHEDULE,
  SECTION.JOIN_SETTING,
  SECTION.DANGER,
] as const;

// signupClubTestAccountThroughScreen 이 모임장에게 주는 닉네임이다
const LEADER_NICKNAME = '이투이';
const [HANEUL, BADA] = ['김하늘', '박바다'];
const API_CLUB_NAME = '이투이 모임 1';
const DEFAULT_MAX_MEMBER_COUNT = 20;
const WEDNESDAY_SCHEDULE = { dayOfWeek: 'WEDNESDAY', startTm: '19:30', endTm: '21:30' } as const;
const PLACE = '이투이 책방 2층';
const OPEN_CHAT_URI = 'https://open.kakao.com/o/sE2eSetting';
const MIN_MAX_MEMBER_COUNT = 2;
const INVITE_LINK_URI_PATTERN = /\/invite\/[0-9a-f]{32}$/;
const HEADER_BADGE_PATTERN = /^(공개|비공개|정기|한 번|끝난 모임)$/;
// 토스트는 3초 뒤에 사라진다. 같은 문구의 다음 토스트를 가리려고 앞의 것이 없어지기를 기다린다
const TOAST_GONE_TIMEOUT_MS = 10_000;
const TEST_TIMEOUT_MS = 180_000;
const DAY_OF_WEEK_SHORT_TEXT_LIST = ['일', '월', '화', '수', '목', '금', '토'] as const;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

interface ClubSetup {
  leader: ClubTestAccount;
  // API 로그인은 그 컨텍스트의 쿠키를 바꾸므로 화면을 열지 않는 컨텍스트에서만 부른다
  apiPage: Page;
  region: E2eRegion;
  clubId: number;
  // 신청 질문이 있는 모임은 답이 없는 신청을 받지 않는다
  joinAnswer: string | null;
}

interface ClubSettingData {
  maxMemberCount: number;
  occupiedCount: number;
  regularSchedule: { nextDtList: string[] } | null;
}

async function preparePublicClub(
  leaderPage: Page,
  openOtherPage: () => Promise<Page>,
  testInfo: TestInfo,
  input: Omit<PublicClubInput, 'region'>
): Promise<ClubSetup> {
  const leader = await signupClubTestAccountThroughScreen(leaderPage, testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const clubId = await registerPublicClubByApi(apiPage, leader, { ...input, region });
  return { leader, apiPage, region, clubId, joinAnswer: input.joinQuestion ? '작별하지 않는다' : null };
}

// 초대 코드로 들어오면 모임을 만들 때 생긴 코드가 쓰여 코드 수가 바뀌므로 신청과 승인으로 들어온다
async function joinThroughScreenSession(
  memberPage: Page,
  testInfo: TestInfo,
  { leader, apiPage, clubId, joinAnswer }: ClubSetup,
  nickname: string
): Promise<ClubTestAccount> {
  const member = toClubTestAccount(await signupOtherUserThroughScreen(memberPage, testInfo, nickname), leader.apiOrigin);
  await registerJoinRequestByApi(apiPage, member, clubId, joinAnswer);
  await processOnlyJoinRequestByApi(apiPage, leader, clubId, 'approve');
  return member;
}

async function joinAsSubLeader(
  subLeaderPage: Page,
  testInfo: TestInfo,
  setup: ClubSetup,
  nickname: string
): Promise<void> {
  await joinThroughScreenSession(subLeaderPage, testInfo, setup, nickname);
  await updateClubMemberRoleByApi(setup.apiPage, setup.leader, setup.clubId, nickname, 'SUB_LEADER');
}

// 한 번 모임은 회차가 있는 동안 참석 수로만 정원을 본다. 한 명이 불참한 자리에 다른 사람이 들어온 뒤 회차를 취소하면 모임원이 정원보다 많다
async function prepareClubBelowOccupiedCount(
  leaderPage: Page,
  apiPage: Page,
  leader: ClubTestAccount,
  [absentMember, laterMember]: readonly ClubTestAccount[]
): Promise<number> {
  const [clubId] = await registerClubsByApi(apiPage, leader, 1, 'ONE_TIME');
  const { meetingId } = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 3,
    bookTitle: '취소할 회차의 책',
  });
  await openClubSetting(leaderPage, clubId);
  await field.textbox(leaderPage, SECTION.BASIC_INFO, TEXT.MAX_MEMBER_COUNT).fill(String(MIN_MAX_MEMBER_COUNT));
  const reduced = await submitAndReadResponse(leaderPage, 'PUT', API_PATH.BASIC_INFO(clubId), () =>
    field.button(leaderPage, SECTION.BASIC_INFO, TEXT.SAVE).click()
  );
  expect(reduced.status(), '정원 줄이기 응답').toBe(200);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [absentMember]);
  await updateMyRsvpByApi(apiPage, absentMember, clubId, meetingId, 'ABSENT');
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [laterMember]);
  await cancelMeetingByApi(apiPage, leader, clubId, meetingId);
  return clubId;
}

function waitForApiResponse(page: Page, method: string, path: string | RegExp): Promise<Response> {
  return page.waitForResponse((response) => {
    const { pathname } = new URL(response.url());
    const isPathMatched = typeof path === 'string' ? pathname === path : path.test(pathname);
    return response.request().method() === method && isPathMatched && response.status() !== 401;
  });
}

async function submitAndReadResponse(
  page: Page,
  method: string,
  path: string | RegExp,
  submit: () => Promise<void>
): Promise<Response> {
  const received = waitForApiResponse(page, method, path);
  await submit();
  return received;
}

function recordClubWrites(page: Page): string[] {
  const writeList: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/v1/clubs') && ['POST', 'PUT', 'DELETE'].includes(request.method())) {
      writeList.push(`${request.method()} ${pathname}`);
    }
  });
  return writeList;
}

function recordGetPaths(page: Page): string[] {
  const pathList: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'GET') pathList.push(new URL(request.url()).pathname);
  });
  return pathList;
}

function settingSection(page: Page, title: string): Locator {
  return page.getByRole('main').getByRole('region', { name: title, exact: true });
}

function sectionHeadings(page: Page): Locator {
  return page.getByRole('main').getByRole('heading', { level: 2 });
}

const field = {
  button: (page: Page, section: string, name: string) =>
    settingSection(page, section).getByRole('button', { name, exact: true }),
  textbox: (page: Page, section: string, name: string) =>
    settingSection(page, section).getByRole('textbox', { name, exact: true }),
  chat: (page: Page) => settingSection(page, SECTION.CHAT).getByRole('switch', { name: TEXT.CHAT_TOGGLE, exact: true }),
  openChatUri: (page: Page) => field.textbox(page, SECTION.CHAT, TEXT.OPEN_CHAT_URI),
  visibility: (page: Page, name: typeof TEXT.PUBLIC | typeof TEXT.PRIVATE) =>
    settingSection(page, SECTION.VISIBILITY).getByRole('radio', { name, exact: true }),
  joinApproval: (page: Page) =>
    settingSection(page, SECTION.JOIN_SETTING).getByRole('switch', { name: TEXT.JOIN_APPROVAL, exact: true }),
  inviteLink: (page: Page) => field.textbox(page, SECTION.JOIN_SETTING, TEXT.INVITE_LINK),
};

function toast(page: Page, message: string): Locator {
  return page.getByText(message, { exact: true });
}

function clubTabs(page: Page): Locator {
  return page.getByRole('navigation', { name: TEXT.CLUB_TABS }).getByRole('link');
}

function clubMenuButton(page: Page): Locator {
  return page.getByRole('main').getByRole('button', { name: TEXT.CLUB_MENU, exact: true });
}

function headerBadges(page: Page): Locator {
  return page.getByRole('main').locator('[data-slot="badge"]').filter({ hasText: HEADER_BADGE_PATTERN });
}

function memberRows(page: Page): Locator {
  return page
    .getByRole('main')
    .getByRole('table')
    .getByRole('row')
    .filter({ has: page.getByRole('cell') });
}

function memberMenuButtons(page: Page): Locator {
  return memberRows(page).getByRole('button', { name: / 관리 메뉴$/ });
}

async function openClubSetting(page: Page, clubId: number): Promise<ClubSettingData> {
  const received = waitForApiResponse(page, 'GET', API_PATH.CLUB_SETTING(clubId));
  await page.goto(ROUTE.CLUB_SETTING(clubId));
  const response = await received;
  expect(response.status(), '모임 설정 조회 응답').toBe(200);
  await waitForHydration(page);
  await expect(settingSection(page, SECTION.DANGER)).toBeVisible();
  return ((await response.json()) as { data: ClubSettingData }).data;
}

async function openClubHome(page: Page, clubId: number, clubName: string): Promise<void> {
  await page.goto(ROUTE.CLUB_HOME(clubId));
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
  // 머리가 먼저 그려지고 본문이 뒤에 오므로 본문의 '없다' 를 보기 전에 본문이 온 것을 기다린다
  await expect(page.getByRole('main').getByRole('region', { name: /^모임원/ })).toBeVisible();
}

async function openClubMembers(page: Page, clubId: number, memberCount: number): Promise<void> {
  await page.goto(ROUTE.CLUB_MEMBERS(clubId));
  await waitForHydration(page);
  await expect(memberRows(page)).toHaveCount(memberCount);
}

async function openHome(page: Page): Promise<Locator> {
  const received = waitForApiResponse(page, 'GET', API_PATH.MY_CLUBS);
  await page.goto(ROUTE.HOME);
  expect((await received).status(), '내 모임 조회 응답').toBe(200);
  await waitForHydration(page);
  return page.getByRole('main');
}

// 창으로 돌아올 때의 재조회가 먼저 끝난 모임을 그리면 누를 버튼이 사라져 서버의 거부를 볼 수 없다
async function blockWindowFocusRefetch(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.addEventListener('visibilitychange', (event) => event.stopImmediatePropagation(), { capture: true });
  });
}

async function openMyClubs(page: Page): Promise<Locator> {
  await page.goto(ROUTE.MY_CLUBS);
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: TEXT.MY_CLUBS, level: 1 })).toBeVisible();
  return main;
}

// 알럿이 열린 동안에는 뒤 화면이 접근성 트리에서 빠진다. 뒤 화면의 값은 알럿이 닫힌 뒤에 본다
async function expectAlert(page: Page, { title, description, confirm }: AlertText): Promise<Locator> {
  const alert = page.getByRole('alertdialog', { name: title, exact: true });
  await expect(alert).toBeVisible();
  await expect(alert).toHaveAccessibleDescription(description);
  await expect(alert.getByRole('button')).toHaveText([TEXT.BACK, confirm]);
  return alert;
}

async function goBackFromAlert(alert: Locator): Promise<void> {
  await alert.getByRole('button', { name: TEXT.BACK, exact: true }).click();
  await expect(alert).toHaveCount(0);
}

async function confirmAlert(
  page: Page,
  alert: Locator,
  confirm: string,
  method: string,
  path: string
): Promise<Response> {
  const response = await submitAndReadResponse(page, method, path, () =>
    alert.getByRole('button', { name: confirm, exact: true }).click()
  );
  expect(response.status(), `${confirm} 응답`).toBe(200);
  return response;
}

function toNextDtLine(nextDtList: readonly string[]): string {
  const dtTextList = nextDtList.map((dt) => {
    const [year, month, day] = dt.split('-').map(Number);
    return `${month}월 ${day}일 (${DAY_OF_WEEK_SHORT_TEXT_LIST[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]})`;
  });
  return `다음 날짜 ${dtTextList.join(' · ')}`;
}

async function chooseDefaultCover(page: Page, clubId: number, defaultImageId: number): Promise<void> {
  const dialog = page.getByRole('dialog', { name: TEXT.COVER_IMAGE, exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('radio', { name: TEXT.DEFAULT_IMAGE(defaultImageId), exact: true }).click();
  const updated = await submitAndReadResponse(page, 'PUT', API_PATH.COVER_IMAGE(clubId), () =>
    dialog.getByRole('button', { name: TEXT.SAVE, exact: true }).click()
  );
  expect(updated.status(), '커버 이미지 바꾸기 응답').toBe(200);
  await expect(dialog).toHaveCount(0);
  await expect(toast(page, TEXT.COVER_IMAGE_CHANGED)).toBeVisible();
}

async function expectCover(page: Page, defaultImageId: number): Promise<void> {
  await expect(page.getByRole('main').getByRole('img', { name: TEXT.COVER_IMAGE, exact: true })).toHaveAttribute(
    'src',
    new RegExp(`cover-0${defaultImageId}\\.png`)
  );
}

test('모임장에게 모든 설정이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const clubName = '모든 설정 모임';
  const { leader, apiPage, region, clubId } = await preparePublicClub(page, openOtherPage, testInfo, {
    clubName,
    maxMemberCount: 16,
    joinQuestion: JOIN_QUESTION,
    regularSchedule: { ...WEDNESDAY_SCHEDULE, defaultPlace: PLACE },
  });
  await updateChatEnabledByApi(apiPage, leader, clubId, true);

  await openClubSetting(page, clubId);
  await expect(sectionHeadings(page)).toHaveText([...LEADER_SECTION_LIST]);
  await expect(clubTabs(page)).toHaveText([
    TEXT.CLUB_HOME_TAB,
    TEXT.MEETINGS_TAB,
    TEXT.VOTES_TAB,
    TEXT.PHOTOS_TAB,
    TEXT.BOOKSHELF_TAB,
    TEXT.CHAT_TAB,
    TEXT.MANAGER_CHAT_TAB,
    TEXT.MEMBERS_TAB,
    TEXT.ANNOUNCEMENTS_TAB,
    TEXT.SETTING_TAB,
  ]);
  await expect(clubTabs(page).filter({ hasText: TEXT.SETTING_TAB })).toHaveAttribute('aria-current', 'page');

  await test.step('기본 정보와 모임 이미지', async () => {
    const basicInfo = settingSection(page, SECTION.BASIC_INFO);
    await expect(basicInfo.getByText(TEXT.REPRESENTATIVE_IMAGE_RATIO, { exact: true })).toBeVisible();
    await expect(basicInfo.getByText(TEXT.COVER_IMAGE_RATIO, { exact: true })).toBeVisible();
    await expect(field.button(page, SECTION.BASIC_INFO, TEXT.REPRESENTATIVE_IMAGE_CHANGE)).toBeEnabled();
    await expect(field.button(page, SECTION.BASIC_INFO, TEXT.COVER_IMAGE_CHANGE)).toBeEnabled();
    await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.CLUB_NAME)).toHaveValue(clubName);
    await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.INTRODUCTION)).toHaveValue(CLUB_INTRODUCTION);
    await expect(basicInfo.getByRole('radio', { name: TEXT.OFFLINE, exact: true })).toBeChecked();
    await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.MAX_MEMBER_COUNT)).toHaveValue('16');
    await expect(basicInfo.getByRole('combobox', { name: TEXT.SIDO, exact: true })).toHaveText(region.sidoName);
    await expect(basicInfo.getByRole('combobox', { name: TEXT.SIGUNGU, exact: true })).toHaveText(region.sigunguName);
    await expect(field.button(page, SECTION.BASIC_INFO, TEXT.SAVE)).toBeEnabled();
  });

  await test.step('모임 채팅, 공개 설정과 모집', async () => {
    await expect(field.chat(page)).toBeChecked();
    await expect(field.chat(page)).toBeEnabled();
    await expect(field.visibility(page, TEXT.PUBLIC)).toBeChecked();
    await expect(field.visibility(page, TEXT.PRIVATE)).not.toBeChecked();
    await expect(
      settingSection(page, SECTION.VISIBILITY).getByText(TEXT.RECRUIT_OPEN_GUIDE, { exact: true })
    ).toBeVisible();
    await expect(field.button(page, SECTION.VISIBILITY, TEXT.RECRUIT_CLOSE)).toBeEnabled();
  });

  await test.step('정기 일정', async () => {
    const regularSchedule = settingSection(page, SECTION.REGULAR_SCHEDULE);
    await expect(
      regularSchedule.getByText(`${TEXT.WEDNESDAY_SCHEDULE_RANGE} · ${PLACE}`, { exact: true })
    ).toBeVisible();
    await expect(regularSchedule.getByRole('button')).toHaveText([TEXT.CHANGE, TEXT.REGULAR_SCHEDULE_DELETE]);
  });

  await test.step('가입', async () => {
    const joinSetting = settingSection(page, SECTION.JOIN_SETTING);
    await expect(field.joinApproval(page)).toBeChecked();
    await expect(field.joinApproval(page), '공개 모임은 켜진 채 잠긴다').toBeDisabled();
    await expect(joinSetting.getByText(TEXT.JOIN_APPROVAL_PUBLIC_GUIDE, { exact: true })).toBeVisible();
    await expect(field.textbox(page, SECTION.JOIN_SETTING, TEXT.JOIN_QUESTION)).toHaveValue(JOIN_QUESTION);
    await expect(field.inviteLink(page)).toHaveValue(INVITE_LINK_URI_PATTERN);
    await expect(joinSetting.getByRole('button', { name: /복사$/ })).toBeVisible();
    await expect(field.button(page, SECTION.JOIN_SETTING, TEXT.INVITE_LINK_REISSUE)).toBeEnabled();
    await expect(joinSetting.getByText(TEXT.UNUSED_INVITE_CODE_COUNT_WITH_GUIDE(1), { exact: true })).toBeVisible();
    await expect(field.button(page, SECTION.JOIN_SETTING, TEXT.INVITE_CODE_REGISTER)).toBeEnabled();
    await expect(field.button(page, SECTION.JOIN_SETTING, TEXT.INVITE_CODE_MANAGE)).toBeEnabled();
  });

  await test.step('위험 구역', async () => {
    const danger = settingSection(page, SECTION.DANGER);
    // 버튼을 모두 세므로 [모임 나가기] 가 생기면 실패한다
    await expect(danger.getByRole('button')).toHaveText([TEXT.CLUB_CLOSE, TEXT.CLUB_DELETE]);
    await expect(danger.getByText(TEXT.LEADER_LEAVE_GUIDE, { exact: true })).toBeVisible();
    await expect(danger.getByRole('link', { name: TEXT.CLUB_MEMBERS_LINK, exact: true })).toHaveAttribute(
      'href',
      ROUTE.CLUB_MEMBERS(clubId)
    );
  });
});

test('부모임장과 모임원에게 보이는 설정이 권한표와 같다', async ({ page, openOtherPage }, testInfo) => {
  const clubName = '권한표 확인 모임';
  // 채팅을 켠 모임의 부모임장에게는 오픈채팅 링크 칸이 없어 채팅을 끈 모임으로 본다
  const setup = await preparePublicClub(page, openOtherPage, testInfo, { clubName, openChatUri: OPEN_CHAT_URI });
  const { clubId } = setup;
  const subLeaderPage = await openOtherPage();
  await joinAsSubLeader(subLeaderPage, testInfo, setup, HANEUL);
  const memberPage = await openOtherPage();
  await joinThroughScreenSession(memberPage, testInfo, setup, BADA);
  const main = (settingPage: Page) => settingPage.getByRole('main');
  const leaderOnlyList: readonly [string, (settingPage: Page) => Locator][] = [
    ['공개 라디오', (settingPage) => main(settingPage).getByRole('radio', { name: TEXT.PUBLIC, exact: true })],
    ['비공개 라디오', (settingPage) => main(settingPage).getByRole('radio', { name: TEXT.PRIVATE, exact: true })],
    ['채팅 토글', (settingPage) => main(settingPage).getByRole('switch', { name: TEXT.CHAT_TOGGLE, exact: true })],
    ['모임 끝내기', (settingPage) => main(settingPage).getByRole('button', { name: TEXT.CLUB_CLOSE, exact: true })],
    ['모임 삭제', (settingPage) => main(settingPage).getByRole('button', { name: TEXT.CLUB_DELETE, exact: true })],
    ['모임원 관리로', (settingPage) => main(settingPage).getByRole('link', { name: TEXT.CLUB_MEMBERS_LINK, exact: true })],
  ];

  await openClubSetting(page, clubId);
  for (const [label, locate] of leaderOnlyList) {
    await expect(locate(page), `모임장에게는 있다: ${label}`).toBeVisible();
  }

  await openClubSetting(subLeaderPage, clubId);
  await expect(sectionHeadings(subLeaderPage)).toHaveText([
    SECTION.BASIC_INFO,
    SECTION.CHAT,
    SECTION.RECRUIT,
    SECTION.REGULAR_SCHEDULE,
    SECTION.JOIN_SETTING,
    SECTION.DANGER,
  ]);
  await expect(field.button(subLeaderPage, SECTION.RECRUIT, TEXT.RECRUIT_CLOSE)).toBeEnabled();
  await expect(field.openChatUri(subLeaderPage)).toBeEditable();
  await expect(field.openChatUri(subLeaderPage)).toHaveValue(OPEN_CHAT_URI);
  await expect(settingSection(subLeaderPage, SECTION.DANGER).getByRole('button')).toHaveText([TEXT.CLUB_LEAVE]);
  for (const [label, locate] of leaderOnlyList) {
    await expect(locate(subLeaderPage), `부모임장에게는 없다: ${label}`).toHaveCount(0);
  }

  const memberPathList = recordGetPaths(memberPage);
  await memberPage.goto(ROUTE.CLUB_SETTING(clubId));
  await expect(memberPage.getByRole('heading', { name: TEXT.CLUB_MANAGER_REQUIRED, level: 1 })).toBeVisible();
  await expect(settingSection(memberPage, SECTION.BASIC_INFO)).toHaveCount(0);
  await openClubHome(memberPage, clubId, clubName);
  await expect(clubTabs(memberPage)).toHaveText([
    TEXT.CLUB_HOME_TAB,
    TEXT.MEETINGS_TAB,
    TEXT.VOTES_TAB,
    TEXT.PHOTOS_TAB,
    TEXT.BOOKSHELF_TAB,
    TEXT.MEMBERS_TAB,
    TEXT.ANNOUNCEMENTS_TAB,
  ]);
  expect(memberPathList, '요청 기록이 모임 조회를 잡았다').toContain(API_PATH.CLUB(clubId));
  expect(memberPathList, '모임원에게는 설정 조회를 부르지 않는다').not.toContain(API_PATH.CLUB_SETTING(clubId));
});

test('기본 정보를 바꾸고 정원 하한을 지킨다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const memberList = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [HANEUL, BADA]);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, memberList);
  const memberCount = memberList.length + 1;
  const newClubName = '이름을 바꾼 모임';
  const writeList = recordClubWrites(page);
  const maxMemberCount = field.textbox(page, SECTION.BASIC_INFO, TEXT.MAX_MEMBER_COUNT);
  const save = field.button(page, SECTION.BASIC_INFO, TEXT.SAVE);

  await openClubSetting(page, clubId);
  await expect(maxMemberCount).toHaveValue(String(DEFAULT_MAX_MEMBER_COUNT));
  await maxMemberCount.fill(String(memberCount - 1));
  await save.click();
  await expect(
    settingSection(page, SECTION.BASIC_INFO).getByText(TEXT.MAX_MEMBER_COUNT_BELOW_MEMBER_COUNT(memberCount), {
      exact: true,
    })
  ).toBeVisible();
  await expect(maxMemberCount, '입력은 남는다').toHaveValue(String(memberCount - 1));
  await openClubSetting(page, clubId);
  await expect(maxMemberCount, '저장되지 않았다').toHaveValue(String(DEFAULT_MAX_MEMBER_COUNT));

  await field.textbox(page, SECTION.BASIC_INFO, TEXT.CLUB_NAME).fill(newClubName);
  await field.textbox(page, SECTION.BASIC_INFO, TEXT.INTRODUCTION).fill(CLUB_INTRODUCTION);
  await settingSection(page, SECTION.BASIC_INFO).getByRole('radio', { name: TEXT.ONLINE, exact: true }).click();
  await maxMemberCount.fill(String(memberCount));
  const updated = await submitAndReadResponse(page, 'PUT', API_PATH.BASIC_INFO(clubId), () => save.click());
  expect(updated.status(), '기본 정보 저장 응답').toBe(200);
  await expect(toast(page, TEXT.SAVED)).toBeVisible();
  expect(writeList, '하한보다 작은 정원은 보내지 않는다').toEqual([`PUT ${API_PATH.BASIC_INFO(clubId)}`]);

  await openClubSetting(page, clubId);
  await expect(page.getByRole('heading', { name: newClubName, level: 1 })).toBeVisible();
  await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.CLUB_NAME)).toHaveValue(newClubName);
  await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.INTRODUCTION)).toHaveValue(CLUB_INTRODUCTION);
  await expect(
    settingSection(page, SECTION.BASIC_INFO).getByRole('radio', { name: TEXT.ONLINE, exact: true })
  ).toBeChecked();
  await expect(maxMemberCount).toHaveValue(String(memberCount));

  const crowdedClubId = await prepareClubBelowOccupiedCount(page, apiPage, leader, memberList);
  const crowdedClubName = '정원을 그대로 둔 모임';
  const crowdedClub = await openClubSetting(page, crowdedClubId);
  expect(crowdedClub.occupiedCount, '모임원이 저장된 정원보다 많은 모임이다').toBeGreaterThan(crowdedClub.maxMemberCount);
  await expect(maxMemberCount).toHaveValue(String(MIN_MAX_MEMBER_COUNT));
  await field.textbox(page, SECTION.BASIC_INFO, TEXT.CLUB_NAME).fill(crowdedClubName);
  const renamed = await submitAndReadResponse(page, 'PUT', API_PATH.BASIC_INFO(crowdedClubId), () => save.click());
  expect(renamed.status(), '정원을 그대로 둔 저장 응답').toBe(200);
  await expect(toast(page, TEXT.SAVED)).toBeVisible();
  await openClubSetting(page, crowdedClubId);
  await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.CLUB_NAME)).toHaveValue(crowdedClubName);
  await expect(maxMemberCount).toHaveValue(String(MIN_MAX_MEMBER_COUNT));
});

test('비공개로 바꾸면 신청 수를 알리고 확인한다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await preparePublicClub(page, openOtherPage, testInfo, {
    clubName: '비공개로 바꿀 모임',
  });
  const [applicant] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [HANEUL]);
  await registerJoinRequestByApi(apiPage, applicant, clubId, null);
  const writeList = recordClubWrites(page);
  const visibilityWrite = `PUT ${API_PATH.VISIBILITY(clubId)}`;

  await openClubSetting(page, clubId);
  await expect(field.visibility(page, TEXT.PUBLIC)).toBeChecked();
  await expect(field.button(page, SECTION.VISIBILITY, TEXT.RECRUIT_CLOSE)).toBeVisible();
  await field.visibility(page, TEXT.PRIVATE).click();
  await goBackFromAlert(await expectAlert(page, ALERT.PRIVATE(1)));
  await expect(field.visibility(page, TEXT.PUBLIC)).toBeChecked();

  await field.visibility(page, TEXT.PRIVATE).click();
  const alert = await expectAlert(page, ALERT.PRIVATE(1));
  await confirmAlert(page, alert, ALERT.PRIVATE(1).confirm, 'PUT', API_PATH.VISIBILITY(clubId));
  await expect(toast(page, TEXT.CHANGED_TO_PRIVATE)).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(field.visibility(page, TEXT.PRIVATE)).toBeChecked();
  await expect(field.button(page, SECTION.VISIBILITY, TEXT.RECRUIT_CLOSE), '비공개 모임에는 모집이 없다').toHaveCount(0);
  expect(writeList, '[돌아가기] 는 요청을 보내지 않았다').toEqual([visibilityWrite]);

  const published = await submitAndReadResponse(page, 'PUT', API_PATH.VISIBILITY(clubId), () =>
    field.visibility(page, TEXT.PUBLIC).click()
  );
  expect(published.status(), '공개로 바꾸기 응답').toBe(200);
  await expect(field.visibility(page, TEXT.PUBLIC)).toBeChecked();
  await expect(toast(page, TEXT.CHANGED_TO_PRIVATE)).toHaveCount(0, { timeout: TOAST_GONE_TIMEOUT_MS });

  await field.visibility(page, TEXT.PRIVATE).click();
  const alertWithoutJoinRequest = await expectAlert(page, ALERT.PRIVATE(0));
  await confirmAlert(page, alertWithoutJoinRequest, ALERT.PRIVATE(0).confirm, 'PUT', API_PATH.VISIBILITY(clubId));
  await expect(toast(page, TEXT.CHANGED_TO_PRIVATE)).toBeVisible();
  await openClubSetting(page, clubId);
  await expect(field.visibility(page, TEXT.PRIVATE)).toBeChecked();
});

test('모집을 닫으면 신청이 막힌다', async ({ page, openOtherPage }, testInfo) => {
  const clubName = '모집을 닫을 모임';
  const { clubId } = await preparePublicClub(page, openOtherPage, testInfo, { clubName });
  const visitorPage = await openOtherPage();
  await signupOtherUserThroughScreen(visitorPage, testInfo, HANEUL);
  const guestPage = await openOtherPage();
  const joinRequest = (introductionPage: Page) =>
    joinRequestBox(introductionPage).getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true });

  for (const introductionPage of [visitorPage, guestPage]) {
    await openClubIntroduction(introductionPage, clubId, clubName);
    await expect(joinRequest(introductionPage)).toBeEnabled();
  }

  await openClubSetting(page, clubId);
  const recruitClose = field.button(page, SECTION.VISIBILITY, TEXT.RECRUIT_CLOSE);
  const closed = await submitAndReadResponse(page, 'PUT', API_PATH.RECRUIT(clubId), () => recruitClose.click());
  expect(closed.status(), '모집 닫기 응답').toBe(200);
  await expect(field.button(page, SECTION.VISIBILITY, TEXT.RECRUIT_REOPEN)).toBeEnabled();
  await expect(recruitClose).toHaveCount(0);
  await expect(
    settingSection(page, SECTION.VISIBILITY).getByText(TEXT.RECRUIT_CLOSED_GUIDE, { exact: true })
  ).toBeVisible();

  for (const introductionPage of [visitorPage, guestPage]) {
    await openClubIntroduction(introductionPage, clubId, clubName);
    await expect(
      joinRequestBox(introductionPage).getByRole('button', { name: TEXT.INTRODUCTION_RECRUIT_CLOSED, exact: true })
    ).toBeDisabled();
    await expect(joinRequest(introductionPage)).toHaveCount(0);
  }
});

test('초대 링크를 새로 만들면 이전 링크가 막힌다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(await openOtherPage(), leader, 1);
  const guestPage = await openOtherPage();

  await openClubSetting(page, clubId);
  await expect(field.inviteLink(page)).toHaveValue(INVITE_LINK_URI_PATTERN);
  const oldInviteLinkUri = await field.inviteLink(page).inputValue();
  const oldInviteLinkPath = new URL(oldInviteLinkUri).pathname;
  await openInvitePage(guestPage, oldInviteLinkPath, API_CLUB_NAME);

  await field.button(page, SECTION.JOIN_SETTING, TEXT.INVITE_LINK_REISSUE).click();
  const alert = await expectAlert(page, ALERT.INVITE_LINK_REISSUE);
  const reissued = await confirmAlert(
    page,
    alert,
    ALERT.INVITE_LINK_REISSUE.confirm,
    'POST',
    API_PATH.INVITE_LINK_REISSUE(clubId)
  );
  const { inviteLinkToken } = ((await reissued.json()) as { data: { inviteLinkToken: string } }).data;
  await expect(toast(page, TEXT.INVITE_LINK_REISSUED)).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(field.inviteLink(page)).toHaveValue(new RegExp(`${ROUTE.INVITE(inviteLinkToken)}$`));
  await expect(field.inviteLink(page)).not.toHaveValue(oldInviteLinkUri);

  await guestPage.goto(oldInviteLinkPath);
  await expect(guestPage.getByRole('heading', { name: TEXT.LINK_CHANGED, level: 1 })).toBeVisible();
  await openInvitePage(guestPage, ROUTE.INVITE(inviteLinkToken), API_CLUB_NAME);
});

test('채팅을 끄면 확인하고 오픈채팅 칸이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await updateChatEnabledByApi(apiPage, leader, clubId, true);
  const writeList = recordClubWrites(page);
  const chatWrite = `PUT ${API_PATH.CHAT_ENABLED(clubId)}`;

  await openClubSetting(page, clubId);
  await expect(field.chat(page)).toBeChecked();
  await expect(field.openChatUri(page)).toHaveCount(0);
  await field.chat(page).click();
  await goBackFromAlert(await expectAlert(page, ALERT.CHAT_OFF));
  await expect(field.chat(page)).toBeChecked();
  await expect(field.openChatUri(page)).toHaveCount(0);

  await field.chat(page).click();
  const alert = await expectAlert(page, ALERT.CHAT_OFF);
  await confirmAlert(page, alert, ALERT.CHAT_OFF.confirm, 'PUT', API_PATH.CHAT_ENABLED(clubId));
  await expect(toast(page, TEXT.CHAT_OFF)).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(field.chat(page)).not.toBeChecked();
  await expect(field.openChatUri(page)).toBeVisible();
  expect(writeList, '[돌아가기] 는 요청을 보내지 않았다').toEqual([chatWrite]);

  const turnedOn = await submitAndReadResponse(page, 'PUT', API_PATH.CHAT_ENABLED(clubId), () =>
    field.chat(page).click()
  );
  expect(turnedOn.status(), '채팅 켜기 응답').toBe(200);
  await expect(toast(page, TEXT.CHAT_ON)).toBeVisible();
  await expect(page.getByRole('alertdialog'), '켤 때는 확인하지 않는다').toHaveCount(0);
  await expect(field.chat(page)).toBeChecked();
  await expect(field.openChatUri(page)).toHaveCount(0);
});

test('정기 일정을 바꾸고 끝낸다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const clubId = await registerRegularClubByApi(await openOtherPage(), leader, {
    clubName: '일정을 바꿀 모임',
    meetingMethod: 'OFFLINE',
    ...WEDNESDAY_SCHEDULE,
    defaultPlace: PLACE,
  });
  const section = settingSection(page, SECTION.REGULAR_SCHEDULE);
  const change = field.button(page, SECTION.REGULAR_SCHEDULE, TEXT.CHANGE);
  const combobox = (name: string) => section.getByRole('combobox', { name, exact: true });
  const nextDtLine = section.getByText(/^다음 날짜 /);

  const { regularSchedule } = await openClubSetting(page, clubId);
  expect(regularSchedule?.nextDtList, '저장된 규칙의 다음 날짜').toHaveLength(3);
  await expect(section.getByText(`${TEXT.WEDNESDAY_SCHEDULE_RANGE} · ${PLACE}`, { exact: true })).toBeVisible();
  await change.click();
  await expect(section.getByRole('radio', { name: TEXT.WEEKLY, exact: true })).toBeChecked();
  await expect(section.getByRole('radio', { name: TEXT.NO_REGULAR_SCHEDULE, exact: true })).toHaveCount(0);
  await expect(combobox(TEXT.DAY_OF_WEEK)).toHaveText('수요일');
  await expect(combobox(TEXT.START_TM)).toHaveText('오후 7:30');
  await expect(combobox(TEXT.END_TM)).toHaveText('오후 9:30');
  await expect(nextDtLine, '규칙을 그대로 두면 저장된 날짜다').toHaveText(toNextDtLine(regularSchedule!.nextDtList));

  const friday = String.raw`\d{1,2}월 \d{1,2}일 \(금\)`;
  const fridayLine = new RegExp(`^다음 날짜 ${friday} · ${friday} · ${friday}$`);
  await chooseOption(page, combobox(TEXT.DAY_OF_WEEK), '금요일');
  await chooseOption(page, combobox(TEXT.START_TM), '오후 8:00');
  await expect(nextDtLine).toHaveText(fridayLine);
  const updated = await submitAndReadResponse(page, 'PUT', API_PATH.REGULAR_SCHEDULE(clubId), () =>
    field.button(page, SECTION.REGULAR_SCHEDULE, TEXT.SAVE).click()
  );
  expect(updated.status(), '정기 일정 저장 응답').toBe(200);
  await expect(toast(page, TEXT.SAVED)).toBeVisible();
  await expect(section.getByText(`${TEXT.FRIDAY_SCHEDULE_RANGE} · ${PLACE}`, { exact: true })).toBeVisible();

  await change.click();
  await expect(nextDtLine).toHaveText(fridayLine);
  await field.button(page, SECTION.REGULAR_SCHEDULE, TEXT.CANCEL).click();
  await expect(nextDtLine).toHaveCount(0);

  await field.button(page, SECTION.REGULAR_SCHEDULE, TEXT.REGULAR_SCHEDULE_DELETE).click();
  const alert = await expectAlert(page, ALERT.REGULAR_SCHEDULE_DELETE);
  await confirmAlert(
    page,
    alert,
    ALERT.REGULAR_SCHEDULE_DELETE.confirm,
    'DELETE',
    API_PATH.REGULAR_SCHEDULE(clubId)
  );
  await expect(toast(page, TEXT.REGULAR_SCHEDULE_DELETED)).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(section.getByText(TEXT.NO_REGULAR_SCHEDULE, { exact: true })).toBeVisible();
  await expect(section.getByRole('button')).toHaveText([TEXT.CHANGE]);

  await openClubSetting(page, clubId);
  await expect(section.getByText(TEXT.NO_REGULAR_SCHEDULE, { exact: true })).toBeVisible();
});

test('커버 이미지를 바꾸면 모든 자리에 같게 보인다', async ({ page, openOtherPage }, testInfo) => {
  const clubName = '커버를 바꿀 모임';
  const { leader, apiPage, clubId } = await preparePublicClub(page, openOtherPage, testInfo, { clubName });
  const inviteLinkToken = await readInviteLinkTokenByApi(apiPage, leader, clubId);
  const guestPage = await openOtherPage();
  const expectCoverForGuest = async (defaultImageId: number) => {
    await openClubIntroduction(guestPage, clubId, clubName);
    await expectCover(guestPage, defaultImageId);
    await openInvitePage(guestPage, ROUTE.INVITE(inviteLinkToken), clubName);
    await expectCover(guestPage, defaultImageId);
  };

  await openClubHome(page, clubId, clubName);
  await expectCover(page, 1);
  await expectCoverForGuest(1);

  await openClubSetting(page, clubId);
  await field.button(page, SECTION.BASIC_INFO, TEXT.COVER_IMAGE_CHANGE).click();
  await chooseDefaultCover(page, clubId, 3);
  await openClubHome(page, clubId, clubName);
  await expectCover(page, 3);
  await expectCoverForGuest(3);

  await page
    .getByRole('main')
    .getByRole('button', { name: TEXT.COVER_IMAGE_CHANGE_IN_HOME, exact: true })
    .click();
  await chooseDefaultCover(page, clubId, 5);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.CLUB_HOME(clubId));
  await expectCover(page, 5);
  await expectCoverForGuest(5);
});

test('모임을 끝내면 끝난 모임이 된다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const { meetingId } = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 3,
    bookTitle: '끝나지 않은 회차의 책',
  });
  const danger = settingSection(page, SECTION.DANGER);
  const clubClose = field.button(page, SECTION.DANGER, TEXT.CLUB_CLOSE);

  await openClubSetting(page, clubId);
  await expect(clubClose).toBeDisabled();
  await expect(danger.getByText(TEXT.MEETING_NOT_ENDED, { exact: true })).toBeVisible();

  await cancelMeetingByApi(apiPage, leader, clubId, meetingId);
  await openClubSetting(page, clubId);
  await expect(clubClose).toBeEnabled();
  await expect(danger.getByText(TEXT.MEETING_NOT_ENDED, { exact: true })).toHaveCount(0);
  await clubClose.click();
  const alert = await expectAlert(page, ALERT.CLOSE);
  await confirmAlert(page, alert, ALERT.CLOSE.confirm, 'POST', API_PATH.CLUB_CLOSE(clubId));
  await expect(toast(page, TEXT.CLUB_CLOSED)).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.CLUB_HOME(clubId));
  await expect(page.getByRole('main').getByText(TEXT.CLOSED_CLUB_TITLE, { exact: true })).toBeVisible();
});

test('모임을 삭제하면 홈으로 간다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const clubNameWithParticleList = [
    ['Book Club', 'Book Club을(를)'],
    ['책 읽는 모임', '책 읽는 모임을'],
    ['수요일 밤 책수다', '수요일 밤 책수다를'],
  ] as const;
  const clubIdList: number[] = [];
  for (const [clubName] of clubNameWithParticleList) {
    clubIdList.push(await registerPublicClubByApi(apiPage, leader, { clubName, region: null }));
  }
  const myClubLink = (clubName: string) =>
    page.getByRole('main').getByRole('tabpanel').getByRole('link', { name: new RegExp(clubName) });

  const main = await openMyClubs(page);
  for (const [clubName] of clubNameWithParticleList) await expect(myClubLink(clubName)).toBeVisible();

  const clubDelete = field.button(page, SECTION.DANGER, TEXT.CLUB_DELETE);
  for (const [index, [, clubNameWithParticle]] of clubNameWithParticleList.entries()) {
    await openClubSetting(page, clubIdList[index]);
    await clubDelete.click();
    await goBackFromAlert(await expectAlert(page, ALERT.DELETE(clubNameWithParticle)));
  }

  const [deletedClubName, deletedClubNameWithParticle] = clubNameWithParticleList[2];
  const deleteAlertText = ALERT.DELETE(deletedClubNameWithParticle);
  await clubDelete.click();
  const alert = await expectAlert(page, deleteAlertText);
  await confirmAlert(page, alert, deleteAlertText.confirm, 'DELETE', API_PATH.CLUB(clubIdList[2]));
  await expect(toast(page, TEXT.CLUB_DELETED)).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.HOME);

  await openMyClubs(page);
  await expect(main.getByRole('tab', { name: TEXT.PARTICIPATING_TAB(2), exact: true })).toBeVisible();
  await expect(myClubLink(clubNameWithParticleList[0][0])).toBeVisible();
  await expect(myClubLink(clubNameWithParticleList[1][0])).toBeVisible();
  await expect(myClubLink(deletedClubName)).toHaveCount(0);
});

test('모임에서 나가면 내 모임으로 간다', async ({ page, openOtherPage }, testInfo) => {
  const clubName = '나갈 모임';
  const setup = await preparePublicClub(await openOtherPage(), openOtherPage, testInfo, { clubName });
  const { clubId } = setup;
  await joinAsSubLeader(page, testInfo, setup, HANEUL);
  const memberPage = await openOtherPage();
  await joinThroughScreenSession(memberPage, testInfo, setup, BADA);

  const leaveThroughAlert = async (leavingPage: Page, openAlert: () => Promise<void>) => {
    await openAlert();
    await goBackFromAlert(await expectAlert(leavingPage, ALERT.LEAVE));
    await openAlert();
    const alert = await expectAlert(leavingPage, ALERT.LEAVE);
    await confirmAlert(leavingPage, alert, ALERT.LEAVE.confirm, 'DELETE', API_PATH.MY_CLUB_MEMBER(clubId));
    await expect(toast(leavingPage, TEXT.CLUB_LEFT)).toBeVisible();
    await expect(leavingPage).toHaveURL((url) => url.pathname === ROUTE.MY_CLUBS);
    const main = leavingPage.getByRole('main');
    await expect(main.getByRole('tab', { name: TEXT.PARTICIPATING_TAB(0), exact: true })).toBeVisible();
    await expect(main.getByRole('link', { name: new RegExp(clubName) })).toHaveCount(0);
  };

  await openClubSetting(page, clubId);
  await leaveThroughAlert(page, () => field.button(page, SECTION.DANGER, TEXT.CLUB_LEAVE).click());

  await openClubHome(memberPage, clubId, clubName);
  await leaveThroughAlert(memberPage, async () => {
    await clubMenuButton(memberPage).click();
    await memberPage.getByRole('menuitem', { name: TEXT.CLUB_LEAVE, exact: true }).click();
  });
});

test('알럿 처리 실패 시 알럿이 남는다', async ({ page, openOtherPage }, testInfo) => {
  const setup = await preparePublicClub(page, openOtherPage, testInfo, {
    clubName: '수요일 밤 책수다',
    regularSchedule: WEDNESDAY_SCHEDULE,
  });
  const { leader, apiPage, clubId } = setup;
  await updateChatEnabledByApi(apiPage, leader, clubId, true);
  const subLeaderPage = await openOtherPage();
  await joinAsSubLeader(subLeaderPage, testInfo, setup, HANEUL);

  const failureList: readonly {
    settingPage: Page;
    alertText: AlertText;
    opener: Locator;
    method: string;
    path: string;
  }[] = [
    {
      settingPage: page,
      alertText: ALERT.DELETE('수요일 밤 책수다를'),
      opener: field.button(page, SECTION.DANGER, TEXT.CLUB_DELETE),
      method: 'DELETE',
      path: API_PATH.CLUB(clubId),
    },
    {
      settingPage: page,
      alertText: ALERT.PRIVATE(0),
      opener: field.visibility(page, TEXT.PRIVATE),
      method: 'PUT',
      path: API_PATH.VISIBILITY(clubId),
    },
    {
      settingPage: page,
      alertText: ALERT.CLOSE,
      opener: field.button(page, SECTION.DANGER, TEXT.CLUB_CLOSE),
      method: 'POST',
      path: API_PATH.CLUB_CLOSE(clubId),
    },
    {
      settingPage: page,
      alertText: ALERT.INVITE_LINK_REISSUE,
      opener: field.button(page, SECTION.JOIN_SETTING, TEXT.INVITE_LINK_REISSUE),
      method: 'POST',
      path: API_PATH.INVITE_LINK_REISSUE(clubId),
    },
    {
      settingPage: page,
      alertText: ALERT.CHAT_OFF,
      opener: field.chat(page),
      method: 'PUT',
      path: API_PATH.CHAT_ENABLED(clubId),
    },
    {
      settingPage: page,
      alertText: ALERT.REGULAR_SCHEDULE_DELETE,
      opener: field.button(page, SECTION.REGULAR_SCHEDULE, TEXT.REGULAR_SCHEDULE_DELETE),
      method: 'DELETE',
      path: API_PATH.REGULAR_SCHEDULE(clubId),
    },
    {
      settingPage: subLeaderPage,
      alertText: ALERT.LEAVE,
      opener: field.button(subLeaderPage, SECTION.DANGER, TEXT.CLUB_LEAVE),
      method: 'DELETE',
      path: API_PATH.MY_CLUB_MEMBER(clubId),
    },
  ];

  await openClubSetting(page, clubId);
  await openClubSetting(subLeaderPage, clubId);
  for (const { settingPage, alertText, opener, method, path } of failureList) {
    await test.step(alertText.title, async () => {
      // 실서버로는 만들 수 없는 실패라 그 알럿의 요청 하나에만 주입한다
      const isPath = (url: URL) => url.pathname === path;
      await settingPage.route(isPath, (route) =>
        route.request().method() === method
          ? route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } })
          : route.fallback()
      );
      await opener.click();
      const alert = await expectAlert(settingPage, alertText);
      const confirm = alert.getByRole('button', { name: alertText.confirm, exact: true });
      const failed = await submitAndReadResponse(settingPage, method, path, () => confirm.click());
      expect(failed.status(), `${alertText.confirm} 응답`).toBe(500);
      await expect(toast(settingPage, TEXT.REQ_FAILED)).toBeVisible();
      await expect(alert).toBeVisible();
      await expect(confirm, '다시 누를 수 있다').toBeEnabled();
      await goBackFromAlert(alert);
      await expect(settingPage).toHaveURL((url) => url.pathname === ROUTE.CLUB_SETTING(clubId));
      await expect(toast(settingPage, TEXT.REQ_FAILED)).toHaveCount(0, { timeout: TOAST_GONE_TIMEOUT_MS });
      await settingPage.unroute(isPath);
    });
  }
});

test('모임 설정은 로그인 뒤 열리고 만료 뒤 새로고침으로 복구된다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(await openOtherPage(), leader, 1);
  const settingPath = ROUTE.CLUB_SETTING(clubId);
  await page.context().clearCookies();

  await page.goto(settingPath);
  await expect(page).toHaveURL(
    (url) => url.pathname === ROUTE.LOGIN && url.searchParams.get('returnTo') === settingPath
  );
  await waitForHydration(page);
  const login = await submitLogin(page, leader.account);
  expect(login.status(), '로그인 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === settingPath);
  await expect(settingSection(page, SECTION.DANGER)).toBeVisible();

  await waitForAccessExpired(page, testInfo, login);
  let refreshCount = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === API_PATH.REFRESH) refreshCount += 1;
  });
  await page.reload();
  await expect(settingSection(page, SECTION.DANGER)).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === settingPath);
  await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.CLUB_NAME)).toHaveValue(API_CLUB_NAME);
  expect(refreshCount).toBe(1);
});

test('소개가 비면 공개로 바꿀 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(await openOtherPage(), leader, 1);
  const basicInfo = settingSection(page, SECTION.BASIC_INFO);

  await openClubSetting(page, clubId);
  await expect(field.visibility(page, TEXT.PRIVATE)).toBeChecked();
  await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.INTRODUCTION)).toHaveValue('');
  const rejected = await submitAndReadResponse(page, 'PUT', API_PATH.VISIBILITY(clubId), () =>
    field.visibility(page, TEXT.PUBLIC).click()
  );
  expect(rejected.status(), '소개가 빈 모임의 공개로 바꾸기 응답').toBe(400);
  expect(((await rejected.json()) as { code: string }).code).toBe(FIELD_INVALID_CODE);
  await expect(basicInfo.getByText(TEXT.INTRODUCTION_REQUIRED, { exact: true })).toBeVisible();
  await expect(basicInfo.getByText(TEXT.REGION_REQUIRED, { exact: true })).toBeVisible();
  await expect(field.visibility(page, TEXT.PRIVATE)).toBeChecked();
  await expect(field.visibility(page, TEXT.PUBLIC)).not.toBeChecked();

  await field.textbox(page, SECTION.BASIC_INFO, TEXT.INTRODUCTION).fill(CLUB_INTRODUCTION);
  await chooseFirstRegion(page, basicInfo);
  const rejectedBeforeSave = await submitAndReadResponse(page, 'PUT', API_PATH.VISIBILITY(clubId), () =>
    field.visibility(page, TEXT.PUBLIC).click()
  );
  expect(rejectedBeforeSave.status(), '저장하지 않고 다시 공개로 바꾸기 응답').toBe(400);
  await expect(
    settingSection(page, SECTION.VISIBILITY).getByText(TEXT.SAVE_BEFORE_PUBLIC, { exact: true })
  ).toBeVisible();
  await expect(field.visibility(page, TEXT.PRIVATE)).toBeChecked();

  const saved = await submitAndReadResponse(page, 'PUT', API_PATH.BASIC_INFO(clubId), () =>
    field.button(page, SECTION.BASIC_INFO, TEXT.SAVE).click()
  );
  expect(saved.status(), '기본 정보 저장 응답').toBe(200);
  await expect(toast(page, TEXT.SAVED)).toBeVisible();
  const published = await submitAndReadResponse(page, 'PUT', API_PATH.VISIBILITY(clubId), () =>
    field.visibility(page, TEXT.PUBLIC).click()
  );
  expect(published.status(), '공개로 바꾸기 응답').toBe(200);
  await expect(field.visibility(page, TEXT.PUBLIC)).toBeChecked();
  await expect(field.joinApproval(page)).toBeChecked();
  await expect(field.joinApproval(page)).toBeDisabled();
});

test('저장과 모집 토스트가 보이고 정원이 차면 다시 열 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await preparePublicClub(page, openOtherPage, testInfo, {
    clubName: '정원이 찰 모임',
    maxMemberCount: 2,
  });
  const recruitClose = field.button(page, SECTION.VISIBILITY, TEXT.RECRUIT_CLOSE);
  const recruitReopen = field.button(page, SECTION.VISIBILITY, TEXT.RECRUIT_REOPEN);
  const fullGuide = settingSection(page, SECTION.VISIBILITY).getByText(TEXT.CLUB_MEMBER_COUNT_EXCEEDED, { exact: true });

  await openClubSetting(page, clubId);
  await field.textbox(page, SECTION.BASIC_INFO, TEXT.CLUB_NAME).fill('이름 바꾼 정원 모임');
  const saved = await submitAndReadResponse(page, 'PUT', API_PATH.BASIC_INFO(clubId), () =>
    field.button(page, SECTION.BASIC_INFO, TEXT.SAVE).click()
  );
  expect(saved.status(), '기본 정보 저장 응답').toBe(200);
  await expect(toast(page, TEXT.SAVED)).toBeVisible();

  const closed = await submitAndReadResponse(page, 'PUT', API_PATH.RECRUIT(clubId), () => recruitClose.click());
  expect(closed.status(), '모집 닫기 응답').toBe(200);
  await expect(toast(page, TEXT.RECRUIT_CLOSED)).toBeVisible();
  const reopened = await submitAndReadResponse(page, 'PUT', API_PATH.RECRUIT(clubId), () => recruitReopen.click());
  expect(reopened.status(), '모집 다시 열기 응답').toBe(200);
  await expect(toast(page, TEXT.RECRUIT_REOPENED)).toBeVisible();
  await expect(recruitClose).toBeEnabled();
  await expect(fullGuide).toHaveCount(0);

  const [member] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [HANEUL]);
  await joinClubByInviteCodeByApi(apiPage, leader, member, clubId);
  await openClubSetting(page, clubId);
  await expect(recruitReopen).toBeDisabled();
  await expect(fullGuide).toBeVisible();
  await expect(recruitClose).toHaveCount(0);
});

test('끝난 모임의 설정은 읽기 전용이다', async ({ page, openOtherPage }, testInfo) => {
  const setup = await preparePublicClub(page, openOtherPage, testInfo, {
    clubName: '읽기 전용 모임',
    joinQuestion: JOIN_QUESTION,
    openChatUri: OPEN_CHAT_URI,
    regularSchedule: WEDNESDAY_SCHEDULE,
  });
  const { leader, apiPage, clubId } = setup;
  const subLeaderPage = await openOtherPage();
  await joinAsSubLeader(subLeaderPage, testInfo, setup, HANEUL);
  const main = page.getByRole('main');

  await openClubSetting(page, clubId);
  await expect(field.textbox(page, SECTION.BASIC_INFO, TEXT.CLUB_NAME)).toBeEditable();
  await closeClubByApi(apiPage, leader, clubId);

  const expectReadOnly = async (
    settingPage: Page,
    { radioCount, switchCount }: { radioCount: number; switchCount: number }
  ) => {
    const settingMain = settingPage.getByRole('main');
    for (const [section, name] of [
      [SECTION.BASIC_INFO, TEXT.CLUB_NAME],
      [SECTION.BASIC_INFO, TEXT.INTRODUCTION],
      [SECTION.BASIC_INFO, TEXT.MAX_MEMBER_COUNT],
      [SECTION.CHAT, TEXT.OPEN_CHAT_URI],
      [SECTION.JOIN_SETTING, TEXT.JOIN_QUESTION],
    ] as const) {
      await expect(field.textbox(settingPage, section, name), name).toBeDisabled();
    }
    await expect(field.inviteLink(settingPage)).toHaveValue(INVITE_LINK_URI_PATTERN);
    await expect(field.inviteLink(settingPage)).not.toBeEditable();
    for (const [role, count] of [
      ['radio', radioCount],
      ['switch', switchCount],
      ['combobox', 2],
    ] as const) {
      const controlList = settingMain.getByRole(role);
      await expect(controlList, `${role} 의 수`).toHaveCount(count);
      for (const control of await controlList.all()) await expect(control).toBeDisabled();
    }
  };

  await openClubSetting(page, clubId);
  await expect(sectionHeadings(page)).toHaveText([...LEADER_SECTION_LIST]);
  await expectReadOnly(page, { radioCount: 5, switchCount: 2 });
  await expect(
    settingSection(page, SECTION.REGULAR_SCHEDULE).getByText(TEXT.WEDNESDAY_SCHEDULE_RANGE, { exact: true })
  ).toBeVisible();
  await expect(
    settingSection(page, SECTION.JOIN_SETTING).getByText(TEXT.UNUSED_INVITE_CODE_COUNT(1), { exact: true })
  ).toBeVisible();
  // 누를 수 있는 것을 모두 세므로 바꾸는 버튼이 하나라도 남으면 실패한다
  await expect(main.getByRole('button')).toHaveText([TEXT.INVITE_CODE_MANAGE, TEXT.CLUB_DELETE]);
  await expect(settingSection(page, SECTION.DANGER).getByRole('button')).toHaveText([TEXT.CLUB_DELETE]);
  await expect(settingSection(page, SECTION.DANGER).getByRole('link')).toHaveCount(0);

  await field.button(page, SECTION.JOIN_SETTING, TEXT.INVITE_CODE_MANAGE).click();
  const dialog = inviteCodeManageDialog(page);
  await expect(dialog.getByText(INVITE_CODE_PATTERN)).toBeVisible();
  await expect(dialog.getByRole('button', { name: /복사$|취소$|코드 만들기/ })).toHaveCount(0);

  await openClubSetting(subLeaderPage, clubId);
  await expect(sectionHeadings(subLeaderPage)).toHaveText(
    LEADER_SECTION_LIST.filter((title) => title !== SECTION.VISIBILITY)
  );
  await expectReadOnly(subLeaderPage, { radioCount: 3, switchCount: 1 });
  // 글자가 없는 첫 버튼은 모임 머리의 ··· 다
  await expect(clubMenuButton(subLeaderPage)).toBeVisible();
  await expect(subLeaderPage.getByRole('main').getByRole('button')).toHaveText([
    '',
    TEXT.INVITE_CODE_MANAGE,
    TEXT.CLUB_LEAVE,
  ]);
  await expect(settingSection(subLeaderPage, SECTION.DANGER).getByRole('button')).toHaveText([TEXT.CLUB_LEAVE]);
});

test('끝난 모임의 모임 홈과 내 모임 탭', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const main = page.getByRole('main');
  const managerActionList = [
    main.getByRole('button', { name: TEXT.INVITE, exact: true }),
    main.getByRole('link', { name: TEXT.MEETING_REGISTER, exact: true }),
    main.getByRole('button', { name: TEXT.COVER_IMAGE_CHANGE_IN_HOME, exact: true }),
  ];

  await openClubHome(page, clubId, API_CLUB_NAME);
  await expect(headerBadges(page)).toHaveText([TEXT.PRIVATE, TEXT.REGULAR_CLUB]);
  for (const action of managerActionList) await expect(action).toBeVisible();

  await closeClubByApi(apiPage, leader, clubId);
  const closeDt = getKstNow().slice(0, 10);
  await openClubHome(page, clubId, API_CLUB_NAME);
  await expect(headerBadges(page)).toHaveText([TEXT.PRIVATE, TEXT.CLOSED_CLUB]);
  await expect(main.getByText(TEXT.CLOSED_CLUB_TITLE, { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.CLOSED_CLUB_GUIDE(closeDt), { exact: true })).toBeVisible();
  for (const action of managerActionList) await expect(action).toHaveCount(0);

  await openMyClubs(page);
  await expect(main.getByText(TEXT.PARTICIPATING_CLUB_COUNT(0), { exact: true })).toBeVisible();
  await expect(main.getByRole('tab', { name: TEXT.PARTICIPATING_TAB(0), exact: true })).toBeVisible();
  await main.getByRole('tab', { name: TEXT.CLOSED_TAB(1), exact: true }).click();
  await expect(
    main.getByRole('tabpanel').getByRole('link', { name: new RegExp(API_CLUB_NAME) })
  ).toHaveAttribute('href', ROUTE.CLUB_HOME(clubId));
});

test('모임 머리에 일정과 정원과 모임장이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const scheduledClubName = '일정이 있는 모임';
  const scheduledClubId = await registerRegularClubByApi(apiPage, leader, {
    clubName: scheduledClubName,
    meetingMethod: 'OFFLINE',
    ...WEDNESDAY_SCHEDULE,
    defaultPlace: PLACE,
  });
  const [unscheduledClubId] = await registerClubsByApi(apiPage, leader, 1);
  const [oneTimeClubId] = await registerClubsByApi(apiPage, leader, 1, 'ONE_TIME');
  const memberCountAndLeader = TEXT.MEMBER_COUNT_AND_LEADER(1, DEFAULT_MAX_MEMBER_COUNT, LEADER_NICKNAME);
  const expectHeader = async (clubTypeText: string, infoText: string) => {
    await expect(headerBadges(page)).toHaveText([TEXT.PRIVATE, clubTypeText]);
    await expect(page.getByRole('main').getByText(infoText, { exact: true })).toBeVisible();
  };

  await openClubHome(page, scheduledClubId, scheduledClubName);
  await expectHeader(TEXT.REGULAR_CLUB, `${TEXT.WEDNESDAY_SCHEDULE} · ${memberCountAndLeader}`);
  await openClubSetting(page, scheduledClubId);
  await expectHeader(TEXT.REGULAR_CLUB, `${TEXT.WEDNESDAY_SCHEDULE} · ${memberCountAndLeader}`);

  await openClubHome(page, unscheduledClubId, API_CLUB_NAME);
  await expectHeader(TEXT.REGULAR_CLUB, memberCountAndLeader);
  await openClubHome(page, oneTimeClubId, API_CLUB_NAME);
  await expectHeader(TEXT.ONE_TIME_CLUB, memberCountAndLeader);
});

test('··· 메뉴와 끝난 모임의 모임원 메뉴', async ({ page, openOtherPage }, testInfo) => {
  const clubName = '메뉴 확인 모임';
  const setup = await preparePublicClub(page, openOtherPage, testInfo, { clubName });
  const { leader, apiPage, clubId } = setup;
  const subLeaderPage = await openOtherPage();
  await joinAsSubLeader(subLeaderPage, testInfo, setup, HANEUL);
  const memberPage = await openOtherPage();
  await joinThroughScreenSession(memberPage, testInfo, setup, BADA);
  const expectMenu = async (menuPage: Page, opener: Locator, itemNameList: readonly string[]) => {
    await opener.click();
    const menu = menuPage.getByRole('menu');
    await expect(menu.getByRole('menuitem')).toHaveText([...itemNameList]);
    await menuPage.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  };
  const expectClubMenus = async () => {
    for (const menuPage of [subLeaderPage, memberPage]) {
      await openClubHome(menuPage, clubId, clubName);
      await expectMenu(menuPage, clubMenuButton(menuPage), [TEXT.CLUB_LEAVE]);
    }
    await openClubHome(page, clubId, clubName);
    await expect(clubTabs(page).filter({ hasText: TEXT.SETTING_TAB }), '모임장으로 본 화면이다').toBeVisible();
    await expect(clubMenuButton(page), '모임장에게는 ··· 버튼이 없다').toHaveCount(0);
  };

  await expectClubMenus();
  await openClubMembers(subLeaderPage, clubId, 3);
  await expect(memberMenuButtons(subLeaderPage), '끝나기 전에는 모임원 줄에 메뉴가 있다').toHaveCount(1);

  await closeClubByApi(apiPage, leader, clubId);
  await expectClubMenus();
  await openClubMembers(page, clubId, 3);
  await expect(headerBadges(page)).toHaveText([TEXT.PUBLIC, TEXT.CLOSED_CLUB]);
  await expect(memberMenuButtons(page)).toHaveCount(2);
  for (const opener of await memberMenuButtons(page).all()) await expectMenu(page, opener, [TEXT.TRANSFER_LEADER]);

  await openClubMembers(subLeaderPage, clubId, 3);
  await expect(headerBadges(subLeaderPage)).toHaveText([TEXT.PUBLIC, TEXT.CLOSED_CLUB]);
  await expect(memberMenuButtons(subLeaderPage)).toHaveCount(0);
});

test('신청 질문과 오픈채팅 링크를 칸 옆 저장으로 바꾼다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await preparePublicClub(page, openOtherPage, testInfo, { clubName: '칸 옆 저장 모임' });
  const joinQuestion = field.textbox(page, SECTION.JOIN_SETTING, TEXT.JOIN_QUESTION);
  const joinQuestionSave = field.button(page, SECTION.JOIN_SETTING, TEXT.SAVE);
  const openChatUri = field.openChatUri(page);
  const openChatUriSave = field.button(page, SECTION.CHAT, TEXT.SAVE);

  await openClubSetting(page, clubId);
  for (const [input, save, value, path] of [
    [joinQuestion, joinQuestionSave, JOIN_QUESTION, API_PATH.JOIN_SETTING(clubId)],
    [openChatUri, openChatUriSave, OPEN_CHAT_URI, API_PATH.OPEN_CHAT_URI(clubId)],
  ] as const) {
    await expect(input).toHaveValue('');
    await expect(save, '바꾸기 전에는 비활성이다').toBeDisabled();
    await input.fill(value);
    await expect(save).toBeEnabled();
    await input.fill('');
    await expect(save, '처음 값으로 되돌리면 비활성이다').toBeDisabled();
    await input.fill(value);
    const saved = await submitAndReadResponse(page, 'PUT', path, () => save.click());
    expect(saved.status(), '칸 옆 저장 응답').toBe(200);
    await expect(toast(page, TEXT.SAVED)).toBeVisible();
    await expect(save, '저장한 값이 새 기준이 된다').toBeDisabled();
    await expect(toast(page, TEXT.SAVED)).toHaveCount(0, { timeout: TOAST_GONE_TIMEOUT_MS });
  }

  await openClubSetting(page, clubId);
  await expect(joinQuestion).toHaveValue(JOIN_QUESTION);
  await expect(openChatUri).toHaveValue(OPEN_CHAT_URI);

  await openChatUri.fill('https://example.com/o/sE2eSetting');
  await openChatUriSave.click();
  await expect(
    settingSection(page, SECTION.CHAT).getByText(TEXT.OPEN_CHAT_URI_INVALID, { exact: true })
  ).toBeVisible();
  await openClubSetting(page, clubId);
  await expect(openChatUri, '맞지 않은 링크는 저장되지 않는다').toHaveValue(OPEN_CHAT_URI);
});

test('끝난 모임은 홈의 내 모임에 보이지 않는다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [openClubId, closedClubId] = await registerClubsByApi(apiPage, leader, 2);
  const myClubSection = (count: number) =>
    page.getByRole('main').getByRole('region', { name: TEXT.HOME_MY_CLUB(count), exact: true });
  const clubLink = (count: number, clubId: number) =>
    myClubSection(count).getByRole('listitem').locator(`a[href="${ROUTE.CLUB_HOME(clubId)}"]`);

  await openHome(page);
  await expect(myClubSection(2).getByRole('listitem')).toHaveCount(2);
  await expect(clubLink(2, closedClubId), '끝나기 전에는 홈에 보인다').toBeVisible();

  await closeClubByApi(apiPage, leader, closedClubId);
  await openHome(page);
  await expect(myClubSection(1).getByRole('listitem')).toHaveCount(1);
  await expect(clubLink(1, openClubId)).toBeVisible();

  await closeClubByApi(apiPage, leader, openClubId);
  const main = await openHome(page);
  await expect(main.getByRole('heading', { name: TEXT.HOME_EMPTY, level: 2 })).toBeVisible();
  await expect(main.getByRole('region', { name: /^내 모임/ })).toHaveCount(0);
});

test('열어 둔 화면에서 끝난 모임을 안내한다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const memberList = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [HANEUL]);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, memberList);
  const menuItems = page.getByRole('menu').getByRole('menuitem');

  await openClubMembers(page, clubId, 2);
  await expect(headerBadges(page)).toHaveText([TEXT.PRIVATE, TEXT.REGULAR_CLUB]);
  await blockWindowFocusRefetch(page);
  await closeClubByApi(apiPage, leader, clubId);

  await memberMenuButtons(page).click();
  await expect(menuItems, '화면은 아직 끝나기 전의 메뉴를 보인다').toHaveText([
    TEXT.ASSIGN_SUB_LEADER,
    TEXT.TRANSFER_LEADER,
    TEXT.REMOVE_MEMBER,
  ]);
  const rejected = await submitAndReadResponse(page, 'PUT', CLUB_MEMBER_ROLE_PATH_PATTERN, () =>
    menuItems.filter({ hasText: TEXT.ASSIGN_SUB_LEADER }).click()
  );
  expect(rejected.status(), '끝난 모임의 역할 변경 응답').toBe(409);
  expect(((await rejected.json()) as { code: string }).code).toBe(CLUB_CLOSED_CODE);
  await expect(toast(page, TEXT.CLOSED_CLUB_TITLE)).toBeVisible();

  await expect(headerBadges(page)).toHaveText([TEXT.PRIVATE, TEXT.CLOSED_CLUB]);
  await memberMenuButtons(page).click();
  await expect(menuItems).toHaveText([TEXT.TRANSFER_LEADER]);
});
