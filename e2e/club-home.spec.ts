import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import {
  loginAs,
  registerClubThroughScreen,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import {
  joinClubByInviteLinkThroughScreen,
  readInviteShare,
  signupOtherUserThroughScreen,
  test,
} from './helpers/invite';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  registerMeetingByApi,
  registerMeetingWithDtmsByApi,
  toMeetingDtmText,
  type RegisteredMeeting,
} from './helpers/meeting';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  cancelMeetingByApi,
  getRemainingMs,
  waitForMeetingStat,
} from './helpers/rsvp';

const API_PATH = {
  CLUB_HOME: (clubId: number) => `/v1/clubs/${clubId}/home`,
  MY_RSVP: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/rsvps/me`,
} as const;

const ROUTE = {
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MEETING_REGISTER: (clubId: number) => `/clubs/${clubId}/meetings/new`,
  MEETING: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}`,
} as const;

const TEXT = {
  NEXT_MEETING: '다음 모임',
  RECENT_RECORD: '최근 기록',
  RECENT_RECORD_EMPTY: '아직 남긴 기록이 없어요',
  MEETING_REGISTER: '회차 만들기',
  FIRST_REGISTER: '첫 회차를 만들어 보세요',
  NEXT_REGISTER: '다음 회차를 만들어 보세요',
  MEMBER_EMPTY: '다음 회차가 정해지면 알려 드릴게요',
  UPCOMING_EMPTY: '예정된 회차가 없어요',
  MEETING_TITLE: (meetingNo: number, bookTitle: string) => `${meetingNo}회차 · ${bookTitle}`,
  RSVP_OPEN: '응답 받는 중',
  ATTENDING: '참석',
  NO_RSVP: '미응답',
  ATTENDING_UPDATED: '참석으로 응답했어요',
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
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
  COVER_IMAGE_CHANGE: '이미지 바꾸기',
  INVITE: '초대하기',
  ALL_MEMBERS: '모두 보기',
} as const;

const EMPTY_TEXT_LIST = [TEXT.FIRST_REGISTER, TEXT.NEXT_REGISTER, TEXT.MEMBER_EMPTY, TEXT.UPCOMING_EMPTY] as const;

const ERROR_CODE = { CLUB_MEMBER_REQUIRED: '200014' } as const;

const PLACE = '이투이 책방 2층';
const MAX_ATTENDEE_COUNT = 10;
const TEST_TIMEOUT_MS = 180_000;
const PREPARATION_TIMEOUT_MS = 300_000;

interface Preparation {
  leader: ClubTestAccount;
  member: ClubTestAccount;
  regularClubId: number;
  oneTimeClubId: number;
  oneTimeMeeting: RegisteredMeeting;
}

let preparation: Preparation;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

function waitForClubHome(page: Page, clubId: number): Promise<Response> {
  return page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname === API_PATH.CLUB_HOME(clubId) &&
      response.status() !== 401
  );
}

function nextMeetingSection(page: Page): Locator {
  return page.getByRole('main').getByRole('region', { name: TEXT.NEXT_MEETING, exact: true });
}

async function openClubHome(page: Page, clubId: number): Promise<void> {
  const received = waitForClubHome(page, clubId);
  await page.goto(ROUTE.CLUB_HOME(clubId));
  expect((await received).status(), '모임 홈 조회 응답').toBe(200);
  await waitForHydration(page);
  await expect(nextMeetingSection(page)).toBeVisible();
}

async function expectNextMeetingEmpty(
  page: Page,
  clubId: number,
  { text, isMeetingRegisterVisible }: { text: (typeof EMPTY_TEXT_LIST)[number]; isMeetingRegisterVisible: boolean }
): Promise<void> {
  const section = nextMeetingSection(page);
  await expect(section.getByText(text, { exact: true })).toBeVisible();
  for (const otherText of EMPTY_TEXT_LIST.filter((emptyText) => emptyText !== text)) {
    await expect(page.getByText(otherText, { exact: true }), `'${otherText}'`).toHaveCount(0);
  }
  const meetingRegister = page.getByRole('main').getByRole('link', { name: TEXT.MEETING_REGISTER, exact: true });
  if (isMeetingRegisterVisible) {
    await expect(meetingRegister).toBeVisible();
    await expect(meetingRegister).toHaveAttribute('href', ROUTE.MEETING_REGISTER(clubId));
  } else {
    await expect(meetingRegister).toHaveCount(0);
  }
}

// 시작 시각은 실제로 지나야 온다. 회차를 맨 앞에서 만들어 두면 기다리지 않는 테스트가 도는 동안 그 시각이 가까워진다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [leaderPage, memberPage, apiPage] = [await openPage(), await openPage(), await openPage()];

  const leader = await signupClubTestAccountThroughScreen(leaderPage, testInfo);
  const regularClub = await registerClubThroughScreen(leaderPage, { clubName: '모임 홈 정기 모임', visibility: '비공개' });
  const regularShare = await readInviteShare(leaderPage);
  const oneTimeClub = await registerClubThroughScreen(leaderPage, {
    clubName: '모임 홈 한 번 모임',
    visibility: '비공개',
    clubType: 'ONE_TIME',
  });
  await leaderPage.goto(ROUTE.CLUB_HOME(oneTimeClub.clubId));
  await waitForHydration(leaderPage);
  await leaderPage.getByRole('main').getByRole('button', { name: TEXT.INVITE }).click();
  const oneTimeShare = await readInviteShare(leaderPage);

  // 회차가 있는 모임에 링크로 들어오면 회차 상세로 가므로, 두 모임 모두 회차를 만들기 전에 참여한다
  const memberAccount = await signupOtherUserThroughScreen(memberPage, testInfo, '삼투이');
  await joinClubByInviteLinkThroughScreen(memberPage, regularShare, regularClub.clubName, regularClub.clubId);
  await joinClubByInviteLinkThroughScreen(memberPage, oneTimeShare, oneTimeClub.clubName, oneTimeClub.clubId);

  const oneTimeMeeting = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    oneTimeClub.clubId,
    { bookTitle: '곧 시작할 한 번 모임의 책' },
    buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm())
  );

  preparation = {
    leader,
    member: { account: memberAccount, apiOrigin: leader.apiOrigin },
    regularClubId: regularClub.clubId,
    oneTimeClubId: oneTimeClub.clubId,
    oneTimeMeeting,
  };
  await Promise.all([leaderPage, memberPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

test('다음 회차 카드에서 바로 응답한다', async ({ page, openOtherPage }) => {
  const { leader } = preparation;
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 9, bookTitle: '나중 회차의 책' });
  const { meetingId, requestBody } = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '다음 회차의 책',
    place: PLACE,
    maxAttendeeCount: MAX_ATTENDEE_COUNT,
  });
  const startDtmAndPlace = `${toMeetingDtmText(requestBody.startDtm)} · ${PLACE}`;
  const toAttendeeCountText = (attendeeCount: number) =>
    `참석 ${attendeeCount}/${MAX_ATTENDEE_COUNT}명 · 응답 마감 ${toMeetingDtmText(requestBody.rsvpDeadlineDtm)}`;

  await loginAs(page, leader);
  await openClubHome(page, clubId);
  const section = nextMeetingSection(page);
  const badgeList = section.locator('[data-slot="badge"]');
  const attending = section.getByRole('button', { name: TEXT.ATTENDING, exact: true });
  await expect(section.getByRole('link', { name: TEXT.MEETING_TITLE(2, requestBody.bookTitle), exact: true })).toBeVisible();
  await expect(section.getByText(startDtmAndPlace, { exact: true })).toBeVisible();
  await expect(section.getByText(toAttendeeCountText(0), { exact: true })).toBeVisible();
  await expect(badgeList).toHaveText([TEXT.RSVP_OPEN, TEXT.NO_RSVP]);
  await expect(attending).toHaveAttribute('aria-pressed', 'false');

  const updated = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' &&
      new URL(response.url()).pathname === API_PATH.MY_RSVP(clubId, meetingId)
  );
  await attending.click();
  expect((await updated).status(), '참석 응답 요청의 응답').toBe(200);
  await expect(page.getByText(TEXT.ATTENDING_UPDATED, { exact: true })).toBeVisible();
  await expect(badgeList).toHaveText([TEXT.RSVP_OPEN, TEXT.ATTENDING]);
  await expect(attending).toHaveAttribute('aria-pressed', 'true');
  await expect(section.getByText(toAttendeeCountText(1), { exact: true })).toBeVisible();
  await expect(page, '응답 버튼은 카드의 링크를 누르지 않는다').toHaveURL(
    (url) => url.pathname === ROUTE.CLUB_HOME(clubId)
  );

  await openClubHome(page, clubId);
  await expect(badgeList).toHaveText([TEXT.RSVP_OPEN, TEXT.ATTENDING]);

  // 제목이 아닌 자리를 눌러 카드 전체가 링크인지 본다. 글 위를 링크가 덮고 있어 글의 click() 은 쓸 수 없다
  const dtm = section.getByText(startDtmAndPlace, { exact: true });
  await dtm.scrollIntoViewIfNeeded();
  const dtmBox = await dtm.boundingBox();
  expect(dtmBox, '일시 줄이 그려져야 누를 자리를 잴 수 있다').not.toBeNull();
  await page.mouse.click(dtmBox!.x + dtmBox!.width / 2, dtmBox!.y + dtmBox!.height / 2);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await expect(page.getByRole('main').getByRole('heading', { name: requestBody.bookTitle, level: 2 })).toBeVisible();
});

test('다음 회차가 없으면 역할별 안내가 보인다', async ({ page, openOtherPage }) => {
  const { leader, member, regularClubId } = preparation;
  const memberPage = await openOtherPage();
  await loginAs(page, leader);
  await loginAs(memberPage, member);

  await openClubHome(page, regularClubId);
  await expectNextMeetingEmpty(page, regularClubId, { text: TEXT.FIRST_REGISTER, isMeetingRegisterVisible: true });
  await openClubHome(memberPage, regularClubId);
  await expectNextMeetingEmpty(memberPage, regularClubId, { text: TEXT.MEMBER_EMPTY, isMeetingRegisterVisible: false });

  const apiPage = await openOtherPage();
  const { meetingId, requestBody } = await registerMeetingByApi(apiPage, leader, regularClubId, {
    daysFromNow: 5,
    bookTitle: '취소할 회차의 책',
  });
  const meetingLinkName = TEXT.MEETING_TITLE(1, requestBody.bookTitle);
  for (const clubHomePage of [page, memberPage]) {
    await openClubHome(clubHomePage, regularClubId);
    await expect(nextMeetingSection(clubHomePage).getByRole('link', { name: meetingLinkName, exact: true })).toBeVisible();
  }
  await cancelMeetingByApi(apiPage, leader, regularClubId, meetingId);

  await openClubHome(page, regularClubId);
  await expectNextMeetingEmpty(page, regularClubId, { text: TEXT.NEXT_REGISTER, isMeetingRegisterVisible: true });
  await openClubHome(memberPage, regularClubId);
  await expectNextMeetingEmpty(memberPage, regularClubId, { text: TEXT.MEMBER_EMPTY, isMeetingRegisterVisible: false });
  for (const clubHomePage of [page, memberPage]) {
    await expect(clubHomePage.getByRole('link', { name: meetingLinkName, exact: true })).toHaveCount(0);
  }

  await page.getByRole('main').getByRole('link', { name: TEXT.MEETING_REGISTER, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_REGISTER(regularClubId));
});

test('뒤 슬라이스 칸은 비어 있거나 숨겨진다', async ({ page, openOtherPage }) => {
  const { leader } = preparation;
  const [clubId] = await registerClubsByApi(await openOtherPage(), leader, 1);

  await loginAs(page, leader);
  await openClubHome(page, clubId);
  const main = page.getByRole('main');
  const recentRecord = main.getByRole('region', { name: TEXT.RECENT_RECORD, exact: true });
  await expect(recentRecord.getByText(TEXT.RECENT_RECORD_EMPTY, { exact: true })).toBeVisible();

  // 없는 칸의 이름을 하나씩 찾으면 이름이 달라졌을 때도 통과하므로, 있는 구역과 누를 수 있는 것을 모두 센다
  await expect(main.getByRole('heading', { level: 2 })).toHaveText([TEXT.NEXT_MEETING, TEXT.RECENT_RECORD, /^모임원\s*1$/]);
  await expect(main.getByRole('link')).toHaveText([
    TEXT.CLUB_HOME_TAB,
    TEXT.MEETINGS_TAB,
    TEXT.VOTES_TAB,
    TEXT.PHOTOS_TAB,
    TEXT.BOOKSHELF_TAB,
    TEXT.MANAGER_CHAT_TAB,
    TEXT.MEMBERS_TAB,
    TEXT.ANNOUNCEMENTS_TAB,
    TEXT.SETTING_TAB,
    TEXT.MEETING_REGISTER,
    TEXT.ALL_MEMBERS,
  ]);
  await expect(main.getByRole('button')).toHaveText([TEXT.COVER_IMAGE_CHANGE, TEXT.INVITE]);
  await expect(main.getByText(/투표/), '진행 중인 투표가 없으면 묶음이 없고 탭만 있다').toHaveText([TEXT.VOTES_TAB]);
  await expect(main.getByText(/고정|최근 사진|\d\/3 완료/)).toHaveCount(0);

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
  await expect(tabs.getByRole('link', { name: TEXT.CLUB_HOME_TAB, exact: true })).toHaveAttribute('aria-current', 'page');
});

test('모임원이 아니면 모임 홈이 막힌다', async ({ page }, testInfo) => {
  const { regularClubId } = preparation;
  await signupOtherUserThroughScreen(page, testInfo, '손님이투이');

  const received = waitForClubHome(page, regularClubId);
  await page.goto(ROUTE.CLUB_HOME(regularClubId));
  const response = await received;
  expect(response.status(), '모임 홈 조회 응답').toBe(403);
  expect(((await response.json()) as { code: string }).code).toBe(ERROR_CODE.CLUB_MEMBER_REQUIRED);
  await expect(page.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: TEXT.CLUB_TABS })).toHaveCount(0);
  await expect(page.getByText('모임 홈 정기 모임')).toHaveCount(0);
});

test('시작한 한 번 모임은 예정된 회차가 없다고 보인다', async ({ page, openOtherPage }) => {
  const { leader, member, oneTimeClubId, oneTimeMeeting } = preparation;
  const { startDtm, bookTitle } = oneTimeMeeting.requestBody;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(startDtm));
  await waitForMeetingStat(await openOtherPage(), leader, oneTimeClubId, oneTimeMeeting.meetingId, {
    meetingStat: 'RECORD_OPEN',
    dtm: startDtm,
  });

  const memberPage = await openOtherPage();
  await loginAs(page, leader);
  await loginAs(memberPage, member);
  for (const clubHomePage of [page, memberPage]) {
    await openClubHome(clubHomePage, oneTimeClubId);
    await expectNextMeetingEmpty(clubHomePage, oneTimeClubId, {
      text: TEXT.UPCOMING_EMPTY,
      isMeetingRegisterVisible: false,
    });
    await expect(clubHomePage.getByText(TEXT.MEETING_TITLE(1, bookTitle), { exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole('main').getByRole('button', { name: TEXT.INVITE }), '모임 관리자로 본 화면이다').toBeVisible();
  await expect(memberPage.getByRole('main').getByRole('button', { name: TEXT.INVITE }), '모임원으로 본 화면이다').toHaveCount(0);
});
