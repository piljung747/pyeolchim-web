import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { markPartUnjudged } from './helpers/annotation';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import {
  CLUB_INTRODUCTION,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { closeClubByApi } from './helpers/club-setting';
import { waitForHydration } from './helpers/hydration';
import { isPostMatching, signupOtherUserThroughScreen, test } from './helpers/invite';
import {
  JOIN_ANSWER,
  JOIN_QUESTION,
  joinClubByInviteCodeByApi,
  joinRequestBox,
  joinRequestCancelAlert,
  joinRequestDialog,
  openClubIntroduction,
  processOnlyJoinRequestByApi,
  readRegionPairByApi,
  registerJoinRequestByApi,
  registerPublicClubByApi,
  toClubTestAccount,
  type E2eRegion,
} from './helpers/join-request';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  getKstNow,
  registerMeetingByApi,
  registerMeetingWithDtmsByApi,
  toDtText,
  toMeetingDtmText,
  type RegisteredMeeting,
} from './helpers/meeting';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  getRemainingMs,
  waitForMeetingStat,
} from './helpers/rsvp';

const API_PATH = {
  INTRODUCTION: (clubId: number) => `/v1/clubs/${clubId}/introduction`,
  PUBLIC_INTRODUCTION: (clubId: number) => `/v1/clubs/public/${clubId}/introduction`,
  CLUB_MEMBERS: (clubId: number) => `/v1/clubs/${clubId}/members`,
  JOIN_REQUESTS: (clubId: number) => `/v1/clubs/${clubId}/join-requests`,
  MY_JOIN_REQUEST: (clubId: number) => `/v1/clubs/${clubId}/join-requests/me`,
  LOGIN: '/v1/auth/login',
  JOIN_REQUEST_APPROVE: /^\/v1\/clubs\/\d+\/join-requests\/\d+\/approve$/,
  JOIN_REQUEST_REJECT: /^\/v1\/clubs\/\d+\/join-requests\/\d+\/reject$/,
} as const;

const ERROR_CODE = {
  CLUB_MEMBER_REQUIRED: '200014',
  CLUB_MEMBER_COUNT_EXCEEDED: '200011',
  JOIN_REQUEST_NOT_FOUND: '200032',
} as const;

const TEXT = {
  COVER_IMAGE: '커버 이미지',
  LEADER_AND_SINCE: (nickname: string, year: number, month: number) => `모임장 ${nickname} · ${year}년 ${month}월부터`,
  INTRODUCTION: '모임 소개',
  WEDNESDAY_SCHEDULE: '매주 수요일 오후 7:30 ~ 9:30',
  MEETING_PLACE: (sigunguName: string) => `${sigunguName} · 오프라인`,
  MEMBER_INFO: (memberCount: number, maxMemberCount: number) =>
    `${memberCount}/${maxMemberCount}명 · 모임 관리자가 승인하면 참여돼요`,
  MEMBER_ONLY_PLACE: '모임원만 볼 수 있어요',
  NEXT_MEETING: '다음 모임',
  READ_BOOKS: (readBookCount: number) => `지금까지 읽은 책 ${readBookCount}권`,
  READ_BOOK_EMPTY: '아직 읽은 책이 없어요. 첫 회차를 함께해요',
  JOIN_REQUEST_BOX_TITLE: (memberCount: number, maxMemberCount: number) => `모임원 ${memberCount}/${maxMemberCount}명`,
  JOIN_REQUEST_GUIDE: '모임 관리자가 승인하면 참여돼요. 결과는 알림으로 알려 드려요.',
  SAFETY_MEETING_PLACE: '처음 만나는 자리는 공개된 장소에서 만나요.',
  SAFETY_REPORT: '불편한 일이 있으면 신고해 주세요.',
  JOIN_REQUEST: '참여 신청',
  JOIN_REQUEST_PENDING: '승인을 기다리는 중',
  JOIN_REQUEST_CANCEL: '신청 취소',
  SHARE: '공유',
  CLUB_MEMBER_COUNT_EXCEEDED: '모집이 마감됐어요',
  JOIN_REQUEST_RECENTLY_REJECTED: '이번에는 함께하기 어려워요',
  PENDING_JOIN_REQUEST_COUNT_EXCEEDED: '신청은 5개까지 할 수 있어요',
  ENDED: '끝난 모임이에요',
  SIMILAR_CLUB_SEARCH: '비슷한 모임 찾기',
  ENDED_GUIDE: '이 모임은 끝났어요. 지금까지 읽은 책은 이 화면에서 볼 수 있어요.',
  QUESTION_LABEL: (nickname: string) => `${nickname}님의 질문`,
  ANSWER_LENGTH: (length: number) => `${length} / 300`,
  SUBMIT: '신청하기',
  SUBMITTED: '신청했어요. 승인되면 알려 드릴게요',
  RECRUIT_CLOSED_JUST_NOW: '방금 모집이 마감됐어요',
  CANCEL_ALERT_DESCRIPTION: '다시 신청할 수 있어요.',
  CANCEL_ALERT_BACK: '돌아가기',
  CANCEL_ALERT_CONFIRM: '취소하기',
  CANCELLED: '신청을 취소했어요',
  MY_CLUBS: '내 모임',
  JOIN_REQUESTED_TAB: (count: number) => `신청 중 ${count}`,
  WAITING_APPROVAL: '승인 대기',
  MY_JOIN_REQUEST_DT: (dtText: string) => `${dtText} 신청 · 7일 안에 결과를 알려 드려요`,
  EMPTY_JOIN_REQUESTED: '기다리는 신청이 없어요',
  MEMBERS_TITLE: (memberCount: number, maxMemberCount: number) => `모임원 ${memberCount}/${maxMemberCount}`,
  JOIN_REQUEST_SECTION: (count: number) => `참여 신청 ${count}`,
  JOIN_REQUEST_SECTION_PATTERN: /^참여 신청 \d+$/,
  AUTO_REJECT_GUIDE: '7일 안에 처리하지 않으면 자동으로 거절돼요',
  JOIN_ANSWER_SHOW: '신청 답 보기',
  JOIN_ANSWER_HIDE: '신청 답 접기',
  JOIN_QUESTION: (joinQuestion: string) => `Q. ${joinQuestion}`,
  APPROVE: '승인',
  REJECT: '거절',
  APPROVED: (nickname: string) => `${nickname}님을 승인했어요`,
  REJECTED: (nickname: string) => `${nickname}님의 신청을 거절했어요`,
  ALREADY_PROCESSED: '이미 처리된 신청이에요',
  APPROVE_UNAVAILABLE: '모임 인원이 가득 찼어요',
  INVITE: '초대하기',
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
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
  NOTIFICATIONS: '알림',
  JOIN_REQUEST_APPROVED_NOTIFICATION: (clubName: string) => `${clubName}에 함께하게 됐어요`,
  JOIN_REQUEST_REGISTERED_NOTIFICATION: (nickname: string) => `${nickname}님이 참여를 신청했어요`,
} as const;

const WEDNESDAY_SCHEDULE = { dayOfWeek: 'WEDNESDAY', startTm: '19:30', endTm: '21:30' } as const;
const DEFAULT_MAX_MEMBER_COUNT = 20;
const MAX_PENDING_JOIN_REQUEST_COUNT = 5;
// registerClubsByApi 가 짓는 첫 모임 이름이다
const API_PRIVATE_CLUB_NAME = '이투이 모임 1';
const OPEN_CHAT_URI = 'https://open.kakao.com/o/sE2eIntroduction';
// 소개에 실리면 안 되는 회차 값이다. 다른 데 나오지 않는 글자라야 없음을 판정할 수 있다
const MEETING_PLACE = '이투이 비밀 책방 지하';
const MEETING_NOTICE = '이투이 안내문 비밀 글자';
const TEST_TIMEOUT_MS = 180_000;
const PREPARATION_TIMEOUT_MS = 180_000;
const STATE_TEST_TIMEOUT_MS = 300_000;

interface Preparation {
  leader: ClubTestAccount;
  startedClubId: number;
  startedClubName: string;
  startedMeeting: RegisteredMeeting;
}

let preparation: Preparation;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

// 시작된 한 번 모임은 시작 시각이 실제로 지나야 생겨 맨 앞에서 만들고, 이 모임장은 모임을 아홉 개 더 만들어 참여 상한 10개에 닿는 신청 상태 테스트만 쓴다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [leaderPage, apiPage] = [await openPage(), await openPage()];
  const leader = await signupClubTestAccountThroughScreen(leaderPage, testInfo);
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const startedClubName = '곧 시작할 공개 한 번 모임';
  const startedClubId = await registerPublicClubByApi(apiPage, leader, {
    clubName: startedClubName,
    clubType: 'ONE_TIME',
    region,
  });
  const startedMeeting = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    startedClubId,
    { bookTitle: '곧 시작할 회차의 책' },
    buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm())
  );
  preparation = { leader, startedClubId, startedClubName, startedMeeting };
  await Promise.all([leaderPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

interface ClubSetup {
  leader: ClubTestAccount;
  apiPage: Page;
  region: E2eRegion;
}

// 모임장은 화면을 열지 않는 컨텍스트에서 가입한다. API 로그인은 그 컨텍스트의 쿠키를 바꾸므로 API 는 따로 둔 컨텍스트로만 부른다
async function prepareOtherLeader(openOtherPage: () => Promise<Page>, testInfo: TestInfo): Promise<ClubSetup> {
  const leader = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  return { leader, apiPage, region };
}

function isGet(response: Response, path: string): boolean {
  return response.request().method() === 'GET' && new URL(response.url()).pathname === path;
}

async function readErrorCode(response: Response): Promise<string> {
  return ((await response.json()) as { code: string }).code;
}

async function openClubHome(page: Page, clubId: number, clubName: string): Promise<void> {
  await page.goto(`/clubs/${clubId}`);
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
}

async function openClubMembers(page: Page, clubId: number, clubName: string): Promise<void> {
  await page.goto(`/clubs/${clubId}/members`);
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
}

function joinRequestSection(page: Page, count: number): Locator {
  return page.getByRole('main').getByRole('region', { name: TEXT.JOIN_REQUEST_SECTION(count), exact: true });
}

function joinRequestRow(page: Page, nickname: string): Locator {
  return page
    .getByRole('main')
    .getByRole('region', { name: TEXT.JOIN_REQUEST_SECTION_PATTERN })
    .getByRole('listitem')
    .filter({ hasText: nickname });
}

function clubMemberRow(page: Page, nickname: string): Locator {
  return page.getByRole('main').getByRole('table').getByRole('row').filter({ hasText: nickname });
}

async function openNotifications(page: Page): Promise<void> {
  await page.goto('/notifications');
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: TEXT.NOTIFICATIONS, level: 1 })).toBeVisible();
}

function notificationRow(page: Page, text: string): Locator {
  return page.getByRole('main').getByRole('list').getByRole('listitem').filter({ hasText: text });
}

async function expectBlockedButton(box: Locator, text: string): Promise<void> {
  await expect(box.getByRole('button', { name: text, exact: true })).toBeDisabled();
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true })).toHaveCount(0);
}

async function submitJoinRequestThroughDialog(page: Page, clubId: number, joinAnswer: string): Promise<void> {
  await joinRequestBox(page).getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true }).click();
  const dialog = joinRequestDialog(page);
  await expect(dialog).toBeVisible();
  await dialog.getByRole('textbox', { name: JOIN_QUESTION }).fill(joinAnswer);
  const registered = page.waitForResponse((response) => isPost(response, API_PATH.JOIN_REQUESTS(clubId)));
  await dialog.getByRole('button', { name: TEXT.SUBMIT, exact: true }).click();
  expect((await registered).status(), '참여 신청 응답').toBe(200);
  await expect(dialog).toBeHidden();
}

async function cancelJoinRequestThroughAlert(page: Page, clubId: number): Promise<void> {
  const alert = joinRequestCancelAlert(page);
  await expect(alert).toBeVisible();
  await expect(alert.getByText(TEXT.CANCEL_ALERT_DESCRIPTION, { exact: true })).toBeVisible();
  await expect(alert.getByRole('button', { name: TEXT.CANCEL_ALERT_BACK, exact: true })).toBeVisible();
  const cancelled = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' && new URL(response.url()).pathname === API_PATH.MY_JOIN_REQUEST(clubId)
  );
  await alert.getByRole('button', { name: TEXT.CANCEL_ALERT_CONFIRM, exact: true }).click();
  expect((await cancelled).status(), '신청 취소 응답').toBe(200);
  await expect(alert).toBeHidden();
  await expect(page.getByText(TEXT.CANCELLED, { exact: true })).toBeVisible();
}

test('모임 소개가 공개 정보만 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, region } = await prepareOtherLeader(openOtherPage, testInfo);
  const clubName = '소개 공개 정보 모임';
  const maxMemberCount = 16;
  const clubId = await registerPublicClubByApi(apiPage, leader, {
    clubName,
    region,
    maxMemberCount,
    regularSchedule: WEDNESDAY_SCHEDULE,
    openChatUri: OPEN_CHAT_URI,
  });
  const meeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 3,
    bookTitle: '소개에 보일 책',
    bookAuthor: '한강',
    place: MEETING_PLACE,
    notice: MEETING_NOTICE,
  });
  const [year, month] = getKstNow().slice(0, 7).split('-').map(Number);

  await openClubIntroduction(page, clubId, clubName);
  const main = page.getByRole('main');
  const cover = main.getByRole('img', { name: TEXT.COVER_IMAGE });
  await expect(cover).toBeVisible();
  await expect
    .poll(() => cover.evaluate((element) => (element as HTMLImageElement).naturalWidth), { message: '불러온 커버' })
    .toBeGreaterThan(0);
  await expect(main.getByText(TEXT.LEADER_AND_SINCE(leader.account.nickname, year, month), { exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { name: TEXT.INTRODUCTION, level: 2 })).toBeVisible();
  await expect(main.getByText(CLUB_INTRODUCTION, { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.WEDNESDAY_SCHEDULE, { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.MEETING_PLACE(region.sigunguName), { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.MEMBER_ONLY_PLACE, { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.MEMBER_INFO(1, maxMemberCount), { exact: true })).toBeVisible();
  const nextMeeting = main.getByRole('region', { name: TEXT.NEXT_MEETING, exact: true });
  await expect(nextMeeting.getByText(meeting.requestBody.bookTitle, { exact: true })).toBeVisible();
  await expect(nextMeeting.getByText(toMeetingDtmText(meeting.requestBody.startDtm), { exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { name: TEXT.READ_BOOKS(0), level: 2 })).toBeVisible();
  await expect(main.getByText(TEXT.READ_BOOK_EMPTY, { exact: true })).toBeVisible();

  const box = joinRequestBox(page);
  await expect(box.getByRole('heading', { name: TEXT.JOIN_REQUEST_BOX_TITLE(1, maxMemberCount), level: 2 })).toBeVisible();
  await expect(box.getByText(TEXT.JOIN_REQUEST_GUIDE, { exact: true })).toBeVisible();
  await expect(box.getByText(TEXT.SAFETY_MEETING_PLACE)).toBeVisible();
  await expect(box.getByText(TEXT.SAFETY_REPORT)).toBeVisible();
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true })).toBeEnabled();

  for (const secret of [MEETING_PLACE, MEETING_NOTICE, OPEN_CHAT_URI]) {
    await expect(page.getByText(secret), `'${secret}' 는 모임원이 아니면 보이지 않는다`).toHaveCount(0);
  }
});

test('비로그인이 신청하면 로그인 뒤 팝업이 열린다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, region } = await prepareOtherLeader(openOtherPage, testInfo);
  const clubName = '로그인 뒤 신청 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region, joinQuestion: JOIN_QUESTION });
  const applicant = await signupOtherUserThroughScreen(page, testInfo, '오투이');
  await page.context().clearCookies();

  await openClubIntroduction(page, clubId, clubName);
  await joinRequestBox(page).getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true }).click();
  const returnTo = `/introduction/${clubId}?openJoinRequest=1`;
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === returnTo);

  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(applicant.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(applicant.password);
  const login = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  expect((await login).status(), '로그인 응답').toBe(200);

  const dialog = joinRequestDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(clubName, { exact: true })).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: JOIN_QUESTION })).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === `/introduction/${clubId}` && url.search === '');
});

test('질문에 답해 참여를 신청한다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, region } = await prepareOtherLeader(openOtherPage, testInfo);
  const clubName = '질문 답 신청 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region, joinQuestion: JOIN_QUESTION });
  await signupOtherUserThroughScreen(page, testInfo, '오투이');

  await openClubIntroduction(page, clubId, clubName);
  const box = joinRequestBox(page);
  await box.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true }).click();
  const dialog = joinRequestDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(TEXT.QUESTION_LABEL(leader.account.nickname), { exact: true })).toBeVisible();
  await expect(dialog.getByText(TEXT.SAFETY_MEETING_PLACE)).toBeVisible();
  await expect(dialog.getByText(TEXT.ANSWER_LENGTH(0), { exact: true })).toBeVisible();
  const submit = dialog.getByRole('button', { name: TEXT.SUBMIT, exact: true });
  await expect(submit).toBeDisabled();

  await dialog.getByRole('textbox', { name: JOIN_QUESTION }).fill(JOIN_ANSWER);
  await expect(dialog.getByText(TEXT.ANSWER_LENGTH(JOIN_ANSWER.length), { exact: true })).toBeVisible();
  await expect(submit).toBeEnabled();
  const registered = page.waitForResponse((response) => isPost(response, API_PATH.JOIN_REQUESTS(clubId)));
  await submit.click();
  expect((await registered).status(), '참여 신청 응답').toBe(200);

  await expect(dialog).toBeHidden();
  await expect(page.getByText(TEXT.SUBMITTED, { exact: true })).toBeVisible();
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST_PENDING, exact: true })).toBeDisabled();
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST_CANCEL, exact: true })).toBeVisible();
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true })).toHaveCount(0);
});

test('신청을 취소하면 다시 신청할 수 있다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, region } = await prepareOtherLeader(openOtherPage, testInfo);
  const clubName = '신청 취소 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region, joinQuestion: JOIN_QUESTION });
  const applicant = toClubTestAccount(await signupOtherUserThroughScreen(page, testInfo, '오투이'), leader.apiOrigin);
  await registerJoinRequestByApi(apiPage, applicant, clubId, JOIN_ANSWER);

  await openClubIntroduction(page, clubId, clubName);
  const box = joinRequestBox(page);
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST_PENDING, exact: true })).toBeDisabled();
  await box.getByRole('button', { name: TEXT.JOIN_REQUEST_CANCEL, exact: true }).click();
  await cancelJoinRequestThroughAlert(page, clubId);
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true })).toBeEnabled();
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST_PENDING, exact: true })).toHaveCount(0);

  await submitJoinRequestThroughDialog(page, clubId, JOIN_ANSWER);
  const requestDtText = toDtText(getKstNow());
  await expect(box.getByRole('button', { name: TEXT.JOIN_REQUEST_PENDING, exact: true })).toBeDisabled();

  await page.goto('/clubs/me');
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: TEXT.MY_CLUBS, level: 1 })).toBeVisible();
  await main.getByRole('tab', { name: TEXT.JOIN_REQUESTED_TAB(1), exact: true }).click();
  const item = main.getByRole('tabpanel').getByRole('listitem').filter({ hasText: clubName });
  await expect(item.getByRole('link')).toHaveAttribute('href', `/introduction/${clubId}`);
  await expect(item.getByText(TEXT.WAITING_APPROVAL, { exact: true })).toBeVisible();
  await expect(item.getByText(TEXT.MY_JOIN_REQUEST_DT(requestDtText), { exact: true })).toBeVisible();

  await item.getByRole('button', { name: TEXT.JOIN_REQUEST_CANCEL, exact: true }).click();
  await cancelJoinRequestThroughAlert(page, clubId);
  await expect(item).toHaveCount(0);
  await expect(main.getByRole('tab', { name: TEXT.JOIN_REQUESTED_TAB(0), exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.EMPTY_JOIN_REQUESTED, { exact: true })).toBeVisible();
});

test('신청 상태마다 버튼과 문구가 다르다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, startedClubId, startedClubName, startedMeeting } = preparation;
  const { startDtm } = startedMeeting.requestBody;
  test.setTimeout(STATE_TEST_TIMEOUT_MS + getRemainingMs(startDtm));
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const member = toClubTestAccount(
    await signupOtherUserThroughScreen(await openOtherPage(), testInfo, '삼투이'),
    leader.apiOrigin
  );
  const visitor = toClubTestAccount(await signupOtherUserThroughScreen(page, testInfo, '사투이'), leader.apiOrigin);
  const box = joinRequestBox(page);

  const fullClubName = '정원 찬 공개 모임';
  const fullClubId = await registerPublicClubByApi(apiPage, leader, { clubName: fullClubName, region, maxMemberCount: 2 });
  await joinClubByInviteCodeByApi(apiPage, leader, member, fullClubId);
  await openClubIntroduction(page, fullClubId, fullClubName);
  await expectBlockedButton(box, TEXT.CLUB_MEMBER_COUNT_EXCEEDED);
  await expect(box.getByRole('button', { name: TEXT.SHARE, exact: true })).toBeVisible();

  const rejectedClubName = '거절한 공개 모임';
  const rejectedClubId = await registerPublicClubByApi(apiPage, leader, { clubName: rejectedClubName, region });
  await registerJoinRequestByApi(apiPage, visitor, rejectedClubId, null);
  await processOnlyJoinRequestByApi(apiPage, leader, rejectedClubId, 'reject');
  await openClubIntroduction(page, rejectedClubId, rejectedClubName);
  await expectBlockedButton(box, TEXT.JOIN_REQUEST_RECENTLY_REJECTED);
  markPartUnjudged(
    testInfo,
    '7일 자동 거절된 사람에게 [참여 신청] 이 활성인 구간 미판정: 7일을 기다릴 수 없어 BE JoinRequestTest(A8)가 대신 판정한다'
  );

  for (let index = 1; index <= MAX_PENDING_JOIN_REQUEST_COUNT; index += 1) {
    const pendingClubId = await registerPublicClubByApi(apiPage, leader, { clubName: `신청 대기 모임 ${index}`, region });
    await registerJoinRequestByApi(apiPage, visitor, pendingClubId, null);
  }
  const overLimitClubName = '여섯째 공개 모임';
  const overLimitClubId = await registerPublicClubByApi(apiPage, leader, { clubName: overLimitClubName, region });
  await openClubIntroduction(page, overLimitClubId, overLimitClubName);
  await expectBlockedButton(box, TEXT.PENDING_JOIN_REQUEST_COUNT_EXCEEDED);

  await waitForMeetingStat(apiPage, leader, startedClubId, startedMeeting.meetingId, {
    meetingStat: 'RECORD_OPEN',
    dtm: startDtm,
  });
  const closedClubName = '끝낸 공개 모임';
  const closedClubId = await registerPublicClubByApi(apiPage, leader, { clubName: closedClubName, region });
  await closeClubByApi(apiPage, leader, closedClubId);
  for (const [clubId, clubName] of [
    [startedClubId, startedClubName],
    [closedClubId, closedClubName],
  ] as const) {
    await openClubIntroduction(page, clubId, clubName);
    await expectBlockedButton(box, TEXT.ENDED);
    await expect(box.getByRole('link', { name: TEXT.SIMILAR_CLUB_SEARCH, exact: true })).toHaveAttribute('href', '/search');
    await expect(box.getByText(TEXT.ENDED_GUIDE, { exact: true })).toBeVisible();
    await expect(box.getByRole('button', { name: TEXT.SHARE, exact: true })).toHaveCount(0);
  }
});

test('그새 마감되면 팝업이 닫힌다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, region } = await prepareOtherLeader(openOtherPage, testInfo);
  const clubName = '곧 마감될 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region, maxMemberCount: 2 });
  const member = toClubTestAccount(
    await signupOtherUserThroughScreen(await openOtherPage(), testInfo, '삼투이'),
    leader.apiOrigin
  );
  await signupOtherUserThroughScreen(page, testInfo, '오투이');

  await openClubIntroduction(page, clubId, clubName);
  await joinRequestBox(page).getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true }).click();
  const dialog = joinRequestDialog(page);
  const submit = dialog.getByRole('button', { name: TEXT.SUBMIT, exact: true });
  await expect(submit).toBeEnabled();

  await joinClubByInviteCodeByApi(apiPage, leader, member, clubId);
  const registered = page.waitForResponse((response) => isPost(response, API_PATH.JOIN_REQUESTS(clubId)));
  await submit.click();
  const response = await registered;
  expect(response.status(), '참여 신청 응답').toBe(409);
  expect(await readErrorCode(response)).toBe(ERROR_CODE.CLUB_MEMBER_COUNT_EXCEEDED);
  await expect(page.getByText(TEXT.RECRUIT_CLOSED_JUST_NOW, { exact: true })).toBeVisible();
  await expect(dialog).toBeHidden();
});

test('모임 관리자가 신청을 승인하고 거절한다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const approvedApplicant = toClubTestAccount(
    await signupOtherUserThroughScreen(await openOtherPage(), testInfo, '승인이투이'),
    leader.apiOrigin
  );
  const rejectedApplicant = toClubTestAccount(
    await signupOtherUserThroughScreen(await openOtherPage(), testInfo, '거절이투이'),
    leader.apiOrigin
  );
  const clubName = '신청 처리 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region, joinQuestion: JOIN_QUESTION });
  const approvedAnswer = '승인받을 사람의 답이에요.';
  await registerJoinRequestByApi(apiPage, approvedApplicant, clubId, approvedAnswer);
  await registerJoinRequestByApi(apiPage, rejectedApplicant, clubId, '거절될 사람의 답이에요.');
  const requestDtText = toDtText(getKstNow());

  await openClubMembers(page, clubId, clubName);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: TEXT.MEMBERS_TITLE(1, DEFAULT_MAX_MEMBER_COUNT), level: 2 })).toBeVisible();
  const section = joinRequestSection(page, 2);
  await expect(section.getByText(TEXT.AUTO_REJECT_GUIDE, { exact: true })).toBeVisible();
  const approvedNickname = approvedApplicant.account.nickname;
  const approvedRow = joinRequestRow(page, approvedNickname);
  await expect(approvedRow.getByText(new RegExp(`^${requestDtText} 신청`))).toBeVisible();
  const answerToggle = approvedRow.getByRole('button', { name: TEXT.JOIN_ANSWER_SHOW, exact: true });
  await expect(answerToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(approvedRow.getByText(approvedAnswer, { exact: true })).toBeHidden();
  await answerToggle.click();
  await expect(approvedRow.getByRole('button', { name: TEXT.JOIN_ANSWER_HIDE, exact: true })).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  await expect(approvedRow.getByText(TEXT.JOIN_QUESTION(JOIN_QUESTION), { exact: true })).toBeVisible();
  await expect(approvedRow.getByText(approvedAnswer, { exact: true })).toBeVisible();

  const approved = page.waitForResponse((response) => isPostMatching(response, API_PATH.JOIN_REQUEST_APPROVE));
  await approvedRow.getByRole('button', { name: TEXT.APPROVE, exact: true }).click();
  expect((await approved).status(), '승인 응답').toBe(200);
  await expect(page.getByText(TEXT.APPROVED(approvedNickname), { exact: true })).toBeVisible();
  await expect(approvedRow).toHaveCount(0);
  await expect(joinRequestSection(page, 1)).toBeVisible();
  await expect(main.getByRole('heading', { name: TEXT.MEMBERS_TITLE(2, DEFAULT_MAX_MEMBER_COUNT), level: 2 })).toBeVisible();
  await expect(clubMemberRow(page, approvedNickname), '승인한 사람이 모임원 표에 들어온다').toBeVisible();

  const rejectedNickname = rejectedApplicant.account.nickname;
  const rejected = page.waitForResponse((response) => isPostMatching(response, API_PATH.JOIN_REQUEST_REJECT));
  await joinRequestRow(page, rejectedNickname).getByRole('button', { name: TEXT.REJECT, exact: true }).click();
  expect((await rejected).status(), '거절 응답').toBe(200);
  await expect(page.getByText(TEXT.REJECTED(rejectedNickname), { exact: true })).toBeVisible();
  await expect(main.getByRole('region', { name: TEXT.JOIN_REQUEST_SECTION_PATTERN })).toHaveCount(0);
  await expect(main.getByRole('heading', { name: TEXT.MEMBERS_TITLE(2, DEFAULT_MAX_MEMBER_COUNT), level: 2 })).toBeVisible();
});

test('정원이 차면 승인이 비활성이다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const applicant = toClubTestAccount(
    await signupOtherUserThroughScreen(await openOtherPage(), testInfo, '오투이'),
    leader.apiOrigin
  );
  const member = toClubTestAccount(
    await signupOtherUserThroughScreen(await openOtherPage(), testInfo, '삼투이'),
    leader.apiOrigin
  );
  const clubName = '정원 찬 신청 모임';
  const maxMemberCount = 2;
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region, maxMemberCount });
  // 정원이 차면 신청부터 막히므로 신청을 먼저 만들고 정원을 채운다
  await registerJoinRequestByApi(apiPage, applicant, clubId, null);
  await joinClubByInviteCodeByApi(apiPage, leader, member, clubId);

  await openClubMembers(page, clubId, clubName);
  await expect(
    page.getByRole('main').getByRole('heading', { name: TEXT.MEMBERS_TITLE(maxMemberCount, maxMemberCount), level: 2 })
  ).toBeVisible();
  const section = joinRequestSection(page, 1);
  await expect(section.getByText(TEXT.APPROVE_UNAVAILABLE, { exact: true })).toBeVisible();
  const row = joinRequestRow(page, applicant.account.nickname);
  await expect(row.getByRole('button', { name: TEXT.APPROVE, exact: true })).toBeDisabled();
  await expect(row.getByRole('button', { name: TEXT.REJECT, exact: true })).toBeEnabled();
});

test('승인 알림을 누르면 모임이 열린다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, region } = await prepareOtherLeader(openOtherPage, testInfo);
  const clubName = '승인 알림 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region });
  const applicant = toClubTestAccount(await signupOtherUserThroughScreen(page, testInfo, '오투이'), leader.apiOrigin);
  await registerJoinRequestByApi(apiPage, applicant, clubId, null);
  await processOnlyJoinRequestByApi(apiPage, leader, clubId, 'approve');

  await openNotifications(page);
  const row = notificationRow(page, TEXT.JOIN_REQUEST_APPROVED_NOTIFICATION(clubName));
  await expect(row).toBeVisible();
  await row.getByRole('link').click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}`);
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
});

test('비공개 모임 소개 주소는 막힌다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage } = await prepareOtherLeader(openOtherPage, testInfo);
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const blocked = page.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 });

  const publicFetched = page.waitForResponse((response) => isGet(response, API_PATH.PUBLIC_INTRODUCTION(clubId)));
  await page.goto(`/introduction/${clubId}`);
  const publicResponse = await publicFetched;
  expect(publicResponse.status(), '비로그인 소개 조회 응답').toBe(403);
  expect(await readErrorCode(publicResponse)).toBe(ERROR_CODE.CLUB_MEMBER_REQUIRED);
  await expect(blocked).toBeVisible();

  await signupOtherUserThroughScreen(page, testInfo, '사투이');
  const fetched = page.waitForResponse(
    (response) => isGet(response, API_PATH.INTRODUCTION(clubId)) && response.status() !== 401
  );
  await page.goto(`/introduction/${clubId}`);
  const response = await fetched;
  expect(response.status(), '로그인 소개 조회 응답').toBe(403);
  expect(await readErrorCode(response)).toBe(ERROR_CODE.CLUB_MEMBER_REQUIRED);
  await expect(blocked).toBeVisible();
  await expect(page.getByText(API_PRIVATE_CLUB_NAME)).toHaveCount(0);
  await expect(joinRequestBox(page)).toHaveCount(0);
});

test('모임원 화면의 참여 신청은 모임 관리자에게만 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const memberPage = await openOtherPage();
  const member = toClubTestAccount(await signupOtherUserThroughScreen(memberPage, testInfo, '삼투이'), leader.apiOrigin);
  const applicantPage = await openOtherPage();
  const applicant = toClubTestAccount(
    await signupOtherUserThroughScreen(applicantPage, testInfo, '오투이'),
    leader.apiOrigin
  );
  const clubName = '모임원 탭 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region });
  await joinClubByInviteCodeByApi(apiPage, leader, member, clubId);
  await registerJoinRequestByApi(apiPage, applicant, clubId, null);

  await openClubHome(page, clubId, clubName);
  const tabs = page.getByRole('navigation', { name: TEXT.CLUB_TABS });
  await expect(tabs.getByRole('link')).toHaveText([
    TEXT.CLUB_HOME_TAB,
    TEXT.MEETINGS_TAB,
    TEXT.VOTES_TAB,
    TEXT.PHOTOS_TAB,
    TEXT.BOOKSHELF_TAB,
    TEXT.MANAGER_CHAT_TAB,
    TEXT.MEMBERS_TAB,
    TEXT.ANNOUNCEMENTS_TAB,
    TEXT.SETTING_TAB,
  ]);
  const membersTab = tabs.getByRole('link', { name: TEXT.MEMBERS_TAB, exact: true });
  await membersTab.click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/members`);
  await expect(membersTab).toHaveAttribute('aria-current', 'page');
  const main = page.getByRole('main');
  const membersRegion = main.getByRole('region', { name: TEXT.MEMBERS_TITLE(2, DEFAULT_MAX_MEMBER_COUNT), exact: true });
  await expect(membersRegion.getByRole('button', { name: TEXT.INVITE, exact: true })).toBeVisible();
  await expect(joinRequestSection(page, 1)).toBeVisible();

  await openClubHome(memberPage, clubId, clubName);
  const memberTabs = memberPage.getByRole('navigation', { name: TEXT.CLUB_TABS });
  await expect(memberTabs.getByRole('link')).toHaveText([
    TEXT.CLUB_HOME_TAB,
    TEXT.MEETINGS_TAB,
    TEXT.VOTES_TAB,
    TEXT.PHOTOS_TAB,
    TEXT.BOOKSHELF_TAB,
    TEXT.MEMBERS_TAB,
    TEXT.ANNOUNCEMENTS_TAB,
  ]);
  await openClubMembers(memberPage, clubId, clubName);
  await expect(clubMemberRow(memberPage, member.account.nickname)).toBeVisible();
  await expect(memberPage.getByRole('main').getByRole('button', { name: TEXT.INVITE, exact: true })).toHaveCount(0);
  await expect(memberPage.getByRole('region', { name: TEXT.JOIN_REQUEST_SECTION_PATTERN })).toHaveCount(0);

  const fetched = applicantPage.waitForResponse(
    (response) => isGet(response, API_PATH.CLUB_MEMBERS(clubId)) && response.status() !== 401
  );
  await applicantPage.goto(`/clubs/${clubId}/members`);
  const response = await fetched;
  expect(response.status(), '모임원이 아닌 신청자의 모임원 목록 응답').toBe(403);
  expect(await readErrorCode(response)).toBe(ERROR_CODE.CLUB_MEMBER_REQUIRED);
  await expect(applicantPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
  await expect(applicantPage.getByText(member.account.nickname)).toHaveCount(0);

  await openNotifications(page);
  const row = notificationRow(page, TEXT.JOIN_REQUEST_REGISTERED_NOTIFICATION(applicant.account.nickname));
  await expect(row).toBeVisible();
  await row.getByRole('link').click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/members`);
  await expect(joinRequestSection(page, 1)).toBeVisible();
});

// 다른 모임 관리자의 처리는 같은 모임장 계정이 다른 컨텍스트에서 거절하는 것으로 만든다
test('이미 처리된 신청을 누르면 목록이 새로 고쳐진다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const applicant = toClubTestAccount(
    await signupOtherUserThroughScreen(await openOtherPage(), testInfo, '오투이'),
    leader.apiOrigin
  );
  const clubName = '이미 처리된 신청 모임';
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region });
  await registerJoinRequestByApi(apiPage, applicant, clubId, null);

  await openClubMembers(page, clubId, clubName);
  await expect(joinRequestSection(page, 1)).toBeVisible();
  const row = joinRequestRow(page, applicant.account.nickname);
  await expect(row).toBeVisible();

  await processOnlyJoinRequestByApi(apiPage, leader, clubId, 'reject');
  const approved = page.waitForResponse((response) => isPostMatching(response, API_PATH.JOIN_REQUEST_APPROVE));
  await row.getByRole('button', { name: TEXT.APPROVE, exact: true }).click();
  const response = await approved;
  expect(response.status(), '이미 처리된 신청의 승인 응답').toBe(404);
  expect(await readErrorCode(response)).toBe(ERROR_CODE.JOIN_REQUEST_NOT_FOUND);
  await expect(page.getByText(TEXT.ALREADY_PROCESSED, { exact: true })).toBeVisible();
  await expect(row).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('region', { name: TEXT.JOIN_REQUEST_SECTION_PATTERN })).toHaveCount(0);
  await expect(clubMemberRow(page, leader.account.nickname), '신청 영역만 없어지고 모임원 표는 남는다').toBeVisible();
});
