import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { loginThroughScreen } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import {
  registerClubThroughScreen,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import {
  joinClubByInviteLinkThroughScreen,
  openInviteCodeConfirmDialog,
  openInvitePage,
  readInviteShare,
  signupOtherUserThroughScreen,
  submitInviteCode,
  test,
  type InviteShare,
} from './helpers/invite';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  getKstNow,
  registerMeetingByApi,
  registerMeetingWithDtmsByApi,
  toKstDt,
  type RegisteredMeeting,
} from './helpers/meeting';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  cancelMeetingByApi,
  getRemainingMs,
  updateMyRsvpByApi,
  waitForMeetingStat,
} from './helpers/rsvp';

const API_PATH = {
  MEETING: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}`,
  MY_RSVP: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/rsvps/me`,
  MEMBER_RSVP: (clubId: number, meetingId: number) =>
    new RegExp(`^/v1/clubs/${clubId}/meetings/${meetingId}/rsvps/\\d+$`),
  REMINDERS: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/reminders`,
} as const;

const TEXT = {
  MY_RSVP: '내 응답',
  MEMBER_RSVP: '참석 현황',
  ATTENDING: '참석',
  ABSENT: '불참',
  WAITING: '대기',
  NO_RSVP: '미응답',
  WAITING_REGISTER: '대기 신청',
  ATTENDING_AGAIN: '다시 참석',
  ABSENT_UPDATE: '불참으로 바꾸기',
  WAITING_NO: (waitingNo: number) => `대기 ${waitingNo}번`,
  WAITING_TITLE: (waitingCount: number) => `대기 ${waitingCount}`,
  ATTENDING_CHIP: (count: number) => `참석 ${count}`,
  ABSENT_CHIP: (count: number) => `불참 ${count}`,
  NO_RSVP_CHIP: (count: number) => `미응답 ${count}`,
  ATTENDEE_COUNT: (attendeeCount: number, maxAttendeeCount: number, waitingCount: number) =>
    `참석 ${attendeeCount}/${maxAttendeeCount}명 · 대기 ${waitingCount}명`,
  ATTENDING_UPDATED: '참석으로 응답했어요',
  ABSENT_UPDATED: '불참으로 응답했어요',
  WAITING_UPDATED: '대기로 응답했어요. 자리가 나면 참석으로 바뀌어요',
  RSVP_CLOSED: '응답이 마감됐어요. 바꾸려면 모임 관리자에게 알려 주세요',
  RSVP_REQ_SEQ_MISMATCH: '응답이 그사이 바뀌었어요. 다시 골라 주세요',
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
  RETRY: '다시 확인',
  MEMBER_RSVP_UPDATE: (nickname: string) => `${nickname}님 응답 바꾸기`,
  MEMBER_RSVP_UPDATED: (nickname: string) => `${nickname}님 응답을 바꿨어요`,
  ATTENDEE_COUNT_EXCEEDED: '정원이 찼어요',
  REMINDER_SEND: '리마인드 보내기',
  REMINDER_SENT: (reminderTargetCount: number) => `${reminderTargetCount}명에게 알림을 보냈어요`,
  REMINDER_ALREADY_SENT: '내일 다시 보낼 수 있어요',
  REMINDER_TARGET_EMPTY: '모두 응답했어요',
  CANCELLED_TITLE: '취소된 회차예요',
  NOTICE_MORE: '더 보기',
  INVITE: '초대하기',
  JOIN_BY_LINK: '참여하기',
  JOIN_BY_CODE: '바로 참여하기',
  RECRUIT_CLOSED: '모집이 마감됐어요',
} as const;

const ERROR_CODE = { RSVP_REQ_SEQ_MISMATCH: '200022' } as const;

// 서버가 받는 회차 정원의 최솟값이다
const MIN_MAX_ATTENDEE_COUNT = 2;
const MAX_ATTENDEE_COUNT = 10;
// registerClubsByApi 가 만드는 모임의 정원이고, 한 번 모임은 이 값이 회차 정원이다
const CLUB_MAX_MEMBER_COUNT = 20;
const TEST_TIMEOUT_MS = 180_000;
const PREPARATION_TIMEOUT_MS = 300_000;
const MOBILE_VIEWPORT = { width: 375, height: 812 } as const;

interface Preparation {
  clubId: number;
  leader: ClubTestAccount;
  member: ClubTestAccount;
  lateMember: ClubTestAccount;
  rsvpDeadlineDtm: string;
  closedMeeting: RegisteredMeeting;
  memberRsvpMeeting: RegisteredMeeting;
  oneTimeClub: { clubId: number; clubName: string; share: InviteShare; meeting: RegisteredMeeting };
}

let preparation: Preparation;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

async function loginAs(page: Page, { account }: ClubTestAccount): Promise<void> {
  expect((await loginThroughScreen(page, account)).status(), `${account.nickname} 로그인 응답`).toBe(200);
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
}

async function openMeeting(page: Page, clubId: number, { meetingId, requestBody }: RegisteredMeeting): Promise<void> {
  await page.goto(`/clubs/${clubId}/meetings/${meetingId}`);
  await waitForHydration(page);
  await expect(page.getByRole('main').getByRole('heading', { name: requestBody.bookTitle, level: 2 })).toBeVisible();
}

function visibleText(scope: Page | Locator, text: string): Locator {
  return scope.getByText(text, { exact: true }).filter({ visible: true });
}

function myRsvp(page: Page): Locator {
  return page.getByRole('region', { name: TEXT.MY_RSVP, exact: true });
}

function myRsvpButton(page: Page, name: string): Locator {
  return myRsvp(page).getByRole('button', { name, exact: true });
}

function memberRsvpSection(page: Page): Locator {
  return page.getByRole('region', { name: TEXT.MEMBER_RSVP, exact: true });
}

function memberRsvpChip(page: Page, name: string): Locator {
  return memberRsvpSection(page).getByRole('radio', { name, exact: true });
}

function memberItem(page: Page, listName: string, nickname: string): Locator {
  return memberRsvpSection(page)
    .getByRole('list', { name: listName, exact: true })
    .getByRole('listitem')
    .filter({ has: page.getByText(nickname, { exact: true }) });
}

function waitForApiResponse(page: Page, method: string, path: string | RegExp): Promise<Response> {
  return page.waitForResponse((response) => {
    const { pathname } = new URL(response.url());
    const isPathMatched = typeof path === 'string' ? pathname === path : path.test(pathname);
    return response.request().method() === method && isPathMatched;
  });
}

async function clickRsvp(page: Page, button: Locator, path: string | RegExp): Promise<Response> {
  const updated = waitForApiResponse(page, 'PUT', path);
  await button.click();
  return updated;
}

async function readData(response: Response): Promise<unknown> {
  expect(response.status(), `${response.request().method()} ${new URL(response.url()).pathname} 응답`).toBe(200);
  return ((await response.json()) as { data: unknown }).data;
}

const buildRsvp = (rsvpStat: string, waitingNo: number | null = null) => ({
  rsvpStat,
  waitingNo,
  nextRsvpReqSeq: expect.any(Number),
});

function waitForRsvpClosed(apiPage: Page, meeting: RegisteredMeeting): Promise<void> {
  const { clubId, leader, rsvpDeadlineDtm } = preparation;
  return waitForMeetingStat(apiPage, leader, clubId, meeting.meetingId, { meetingStat: 'RSVP_CLOSED', dtm: rsvpDeadlineDtm });
}

// 마감과 시작은 실제 시각이 지나야 온다. 회차를 맨 앞에서 만들어 두면 기다리지 않는 테스트가 도는 동안 그 시각이 가까워진다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [leaderPage, memberPage, lateMemberPage, apiPage] = [await openPage(), await openPage(), await openPage(), await openPage()];

  const leader = await signupClubTestAccountThroughScreen(leaderPage, testInfo);
  const club = await registerClubThroughScreen(leaderPage, { clubName: '참석 응답 모임', visibility: '비공개' });
  const share = await readInviteShare(leaderPage);
  const oneTimeClub = await registerClubThroughScreen(leaderPage, {
    clubName: '시작할 한 번 모임',
    visibility: '비공개',
    clubType: 'ONE_TIME',
  });
  await leaderPage.goto(`/clubs/${oneTimeClub.clubId}`);
  await waitForHydration(leaderPage);
  await leaderPage.getByRole('main').getByRole('button', { name: TEXT.INVITE }).click();
  const oneTimeShare = await readInviteShare(leaderPage);

  const joinAs = async (page: Page, nickname: string): Promise<ClubTestAccount> => {
    const account = await signupOtherUserThroughScreen(page, testInfo, nickname);
    await joinClubByInviteLinkThroughScreen(page, share, club.clubName, club.clubId);
    return { account, apiOrigin: leader.apiOrigin };
  };
  const member = await joinAs(memberPage, '삼투이');
  const lateMember = await joinAs(lateMemberPage, '사투이');

  // 눈금까지 남은 시간이 준비보다 짧지 않도록 오래 걸리는 가입을 모두 마친 뒤에 마감을 정한다
  const rsvpDeadlineDtm = buildNextRsvpDeadlineDtm();
  const closedDtms = { startDtm: `${toKstDt(2)}T19:30:00`, endDtm: `${toKstDt(2)}T21:30:00`, rsvpDeadlineDtm };
  const closedMeeting = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    club.clubId,
    { bookTitle: '마감될 회차의 책', maxAttendeeCount: MAX_ATTENDEE_COUNT },
    closedDtms
  );
  await updateMyRsvpByApi(apiPage, member, club.clubId, closedMeeting.meetingId, 'ATTENDING');
  const memberRsvpMeeting = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    club.clubId,
    { bookTitle: '관리자가 바꿀 회차의 책', maxAttendeeCount: MIN_MAX_ATTENDEE_COUNT },
    closedDtms
  );
  await updateMyRsvpByApi(apiPage, leader, club.clubId, memberRsvpMeeting.meetingId, 'ATTENDING');
  await updateMyRsvpByApi(apiPage, member, club.clubId, memberRsvpMeeting.meetingId, 'ABSENT');
  const oneTimeMeeting = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    oneTimeClub.clubId,
    { bookTitle: '시작할 한 번 모임의 책' },
    buildSoonStartMeetingDtms(rsvpDeadlineDtm)
  );

  preparation = {
    clubId: club.clubId,
    leader,
    member,
    lateMember,
    rsvpDeadlineDtm,
    closedMeeting,
    memberRsvpMeeting,
    oneTimeClub: { clubId: oneTimeClub.clubId, clubName: oneTimeClub.clubName, share: oneTimeShare, meeting: oneTimeMeeting },
  };
  await Promise.all([leaderPage, memberPage, lateMemberPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

test('참석으로 응답한다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member } = preparation;
  const apiPage = await openOtherPage();
  const meeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '참석할 회차의 책',
    maxAttendeeCount: MAX_ATTENDEE_COUNT,
  });
  await updateMyRsvpByApi(apiPage, leader, clubId, meeting.meetingId, 'ATTENDING');

  await loginAs(page, member);
  await openMeeting(page, clubId, meeting);
  const attending = myRsvpButton(page, TEXT.ATTENDING);
  const absent = myRsvpButton(page, TEXT.ABSENT);
  await expect(attending).toHaveAttribute('aria-pressed', 'false');
  await expect(absent).toHaveAttribute('aria-pressed', 'false');
  await expect(visibleText(page, TEXT.ATTENDEE_COUNT(1, MAX_ATTENDEE_COUNT, 0))).toBeVisible();
  await expect(memberRsvpChip(page, TEXT.ATTENDING_CHIP(1))).toBeChecked();
  await expect(memberItem(page, TEXT.ATTENDING, leader.account.nickname)).toBeVisible();
  await expect(memberItem(page, TEXT.ATTENDING, member.account.nickname)).toHaveCount(0);

  const updated = await clickRsvp(page, attending, API_PATH.MY_RSVP(clubId, meeting.meetingId));
  expect(await readData(updated)).toEqual(buildRsvp('ATTENDING'));
  await expect(page.getByText(TEXT.ATTENDING_UPDATED, { exact: true })).toBeVisible();
  await expect(attending).toHaveAttribute('aria-pressed', 'true');
  await expect(absent).toHaveAttribute('aria-pressed', 'false');
  await expect(visibleText(page, TEXT.ATTENDEE_COUNT(2, MAX_ATTENDEE_COUNT, 0))).toBeVisible();
  await expect(memberRsvpChip(page, TEXT.ATTENDING_CHIP(2))).toBeChecked();
  await expect(memberItem(page, TEXT.ATTENDING, member.account.nickname)).toBeVisible();
});

test('불참으로 바꾼다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member } = preparation;
  const meeting = await registerMeetingByApi(await openOtherPage(), leader, clubId, {
    daysFromNow: 5,
    bookTitle: '불참할 회차의 책',
    maxAttendeeCount: MAX_ATTENDEE_COUNT,
  });
  const myRsvpPath = API_PATH.MY_RSVP(clubId, meeting.meetingId);

  await loginAs(page, member);
  await openMeeting(page, clubId, meeting);
  const attending = myRsvpButton(page, TEXT.ATTENDING);
  const absent = myRsvpButton(page, TEXT.ABSENT);
  const attended = await readData(await clickRsvp(page, attending, myRsvpPath));
  expect(attended).toEqual(buildRsvp('ATTENDING'));
  await expect(attending).toHaveAttribute('aria-pressed', 'true');
  await expect(memberItem(page, TEXT.ATTENDING, member.account.nickname)).toBeVisible();

  const updated = await clickRsvp(page, absent, myRsvpPath);
  expect(await readData(updated)).toEqual(buildRsvp('ABSENT'));
  expect(updated.request().postDataJSON(), '앞 응답이 준 요청 번호를 그대로 싣는다').toEqual({
    rsvpStat: 'ABSENT',
    rsvpReqSeq: (attended as { nextRsvpReqSeq: number }).nextRsvpReqSeq,
  });
  await expect(page.getByText(TEXT.ABSENT_UPDATED, { exact: true })).toBeVisible();
  await expect(absent).toHaveAttribute('aria-pressed', 'true');
  await expect(attending).toHaveAttribute('aria-pressed', 'false');
  await expect(visibleText(page, TEXT.ATTENDEE_COUNT(0, MAX_ATTENDEE_COUNT, 0))).toBeVisible();
  await expect(memberRsvpChip(page, TEXT.ATTENDING_CHIP(0))).toBeVisible();
  await expect(memberItem(page, TEXT.ATTENDING, member.account.nickname)).toHaveCount(0);
  await memberRsvpChip(page, TEXT.ABSENT_CHIP(1)).click();
  await expect(memberItem(page, TEXT.ABSENT, member.account.nickname)).toBeVisible();
});

test('정원이 차면 대기로 응답된다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member, lateMember } = preparation;
  const apiPage = await openOtherPage();
  const meeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '정원이 찬 회차의 책',
    maxAttendeeCount: MIN_MAX_ATTENDEE_COUNT,
  });
  await updateMyRsvpByApi(apiPage, leader, clubId, meeting.meetingId, 'ATTENDING');
  await updateMyRsvpByApi(apiPage, member, clubId, meeting.meetingId, 'ATTENDING');

  await loginAs(page, lateMember);
  await openMeeting(page, clubId, meeting);
  await expect(visibleText(page, TEXT.ATTENDEE_COUNT(2, MIN_MAX_ATTENDEE_COUNT, 0))).toBeVisible();
  const waitingRegister = myRsvpButton(page, TEXT.WAITING_REGISTER);
  await expect(waitingRegister).toBeVisible();
  await expect(myRsvpButton(page, TEXT.ATTENDING)).toHaveCount(0);

  const updated = await clickRsvp(page, waitingRegister, API_PATH.MY_RSVP(clubId, meeting.meetingId));
  expect(await readData(updated)).toEqual(buildRsvp('WAITING', 1));
  await expect(page.getByText(TEXT.WAITING_UPDATED, { exact: true })).toBeVisible();
  await expect(visibleText(myRsvp(page), TEXT.WAITING_NO(1))).toBeVisible();
  await expect(myRsvpButton(page, TEXT.ABSENT)).toBeVisible();
  await expect(waitingRegister).toHaveCount(0);
  await expect(myRsvpButton(page, TEXT.ATTENDING)).toHaveCount(0);
  await expect(visibleText(page, TEXT.ATTENDEE_COUNT(2, MIN_MAX_ATTENDEE_COUNT, 1))).toBeVisible();

  await expect(memberRsvpChip(page, TEXT.ATTENDING_CHIP(2))).toBeChecked();
  const waitingTitle = memberRsvpSection(page).getByRole('heading', { name: TEXT.WAITING_TITLE(1), level: 3, exact: true });
  await expect(waitingTitle).toBeVisible();
  await expect(memberItem(page, TEXT.WAITING, lateMember.account.nickname)).toBeVisible();
  const attendingMember = memberItem(page, TEXT.ATTENDING, member.account.nickname);
  await expect(attendingMember).toBeVisible();
  await expect(memberItem(page, TEXT.ATTENDING, lateMember.account.nickname)).toHaveCount(0);
  const attendingBox = await attendingMember.boundingBox();
  const waitingTitleBox = await waitingTitle.boundingBox();
  expect(attendingBox, '참석자가 그려져야 위치를 잴 수 있다').not.toBeNull();
  expect(waitingTitleBox, '대기 구분이 그려져야 위치를 잴 수 있다').not.toBeNull();
  expect(waitingTitleBox!.y, '대기 구분은 참석자 아래다').toBeGreaterThanOrEqual(attendingBox!.y + attendingBox!.height);
});

test('자리가 나면 대기 1번이 참석이 된다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member, lateMember } = preparation;
  const apiPage = await openOtherPage();
  const meeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '자리가 날 회차의 책',
    maxAttendeeCount: MIN_MAX_ATTENDEE_COUNT,
  });
  await updateMyRsvpByApi(apiPage, leader, clubId, meeting.meetingId, 'ATTENDING');
  await updateMyRsvpByApi(apiPage, member, clubId, meeting.meetingId, 'ATTENDING');
  const waiting = await updateMyRsvpByApi(apiPage, lateMember, clubId, meeting.meetingId, 'ATTENDING');
  expect(waiting).toEqual(buildRsvp('WAITING', 1));

  const waitingPage = await openOtherPage();
  await loginAs(waitingPage, lateMember);
  await openMeeting(waitingPage, clubId, meeting);
  await expect(visibleText(myRsvp(waitingPage), TEXT.WAITING_NO(1))).toBeVisible();

  await loginAs(page, member);
  await openMeeting(page, clubId, meeting);
  await expect(myRsvpButton(page, TEXT.ATTENDING)).toHaveAttribute('aria-pressed', 'true');
  const updated = await clickRsvp(page, myRsvpButton(page, TEXT.ABSENT), API_PATH.MY_RSVP(clubId, meeting.meetingId));
  expect(await readData(updated)).toEqual(buildRsvp('ABSENT'));

  await openMeeting(waitingPage, clubId, meeting);
  await expect(myRsvpButton(waitingPage, TEXT.ATTENDING)).toHaveAttribute('aria-pressed', 'true');
  await expect(visibleText(myRsvp(waitingPage), TEXT.WAITING_NO(1))).toHaveCount(0);
  await expect(visibleText(waitingPage, TEXT.ATTENDEE_COUNT(2, MIN_MAX_ATTENDEE_COUNT, 0))).toBeVisible();
  await expect(memberItem(waitingPage, TEXT.ATTENDING, lateMember.account.nickname)).toBeVisible();
});

test('리마인드는 하루 1번 보낸다', async ({ page, openOtherPage }) => {
  // 보낸 뒤 한국 날짜가 바뀌면 버튼이 다시 활성이 되는 것이 맞는 동작이라 자정 직전에는 돌지 않는다
  const nowTm = getKstNow().slice(11, 16);
  test.skip(nowTm >= '23:55', `보낸 날과 확인하는 날이 갈릴 수 있다 (KST ${nowTm})`);
  const { clubId, leader, member } = preparation;
  const apiPage = await openOtherPage();
  const meeting = await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 5, bookTitle: '리마인드할 회차의 책' });
  await updateMyRsvpByApi(apiPage, leader, clubId, meeting.meetingId, 'ATTENDING');

  await loginAs(page, leader);
  await openMeeting(page, clubId, meeting);
  const noRsvpChip = memberRsvpSection(page).getByRole('radio', { name: /^미응답 \d+$/ });
  await expect(noRsvpChip).toBeVisible();
  const noRsvpCount = Number(((await noRsvpChip.textContent()) ?? '').match(/\d+/)?.[0]);
  expect(noRsvpCount, '모임장만 응답해 나머지 둘이 미응답이다').toBe(2);
  const reminderSend = memberRsvpSection(page).getByRole('button', { name: TEXT.REMINDER_SEND, exact: true });
  await expect(reminderSend).toBeEnabled();

  const sent = waitForApiResponse(page, 'POST', API_PATH.REMINDERS(clubId, meeting.meetingId));
  await reminderSend.click();
  expect(await readData(await sent)).toEqual({ reminderTargetCount: noRsvpCount });
  await expect(page.getByText(TEXT.REMINDER_SENT(noRsvpCount), { exact: true })).toBeVisible();
  await expect(reminderSend).toBeDisabled();
  await expect(reminderSend).toHaveAccessibleDescription(TEXT.REMINDER_ALREADY_SENT);
  await expect(visibleText(memberRsvpSection(page), TEXT.REMINDER_ALREADY_SENT)).toBeVisible();

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  await openMeeting(memberPage, clubId, meeting);
  await expect(memberRsvpChip(memberPage, TEXT.NO_RSVP_CHIP(noRsvpCount))).toBeVisible();
  await expect(memberPage.getByRole('button', { name: TEXT.REMINDER_SEND })).toHaveCount(0);

  const [soloClubId] = await registerClubsByApi(apiPage, leader, 1);
  const answeredMeeting = await registerMeetingByApi(apiPage, leader, soloClubId, {
    daysFromNow: 5,
    bookTitle: '모두 응답한 회차의 책',
  });
  await updateMyRsvpByApi(apiPage, leader, soloClubId, answeredMeeting.meetingId, 'ATTENDING');
  await openMeeting(page, soloClubId, answeredMeeting);
  await expect(memberRsvpChip(page, TEXT.NO_RSVP_CHIP(0))).toBeVisible();
  await expect(reminderSend).toBeDisabled();
  await expect(reminderSend).toHaveAccessibleDescription(TEXT.REMINDER_TARGET_EMPTY);
  await expect(visibleText(memberRsvpSection(page), TEXT.REMINDER_TARGET_EMPTY)).toBeVisible();
});

test('한 번 모임은 불참으로 바꾸기만 보인다', async ({ page, openOtherPage }) => {
  const { leader } = preparation;
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1, 'ONE_TIME');
  const meeting = await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 5, bookTitle: '한 번 모임의 책' });
  const myRsvpPath = API_PATH.MY_RSVP(clubId, meeting.meetingId);

  await loginAs(page, leader);
  await openMeeting(page, clubId, meeting);
  const absentUpdate = myRsvpButton(page, TEXT.ABSENT_UPDATE);
  const attendingAgain = myRsvpButton(page, TEXT.ATTENDING_AGAIN);
  await expect(visibleText(myRsvp(page), TEXT.ATTENDING)).toBeVisible();
  await expect(absentUpdate).toBeVisible();
  for (const name of [TEXT.ATTENDING, TEXT.ABSENT, TEXT.WAITING_REGISTER, TEXT.ATTENDING_AGAIN]) {
    await expect(myRsvpButton(page, name), `[${name}]`).toHaveCount(0);
  }
  await expect(visibleText(page, TEXT.ATTENDEE_COUNT(1, CLUB_MAX_MEMBER_COUNT, 0))).toBeVisible();

  expect(await readData(await clickRsvp(page, absentUpdate, myRsvpPath))).toEqual(buildRsvp('ABSENT'));
  await expect(page.getByText(TEXT.ABSENT_UPDATED, { exact: true })).toBeVisible();
  await expect(attendingAgain).toBeVisible();
  await expect(absentUpdate).toHaveCount(0);
  await expect(visibleText(myRsvp(page), TEXT.ABSENT)).toBeVisible();
  await expect(visibleText(page, TEXT.ATTENDEE_COUNT(0, CLUB_MAX_MEMBER_COUNT, 0))).toBeVisible();

  expect(await readData(await clickRsvp(page, attendingAgain, myRsvpPath))).toEqual(buildRsvp('ATTENDING'));
  await expect(absentUpdate).toBeVisible();
  await expect(visibleText(page, TEXT.ATTENDEE_COUNT(1, CLUB_MAX_MEMBER_COUNT, 0))).toBeVisible();
});

test('다른 탭에서 바뀐 뒤 옛 화면에서 누르면 저장하지 않고 회차를 다시 받는다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member } = preparation;
  const meeting = await registerMeetingByApi(await openOtherPage(), leader, clubId, {
    daysFromNow: 5,
    bookTitle: '두 탭으로 볼 회차의 책',
  });
  const myRsvpPath = API_PATH.MY_RSVP(clubId, meeting.meetingId);

  await loginAs(page, member);
  const otherTab = await page.context().newPage();
  await openMeeting(otherTab, clubId, meeting);
  // 화면은 60초마다 회차를 다시 받으므로, 옛 화면을 나중에 열어 그 안에 다른 탭의 응답과 이 탭의 클릭을 마친다
  await openMeeting(page, clubId, meeting);
  const attending = myRsvpButton(page, TEXT.ATTENDING);
  const absent = myRsvpButton(page, TEXT.ABSENT);
  expect(await readData(await clickRsvp(otherTab, myRsvpButton(otherTab, TEXT.ATTENDING), myRsvpPath))).toEqual(
    buildRsvp('ATTENDING')
  );
  await expect(attending, '옛 화면은 아직 응답 전이다').toHaveAttribute('aria-pressed', 'false');

  const refetched = waitForApiResponse(page, 'GET', API_PATH.MEETING(clubId, meeting.meetingId));
  const rejected = await clickRsvp(page, absent, myRsvpPath);
  expect(rejected.status()).toBe(409);
  expect(((await rejected.json()) as { code: string }).code).toBe(ERROR_CODE.RSVP_REQ_SEQ_MISMATCH);
  await expect(page.getByText(TEXT.RSVP_REQ_SEQ_MISMATCH, { exact: true })).toBeVisible();
  expect((await refetched).status()).toBe(200);
  await expect(attending).toHaveAttribute('aria-pressed', 'true');
  await expect(absent).toHaveAttribute('aria-pressed', 'false');

  expect(await readData(await clickRsvp(page, absent, myRsvpPath)), '다시 고르면 저장된다').toEqual(buildRsvp('ABSENT'));
  await expect(absent).toHaveAttribute('aria-pressed', 'true');
});

test('응답이 끊기면 다시 확인이 회차만 다시 받는다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member } = preparation;
  const meeting = await registerMeetingByApi(await openOtherPage(), leader, clubId, {
    daysFromNow: 5,
    bookTitle: '응답이 끊길 회차의 책',
  });
  const myRsvpPath = API_PATH.MY_RSVP(clubId, meeting.meetingId);
  await loginAs(page, member);
  await openMeeting(page, clubId, meeting);

  let putCount = 0;
  page.on('request', (request) => {
    if (request.method() === 'PUT' && new URL(request.url()).pathname === myRsvpPath) putCount += 1;
  });
  // 커밋 뒤 응답이 끊기는 상황은 실서버로 만들 수 없다. 첫 PUT 을 서버에 보내 처리시킨 뒤 응답만 버린다
  let isResponseDropped = false;
  await page.route(
    (url) => url.pathname === myRsvpPath,
    async (route) => {
      if (route.request().method() !== 'PUT' || isResponseDropped) return route.continue();
      isResponseDropped = true;
      const response = await route.fetch();
      expect(response.status(), '서버는 응답을 처리했다').toBe(200);
      await route.abort();
    }
  );
  await myRsvpButton(page, TEXT.ATTENDING).click();
  await expect(page.getByText(TEXT.UNKNOWN_RESULT, { exact: true })).toBeVisible();
  const retry = page.getByRole('button', { name: TEXT.RETRY, exact: true });
  await expect(retry).toBeVisible();

  const refetched = waitForApiResponse(page, 'GET', API_PATH.MEETING(clubId, meeting.meetingId));
  await retry.click();
  expect((await refetched).status()).toBe(200);
  await expect(myRsvpButton(page, TEXT.ATTENDING)).toHaveAttribute('aria-pressed', 'true');
  await expect(memberItem(page, TEXT.ATTENDING, member.account.nickname)).toBeVisible();
  expect(putCount, '다시 확인은 응답 요청을 다시 내지 않는다').toBe(1);
});

test('마감 뒤에는 응답 버튼이 비활성이다', async ({ page, openOtherPage }) => {
  const { clubId, member, closedMeeting, rsvpDeadlineDtm } = preparation;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(rsvpDeadlineDtm));
  await waitForRsvpClosed(await openOtherPage(), closedMeeting);

  await loginAs(page, member);
  await openMeeting(page, clubId, closedMeeting);
  const attending = myRsvpButton(page, TEXT.ATTENDING);
  await expect(attending).toBeDisabled();
  await expect(attending).toHaveAttribute('aria-pressed', 'true');
  await expect(myRsvpButton(page, TEXT.ABSENT)).toBeDisabled();
  await expect(visibleText(page, TEXT.RSVP_CLOSED)).toBeVisible();
});

test('마감 뒤 모임 관리자가 응답을 바꾼다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member, lateMember, memberRsvpMeeting, rsvpDeadlineDtm } = preparation;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(rsvpDeadlineDtm));
  await waitForRsvpClosed(await openOtherPage(), memberRsvpMeeting);
  const memberNickname = member.account.nickname;
  const lateMemberNickname = lateMember.account.nickname;
  const memberRsvpGroup = (nickname: string) =>
    memberRsvpSection(page).getByRole('group', { name: TEXT.MEMBER_RSVP_UPDATE(nickname), exact: true });

  await loginAs(page, leader);
  await openMeeting(page, clubId, memberRsvpMeeting);
  await expect(memberRsvpChip(page, TEXT.ATTENDING_CHIP(1))).toBeVisible();
  await memberRsvpChip(page, TEXT.ABSENT_CHIP(1)).click();
  await memberItem(page, TEXT.ABSENT, memberNickname)
    .getByRole('button', { name: TEXT.MEMBER_RSVP_UPDATE(memberNickname), exact: true })
    .click();
  const attending = memberRsvpGroup(memberNickname).getByRole('button', { name: TEXT.ATTENDING, exact: true });
  await expect(attending).toBeEnabled();
  const updated = await clickRsvp(page, attending, API_PATH.MEMBER_RSVP(clubId, memberRsvpMeeting.meetingId));
  expect(await readData(updated)).toEqual(buildRsvp('ATTENDING'));
  await expect(page.getByText(TEXT.MEMBER_RSVP_UPDATED(memberNickname), { exact: true })).toBeVisible();

  await expect(memberRsvpChip(page, TEXT.ABSENT_CHIP(0))).toBeVisible();
  await expect(memberItem(page, TEXT.ABSENT, memberNickname)).toHaveCount(0);
  await memberRsvpChip(page, TEXT.ATTENDING_CHIP(2)).click();
  await expect(memberItem(page, TEXT.ATTENDING, memberNickname)).toBeVisible();

  await memberRsvpChip(page, TEXT.NO_RSVP_CHIP(1)).click();
  await memberItem(page, TEXT.NO_RSVP, lateMemberNickname)
    .getByRole('button', { name: TEXT.MEMBER_RSVP_UPDATE(lateMemberNickname), exact: true })
    .click();
  const fullAttending = memberRsvpGroup(lateMemberNickname).getByRole('button', { name: TEXT.ATTENDING, exact: true });
  await expect(fullAttending).toBeDisabled();
  await expect(fullAttending).toHaveAccessibleDescription(TEXT.ATTENDEE_COUNT_EXCEEDED);
  await expect(visibleText(memberRsvpSection(page), TEXT.ATTENDEE_COUNT_EXCEEDED)).toBeVisible();
  await expect(memberRsvpGroup(lateMemberNickname).getByRole('button', { name: TEXT.ABSENT, exact: true })).toBeEnabled();
});

test('모바일 폭에서 하단 응답 바로 응답한다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member, closedMeeting, rsvpDeadlineDtm } = preparation;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(rsvpDeadlineDtm));
  const apiPage = await openOtherPage();
  const meeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '모바일로 응답할 회차의 책',
    maxAttendeeCount: MAX_ATTENDEE_COUNT,
    notice: Array.from({ length: 40 }, (_, index) => `${index + 1}째 줄 안내`).join('\n'),
  });
  const myRsvpPath = API_PATH.MY_RSVP(clubId, meeting.meetingId);

  await loginAs(page, member);
  await page.setViewportSize(MOBILE_VIEWPORT);
  await openMeeting(page, clubId, meeting);
  const attending = myRsvpButton(page, TEXT.ATTENDING);
  const absent = myRsvpButton(page, TEXT.ABSENT);
  await expect(attending).toBeVisible();
  await expect(absent).toBeVisible();

  await page.getByRole('main').getByRole('button', { name: TEXT.NOTICE_MORE, exact: true }).click();
  const readScrollableHeight = () =>
    page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  await expect.poll(readScrollableHeight, { message: '고정을 볼 만큼 스크롤이 생긴다' }).toBeGreaterThan(200);
  const readBarBottom = async () => {
    const box = await myRsvp(page).boundingBox();
    return box === null ? Number.NaN : Math.round(box.y + box.height);
  };
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  expect(await readBarBottom(), '맨 위에서 바의 아래 끝').toBe(MOBILE_VIEWPORT.height);
  await page.evaluate(() => window.scrollTo(0, 200));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(200);
  expect(await readBarBottom(), '스크롤한 뒤 바의 아래 끝').toBe(MOBILE_VIEWPORT.height);

  expect(await readData(await clickRsvp(page, attending, myRsvpPath))).toEqual(buildRsvp('ATTENDING'));
  await expect(page.getByText(TEXT.ATTENDING_UPDATED, { exact: true })).toBeVisible();
  await expect(attending).toHaveAttribute('aria-pressed', 'true');
  expect(await readData(await clickRsvp(page, absent, myRsvpPath))).toEqual(buildRsvp('ABSENT'));
  await expect(page.getByText(TEXT.ABSENT_UPDATED, { exact: true })).toBeVisible();
  await expect(absent).toHaveAttribute('aria-pressed', 'true');
  await expect(attending).toHaveAttribute('aria-pressed', 'false');

  const cancelledMeeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '취소된 모바일 회차의 책',
  });
  await cancelMeetingByApi(apiPage, leader, clubId, cancelledMeeting.meetingId);
  await openMeeting(page, clubId, cancelledMeeting);
  await expect(visibleText(page, TEXT.CANCELLED_TITLE)).toBeVisible();
  await expect(myRsvp(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: TEXT.ATTENDING, exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: TEXT.ABSENT, exact: true })).toHaveCount(0);

  await waitForRsvpClosed(apiPage, closedMeeting);
  await openMeeting(page, clubId, closedMeeting);
  await expect(attending).toBeDisabled();
  await expect(attending).toHaveAttribute('aria-pressed', 'true');
  await expect(absent).toBeDisabled();
  await expect(visibleText(myRsvp(page), TEXT.RSVP_CLOSED)).toBeVisible();
  expect(await readBarBottom(), '마감 뒤에도 바는 화면 아래에 있다').toBe(MOBILE_VIEWPORT.height);
});

test('시작한 한 번 모임은 초대로 들어올 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, oneTimeClub } = preparation;
  const { clubId, clubName, share, meeting } = oneTimeClub;
  const { startDtm } = meeting.requestBody;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(startDtm));
  await waitForMeetingStat(await openOtherPage(), leader, clubId, meeting.meetingId, {
    meetingStat: 'RECORD_OPEN',
    dtm: startDtm,
  });

  await signupOtherUserThroughScreen(page, testInfo, '오투이');
  await openInvitePage(page, share.inviteLinkPath, clubName);
  const joinByLink = page.getByRole('button', { name: TEXT.JOIN_BY_LINK, exact: true });
  await expect(joinByLink).toBeDisabled();
  await expect(joinByLink).toHaveAccessibleDescription(TEXT.RECRUIT_CLOSED);
  await expect(visibleText(page, TEXT.RECRUIT_CLOSED)).toBeVisible();

  const dialog = await openInviteCodeConfirmDialog(page);
  expect((await submitInviteCode(page, dialog, share.inviteCode)).status, '코드 확인 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/invite/code');
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
  const joinByCode = page.getByRole('button', { name: TEXT.JOIN_BY_CODE, exact: true });
  await expect(joinByCode).toBeDisabled();
  await expect(joinByCode).toHaveAccessibleDescription(TEXT.RECRUIT_CLOSED);
});
