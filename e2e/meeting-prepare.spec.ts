import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { BACKEND_SKIP_REASON, buildHeaders, isBackendLive, isPost } from './helpers/backend';
import { loginAs, loginByApi, signupClubTestAccountThroughScreen, type ClubTestAccount } from './helpers/club';
import { joinClubByInviteLinkByApi, signupClubTestAccountsByApi } from './helpers/club-member';
import { CLUB_SERVICE_SKIP_REASON, isClubServiceConfigured, prepareMeetingsByApi } from './helpers/club-service';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  addMinutesToDtm,
  registerMeetingWithDtmsByApi,
  registerRegularClubByApi,
  toDtText,
  toKstDayOfWeek,
  toMeetingDtmRangeText,
  toMeetingDtmText,
  toTmText,
  type RegisteredMeeting,
} from './helpers/meeting';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  getRemainingMs,
  waitForMeetingStat,
} from './helpers/rsvp';

const API_PATH = {
  MEETINGS: (clubId: number) => `/v1/clubs/${clubId}/meetings`,
  MEETING: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}`,
  MEETING_RSVP_OPEN: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/open-rsvp`,
} as const;

const ROUTE = {
  HOME: '/',
  MY_CLUBS: '/clubs/me',
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MEETINGS: (clubId: number) => `/clubs/${clubId}/meetings`,
  MEETING: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}`,
  MEETING_UPDATE: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}/edit`,
} as const;

const TEXT = {
  PREPARING: '준비 중',
  RSVP_OPEN: '응답 받는 중',
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  BOOK_CHOOSE: '책 정하기',
  MEETING_DELETE: '이 회차 지우기',

  MEETING_PERIOD: '회차 구분',
  UPCOMING_CHIP: (count: number) => `예정 ${count}`,
  UPCOMING_EMPTY: '예정된 회차가 없어요',
  ROW_BOOK_UNDECIDED: '책 미정',
  ROW_META: (dtmText: string) => `${dtmText} · 모임 관리자에게만 보여요`,
  ROW_BEFORE_RSVP: '응답 전',

  FORM_TITLE: (meetingNo: number) => `${meetingNo}회차 준비`,
  FORM_SUBMIT: '응답 받기 시작',
  FORM_BOOK_REQUIRED: '책을 정하면 [응답 받기 시작]을 누를 수 있어요',
  FORM_DT: '날짜',
  FORM_START_TM: '시작',
  FORM_END_TM: '끝',
  FORM_PLACE: '장소',
  FORM_MAX_ATTENDEE_COUNT: '정원',
  FORM_RSVP_DEADLINE: '응답 마감',
  FORM_PRESENTER: '발제자',
  FORM_PRESENTER_MYSELF: (nickname: string) => `${nickname} (나)`,
  FORM_NOTICE: '안내문 (선택)',
  BOOK_SEARCH: '책 찾기',
  BOOK_QUERY: '책 검색어',

  DETAIL_TITLE: '책 준비 중',
  DETAIL_GUIDE: '모임 관리자만 보여요. 책을 정하면 응답을 받을 수 있어요',
  DETAIL_PRESENTER: '발제자',
  DETAIL_PRESENTER_UNDECIDED: '정하지 않음',
  DETAIL_SKIP_GUIDE: '모임 시작 전까지 책을 정하지 않으면 이 회차는 건너뛰어요',
  MY_RSVP: '내 응답',
  ATTENDING: '참석',
  ABSENT: '불참',
  MEETING_UPDATE: '회차 수정',
  KAKAO_SHARE: '카카오톡 공유',

  DELETE_ALERT_TITLE: (dt: string) => `${toDtText(dt)} 회차를 지울까요?`,
  DELETE_ALERT_DESCRIPTION: /아직 응답을 받지 않아서\s*모임원에게 알림은 가지 않아요\./,
  REGULAR_SCHEDULE_DELETE: '정기 일정도 끝낼게요',
  REGULAR_SCHEDULE_DELETE_GUIDE: '다음 회차를 더 만들지 않아요',
  BACK: '돌아가기',
  DELETE_CONFIRM: '지우기',
  MEETING_DELETED: (dt: string) => `${toDtText(dt)} 회차를 지웠어요`,
  REGULAR_SCHEDULE_DELETED: '정기 일정을 끝냈어요',

  NEXT_MEETING: '다음 모임',
  NEXT_MEETING_PREPARING: (dt: string) => `다음 모임 ${toDtText(dt, { hasDayOfWeek: true })} · 책 준비 중`,
  NOT_FOUND: '페이지를 찾을 수 없어요',
  CLUB_MANAGER_REQUIRED: '모임 관리자만 열 수 있어요',

  UPCOMING_MEETING: '다가오는 회차',
  CALENDAR: '달력',
  PREV_MONTH: '이전 달',
  NEXT_MONTH: '다음 달',
  NO_RSVP: '미응답',
  TODAY: '오늘',
  SELECTED_DT: '고른 날',
  SELECTED_DT_TITLE: (dt: string) => `${toDtText(dt)} 모임 1개`,
  RSVP_DEADLINE: (dtmText: string) => `응답 마감 ${dtmText}`,
  MEETING_DETAIL: '회차 상세 보기',
} as const;

const ERROR_CODE = { MEETING_NOT_FOUND: '200015' } as const;

const START_TM = '19:30';
const END_TM = '21:30';
const PLACE = '이투이 책방 2층';
const MAX_ATTENDEE_COUNT = 10;
const DAY_MINUTES = 24 * 60;
const DAYS_PER_WEEK = 7;
// 이미 시작한 회차의 날짜에서 센 날수다. 셋이 서로 다른 날이라야 홈 달력에서 모임마다 가려 본다
const UPCOMING_DAYS = 2;
const PREPARING_DAYS = 3;
const LISTED_PREPARING_DAYS = 4;
const STARTED_MEETING_NO = 1;
const PREPARING_MEETING_NO = STARTED_MEETING_NO + 1;
const COVER_ICON_SIZE = 48;
const CALENDAR_MONTH_PATTERN = /^\d{4}년 \d{1,2}월$/;
// 흐린 점은 바탕색의 불투명도 60% 다. 브라우저는 색 공간에 따라 'rgba(…, 0.6)' 이나 'oklab(… / 0.6)' 으로 준다
const FAINT_COLOR_PATTERN = /[,/] ?0\.6\)$/;
const TEST_TIMEOUT_MS = 180_000;
const PREPARATION_TIMEOUT_MS = 300_000;

interface StartedClub {
  owner: ClubTestAccount;
  clubId: number;
  clubName: string;
  startedMeetingId: number;
  preparingDt: string;
}

interface PreparingMeeting extends StartedClub {
  meetingId: number;
}

interface Preparation {
  member: ClubTestAccount;
  preparingOnly: PreparingMeeting;
  listed: PreparingMeeting;
  upcoming: RegisteredMeeting;
  toOpen: PreparingMeeting;
  toDelete: PreparingMeeting;
  toDeleteWithSchedule: PreparingMeeting;
}

let preparation: Preparation;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
test.skip(!isClubServiceConfigured(), CLUB_SERVICE_SKIP_REASON);

function addDaysToDt(dt: string, days: number): string {
  return addMinutesToDtm(`${dt}T00:00:00`, days * DAY_MINUTES).slice(0, 10);
}

const toStartDtm = (dt: string): string => `${dt}T${START_TM}:00`;
const toEndDtm = (dt: string): string => `${dt}T${END_TM}:00`;
const toRsvpDeadlineDtm = (dt: string): string => toStartDtm(addDaysToDt(dt, -1));

async function readPreparingMeeting(apiPage: Page, club: StartedClub): Promise<PreparingMeeting> {
  const accessToken = await loginByApi(apiPage, club.owner);
  const response = await apiPage.request.get(`${club.owner.apiOrigin}${API_PATH.MEETINGS(club.clubId)}`, {
    params: { meetingPeriod: 'UPCOMING', page: 1 },
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `회차 목록 응답 ${await response.text()}`).toBe(200);
  const { data } = (await response.json()) as { data: { list: { meetingId: number; meetingStat: string }[] } };
  const preparingList = data.list.filter(({ meetingStat }) => meetingStat === 'PREPARING');
  expect(preparingList, `'${club.clubName}' 의 준비 중 회차`).toHaveLength(1);
  return { ...club, meetingId: preparingList[0].meetingId };
}

// 시작 시각은 실제로 지나야 온다. 모든 모임의 직전 회차를 같은 시각에 시작하게 해 한 번만 기다린다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [signupPage, apiPage] = [await openPage(), await openPage()];
  const leader = await signupClubTestAccountThroughScreen(signupPage, testInfo);
  // 상태를 바꾸는 시험의 모임은 다른 계정의 것이라 읽기만 하는 시험의 달력에 섞이지 않는다
  const [otherLeader, member] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, ['삼투이', '사투이']);

  const startedDtms = buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm());
  const startedDt = startedDtms.startDtm.slice(0, 10);
  test.setTimeout(PREPARATION_TIMEOUT_MS + getRemainingMs(startedDtms.startDtm));
  const registerStartedClub = async (owner: ClubTestAccount, clubName: string, preparingDays: number): Promise<StartedClub> => {
    // 정기 요일이 시작한 날에서 이레 안의 요일이라, 그 회차 다음의 정기 날짜가 바로 이날이다
    const preparingDt = addDaysToDt(startedDt, preparingDays);
    const clubId = await registerRegularClubByApi(apiPage, owner, {
      clubName,
      meetingMethod: 'OFFLINE',
      dayOfWeek: toKstDayOfWeek(preparingDt),
      startTm: START_TM,
      endTm: END_TM,
      defaultPlace: PLACE,
    });
    const { meetingId } = await registerMeetingWithDtmsByApi(
      apiPage,
      owner,
      clubId,
      { bookTitle: '이미 시작한 회차의 책', maxAttendeeCount: MAX_ATTENDEE_COUNT },
      startedDtms
    );
    return { owner, clubId, clubName, startedMeetingId: meetingId, preparingDt };
  };
  const preparingOnly = await registerStartedClub(leader, '책을 기다리는 모임', PREPARING_DAYS);
  const listed = await registerStartedClub(leader, '예정이 함께 있는 모임', LISTED_PREPARING_DAYS);
  const toOpen = await registerStartedClub(otherLeader, '응답을 열 모임', PREPARING_DAYS);
  const toDelete = await registerStartedClub(otherLeader, '회차를 지울 모임', PREPARING_DAYS);
  const toDeleteWithSchedule = await registerStartedClub(otherLeader, '일정을 끝낼 모임', PREPARING_DAYS);
  for (const { clubId } of [preparingOnly, listed]) await joinClubByInviteLinkByApi(apiPage, leader, clubId, [member]);

  await waitForMeetingStat(apiPage, otherLeader, toDeleteWithSchedule.clubId, toDeleteWithSchedule.startedMeetingId, {
    meetingStat: 'RECORD_OPEN',
    dtm: startedDtms.startDtm,
  });
  await prepareMeetingsByApi();
  preparation = {
    member,
    preparingOnly: await readPreparingMeeting(apiPage, preparingOnly),
    listed: await readPreparingMeeting(apiPage, listed),
    toOpen: await readPreparingMeeting(apiPage, toOpen),
    toDelete: await readPreparingMeeting(apiPage, toDelete),
    toDeleteWithSchedule: await readPreparingMeeting(apiPage, toDeleteWithSchedule),
    // 시작하지 않은 회차가 있으면 자동 준비가 돌지 않으므로 준비 중 회차가 생긴 뒤에 만든다
    upcoming: await registerMeetingWithDtmsByApi(
      apiPage,
      leader,
      listed.clubId,
      { bookTitle: '먼저 열린 회차의 책' },
      {
        startDtm: toStartDtm(addDaysToDt(startedDt, UPCOMING_DAYS)),
        endDtm: toEndDtm(addDaysToDt(startedDt, UPCOMING_DAYS)),
        rsvpDeadlineDtm: `${addDaysToDt(startedDt, UPCOMING_DAYS)}T00:00:00`,
      }
    ),
  };
  await Promise.all([signupPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

async function openMeetings(page: Page, clubId: number): Promise<Locator> {
  await page.goto(ROUTE.MEETINGS(clubId));
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('radiogroup', { name: TEXT.MEETING_PERIOD })).toBeVisible();
  return main;
}

async function openMeeting(page: Page, clubId: number, meetingId: number, title: string): Promise<Locator> {
  await page.goto(ROUTE.MEETING(clubId, meetingId));
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: title, level: 2 })).toBeVisible();
  return main;
}

function openPreparingMeeting(page: Page, { clubId, meetingId }: PreparingMeeting): Promise<Locator> {
  return openMeeting(page, clubId, meetingId, TEXT.DETAIL_TITLE);
}

async function expectMeetingOpenRsvpForm(page: Page, { clubId, meetingId }: PreparingMeeting): Promise<Locator> {
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_UPDATE(clubId, meetingId));
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: TEXT.FORM_TITLE(PREPARING_MEETING_NO), exact: true })).toBeVisible();
  return main;
}

function readTextColor(locator: Locator): Promise<string> {
  return locator.evaluate((element) => window.getComputedStyle(element).color);
}

// 책 대역은 검색어 뒤에 번호를 붙인 책을 준다
async function chooseBook(page: Page, main: Locator, query: string): Promise<string> {
  const bookTitle = `${query} 1`;
  await main.getByRole('button', { name: TEXT.BOOK_SEARCH, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: TEXT.BOOK_SEARCH });
  const queryInput = dialog.getByRole('textbox', { name: TEXT.BOOK_QUERY });
  await queryInput.fill(query);
  await queryInput.press('Enter');
  await dialog.getByRole('button').filter({ has: page.getByText(bookTitle, { exact: true }) }).click();
  await expect(dialog).toBeHidden();
  await expect(main.getByText(bookTitle, { exact: true })).toBeVisible();
  return bookTitle;
}

async function openDeleteAlert(page: Page, { preparingDt }: PreparingMeeting): Promise<Locator> {
  await page.getByRole('main').getByRole('button', { name: TEXT.MEETING_DELETE, exact: true }).click();
  const alert = page.getByRole('alertdialog', { name: TEXT.DELETE_ALERT_TITLE(preparingDt), exact: true });
  await expect(alert).toBeVisible();
  await expect(alert).toHaveAccessibleDescription(TEXT.DELETE_ALERT_DESCRIPTION);
  await expect(regularScheduleDeleteCheckbox(alert)).not.toBeChecked();
  await expect(regularScheduleDeleteCheckbox(alert)).toHaveAccessibleDescription(TEXT.REGULAR_SCHEDULE_DELETE_GUIDE);
  await expect(alert.getByRole('button')).toHaveText([TEXT.BACK, TEXT.DELETE_CONFIRM]);
  return alert;
}

function regularScheduleDeleteCheckbox(alert: Locator): Locator {
  return alert.getByRole('checkbox', { name: TEXT.REGULAR_SCHEDULE_DELETE, exact: true });
}

async function confirmDelete(page: Page, alert: Locator, { clubId, meetingId }: PreparingMeeting): Promise<Response> {
  const deleted = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' &&
      new URL(response.url()).pathname === API_PATH.MEETING(clubId, meetingId)
  );
  await alert.getByRole('button', { name: TEXT.DELETE_CONFIRM, exact: true }).click();
  const response = await deleted;
  expect(response.status(), '준비 중 회차 지우기 응답').toBe(200);
  return response;
}

function readDeleteRegularSchedule(response: Response): boolean {
  return new URL(response.url()).searchParams.get('deleteRegularSchedule') === 'true';
}

async function openHomeCalendar(page: Page): Promise<Locator> {
  await page.goto(ROUTE.HOME);
  await waitForHydration(page);
  const section = page.getByRole('region', { name: TEXT.UPCOMING_MEETING, exact: true });
  await section.getByRole('radio', { name: TEXT.CALENDAR, exact: true }).click();
  await expect(section.getByText(CALENDAR_MONTH_PATTERN)).toBeVisible();
  return section;
}

// 실행하는 날에 따라 회차가 이번 달과 다음 달에 갈리므로 날을 보기 전에 그달을 연다
async function moveToMonth(section: Locator, dt: string): Promise<void> {
  const [year, month] = dt.split('-').map(Number);
  const openedMonthText = (await section.getByText(CALENDAR_MONTH_PATTERN).textContent()) ?? '';
  const [openedYear, openedMonth] = (openedMonthText.match(/\d+/g) ?? []).map(Number);
  const moveCount = (year - openedYear) * 12 + (month - openedMonth);
  for (let index = 0; index < Math.abs(moveCount); index += 1) {
    await section.getByRole('button', { name: moveCount > 0 ? TEXT.NEXT_MONTH : TEXT.PREV_MONTH }).click();
  }
  await expect(section.getByText(`${year}년 ${month}월`, { exact: true })).toBeVisible();
}

function calendarDay(section: Locator, dt: string, meetingLabel = ''): Locator {
  const dayText = toDtText(dt, { hasDayOfWeek: true }).replace(/\((.)\)$/, ' $1요일');
  return section.getByRole('button', { name: `${dayText}${meetingLabel}`, exact: true });
}

function readDotColorList(day: Locator): Promise<string[]> {
  return day.evaluate((button) =>
    [...button.querySelectorAll('*')]
      .filter((element) => element.textContent === '')
      .map((element) => window.getComputedStyle(element).backgroundColor)
      .filter((color) => color !== 'rgba(0, 0, 0, 0)')
  );
}

function legendItemList(page: Page, section: Locator): Locator {
  return section
    .getByRole('list')
    .filter({ has: page.getByText(TEXT.SELECTED_DT, { exact: true }) })
    .getByRole('listitem');
}

test('준비 중 회차는 모임 관리자에게만 보인다', async ({ page, openOtherPage }) => {
  const { member, listed, upcoming } = preparation;
  await loginAs(page, listed.owner);
  const main = await openMeetings(page, listed.clubId);
  await expect(main.getByRole('radio', { name: TEXT.UPCOMING_CHIP(2), exact: true })).toBeChecked();
  const rowList = main.getByRole('listitem');
  await expect(rowList).toHaveCount(2);
  // 예정 회차가 더 가까운 날이라 날짜순이면 준비 중 회차가 둘째다
  const [preparingRow, upcomingRow] = [rowList.nth(0), rowList.nth(1)];
  await expect(preparingRow.getByText(TEXT.PREPARING, { exact: true })).toBeVisible();
  await expect(preparingRow).toContainText(TEXT.ROW_BOOK_UNDECIDED);
  await expect(
    preparingRow.getByText(TEXT.ROW_META(toMeetingDtmText(toStartDtm(listed.preparingDt))), { exact: true })
  ).toBeVisible();
  await expect(preparingRow.getByText(TEXT.ROW_BEFORE_RSVP, { exact: true })).toBeVisible();
  await expect(preparingRow.getByRole('link', { name: TEXT.BOOK_CHOOSE, exact: true })).toHaveAttribute(
    'href',
    ROUTE.MEETING_UPDATE(listed.clubId, listed.meetingId)
  );
  await expect(upcomingRow).toContainText(upcoming.requestBody.bookTitle);
  const preparingColor = await readTextColor(preparingRow.getByText(TEXT.MEETING_NO(PREPARING_MEETING_NO), { exact: true }));
  const upcomingColor = await readTextColor(upcomingRow.getByText(TEXT.MEETING_NO(PREPARING_MEETING_NO + 1), { exact: true }));
  expect(preparingColor, '준비 중 행의 회차 번호는 다른 행보다 흐리다').not.toBe(upcomingColor);

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  const memberMain = await openMeetings(memberPage, listed.clubId);
  await expect(memberMain.getByRole('listitem').filter({ hasText: upcoming.requestBody.bookTitle })).toBeVisible();
  await expect(memberMain.getByRole('listitem')).toHaveCount(1);
  await expect(memberMain.getByRole('radio', { name: TEXT.UPCOMING_CHIP(1), exact: true })).toBeChecked();
  await expect(memberMain.getByText(TEXT.PREPARING, { exact: true })).toHaveCount(0);
});

test('책을 정해 응답을 연다', async ({ page }) => {
  const { toOpen } = preparation;
  const { owner, clubId, meetingId, preparingDt } = toOpen;
  await loginAs(page, owner);
  const meetings = await openMeetings(page, clubId);
  await meetings.getByRole('listitem').getByRole('link', { name: TEXT.BOOK_CHOOSE, exact: true }).click();

  const main = await expectMeetingOpenRsvpForm(page, toOpen);
  const submit = main.getByRole('button', { name: TEXT.FORM_SUBMIT, exact: true });
  await expect(submit).toBeDisabled();
  await expect(main.getByText(TEXT.FORM_BOOK_REQUIRED, { exact: true })).toBeVisible();
  await expect(main.getByRole('combobox', { name: TEXT.FORM_PRESENTER, exact: true })).toHaveText(
    TEXT.FORM_PRESENTER_MYSELF(owner.account.nickname)
  );
  await expect(main.getByRole('button', { name: TEXT.FORM_DT, exact: true })).toHaveText(
    toDtText(preparingDt, { hasDayOfWeek: true })
  );
  await expect(main.getByRole('combobox', { name: TEXT.FORM_START_TM, exact: true })).toHaveText(toTmText(START_TM));
  await expect(main.getByRole('combobox', { name: TEXT.FORM_END_TM, exact: true })).toHaveText(toTmText(END_TM));
  await expect(main.getByRole('textbox', { name: TEXT.FORM_PLACE, exact: true })).toHaveValue(PLACE);
  await expect(main.getByRole('textbox', { name: TEXT.FORM_MAX_ATTENDEE_COUNT, exact: true })).toHaveValue(
    String(MAX_ATTENDEE_COUNT)
  );
  await expect(main.getByRole('button', { name: TEXT.FORM_RSVP_DEADLINE, exact: true })).toHaveText(
    toMeetingDtmText(toRsvpDeadlineDtm(preparingDt))
  );
  await expect(main.getByRole('textbox', { name: TEXT.FORM_NOTICE })).toHaveValue('');

  const bookTitle = await chooseBook(page, main, '준비한책');
  await expect(submit).toBeEnabled();
  await expect(main.getByText(TEXT.FORM_BOOK_REQUIRED, { exact: true })).toHaveCount(0);
  const opened = page.waitForResponse((response) => isPost(response, API_PATH.MEETING_RSVP_OPEN(clubId, meetingId)));
  await submit.click();
  expect((await opened).status(), '응답 받기 시작 응답').toBe(200);

  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await expect(main.getByRole('heading', { name: bookTitle, level: 2 })).toBeVisible();
  await expect(visibleText(main, TEXT.RSVP_OPEN)).toBeVisible();
  await expect(visibleText(main, toMeetingDtmRangeText(toStartDtm(preparingDt), toEndDtm(preparingDt)))).toBeVisible();
  await expect(main.getByText(TEXT.PREPARING, { exact: true })).toHaveCount(0);
});

test('준비 중 회차를 지운다', async ({ page }) => {
  const { toDelete } = preparation;
  const { owner, clubId, meetingId, preparingDt } = toDelete;
  await loginAs(page, owner);
  await page.goto(ROUTE.MEETING_UPDATE(clubId, meetingId));
  await expectMeetingOpenRsvpForm(page, toDelete);

  const deleted = await confirmDelete(page, await openDeleteAlert(page, toDelete), toDelete);
  await expect(page.getByText(TEXT.MEETING_DELETED(preparingDt), { exact: true })).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETINGS(clubId));
  expect(readDeleteRegularSchedule(deleted), '정기 일정은 끝내지 않는다').toBe(false);

  const nextDt = addDaysToDt(preparingDt, DAYS_PER_WEEK);
  const rowList = page.getByRole('main').getByRole('listitem');
  await expect(rowList.getByText(TEXT.ROW_META(toMeetingDtmText(toStartDtm(nextDt))), { exact: true })).toBeVisible();
  await expect(rowList).toHaveCount(1);
  await expect(rowList.getByText(TEXT.PREPARING, { exact: true })).toBeVisible();
  await expect(rowList.getByText(TEXT.MEETING_NO(PREPARING_MEETING_NO), { exact: true })).toBeVisible();
});

test('지우면서 정기 일정을 끝낸다', async ({ page }) => {
  const { toDeleteWithSchedule } = preparation;
  const { owner, clubId, preparingDt } = toDeleteWithSchedule;
  await loginAs(page, owner);
  await openPreparingMeeting(page, toDeleteWithSchedule);

  const alert = await openDeleteAlert(page, toDeleteWithSchedule);
  // 이름표의 누르는 영역이 상자 전체를 덮어 체크박스 요소를 바로 누르면 가려진 것으로 판정된다
  await alert.getByText(TEXT.REGULAR_SCHEDULE_DELETE, { exact: true }).click();
  await expect(regularScheduleDeleteCheckbox(alert)).toBeChecked();
  const deleted = await confirmDelete(page, alert, toDeleteWithSchedule);
  await expect(page.getByText(TEXT.REGULAR_SCHEDULE_DELETED, { exact: true })).toBeVisible();
  await expect(page.getByText(TEXT.MEETING_DELETED(preparingDt), { exact: true })).toHaveCount(0);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETINGS(clubId));
  expect(readDeleteRegularSchedule(deleted), '정기 일정도 끝낸다').toBe(true);

  // 빈 상태 문구는 목록 응답이 온 뒤에만 그려진다. 새로 연 화면에서도 보아 지운 직후의 캐시만 본 것이 아니게 한다
  await expect(page.getByRole('main').getByText(TEXT.UPCOMING_EMPTY, { exact: true })).toBeVisible();
  const main = await openMeetings(page, clubId);
  await expect(main.getByText(TEXT.UPCOMING_EMPTY, { exact: true })).toBeVisible();
  await expect(main.getByRole('radio', { name: TEXT.UPCOMING_CHIP(0), exact: true })).toBeChecked();
  await expect(main.getByText(TEXT.PREPARING, { exact: true })).toHaveCount(0);
});

test('준비 중 회차 상세에는 응답 버튼이 없다', async ({ page }) => {
  const { preparingOnly, listed, upcoming } = preparation;
  const { owner, clubId, meetingId, preparingDt } = preparingOnly;
  await loginAs(page, owner);
  const main = page.getByRole('main');
  const rsvpOpenOnlyList = [
    main.getByRole('region', { name: TEXT.MY_RSVP, exact: true }),
    main.getByRole('button', { name: TEXT.ATTENDING, exact: true }),
    main.getByRole('button', { name: TEXT.ABSENT, exact: true }),
    main.getByRole('button', { name: TEXT.KAKAO_SHARE, exact: true }),
    main.getByRole('link', { name: TEXT.MEETING_UPDATE, exact: true }),
  ];
  // 이름이 달라졌을 때 '없다' 가 저절로 통과하지 않도록 응답을 받는 회차에서 먼저 있는 것을 본다
  await openMeeting(page, listed.clubId, upcoming.meetingId, upcoming.requestBody.bookTitle);
  for (const locator of rsvpOpenOnlyList) await expect(locator).toBeVisible();

  await openPreparingMeeting(page, preparingOnly);
  for (const locator of rsvpOpenOnlyList) await expect(locator).toHaveCount(0);
  await expect(visibleText(main, TEXT.PREPARING)).toBeVisible();
  await expect(visibleText(main, TEXT.MEETING_NO(PREPARING_MEETING_NO))).toBeVisible();
  await expect(visibleText(main, TEXT.DETAIL_GUIDE)).toBeVisible();
  await expect(visibleText(main, toMeetingDtmRangeText(toStartDtm(preparingDt), toEndDtm(preparingDt)))).toBeVisible();
  await expect(visibleText(main, TEXT.DETAIL_SKIP_GUIDE)).toBeVisible();
  const presenter = main.locator('dt', { hasText: new RegExp(`^${TEXT.DETAIL_PRESENTER}$`) }).filter({ visible: true });
  await expect(presenter.locator('xpath=following-sibling::dd')).toHaveText(TEXT.DETAIL_PRESENTER_UNDECIDED);

  // 표지 그림은 꾸밈이라 이름이 없다. 회차 머리 안의 그림이 48 아이콘 하나뿐인지로 빈 표지를 본다
  const meetingHeader = main.getByRole('heading', { name: TEXT.DETAIL_TITLE, level: 2 }).locator('xpath=../..');
  const coverIcon = meetingHeader.locator('svg, img');
  await expect(coverIcon).toHaveCount(1);
  expect(await coverIcon.boundingBox()).toMatchObject({ width: COVER_ICON_SIZE, height: COVER_ICON_SIZE });

  const alert = await openDeleteAlert(page, preparingOnly);
  await alert.getByRole('button', { name: TEXT.BACK, exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await main.getByRole('link', { name: TEXT.BOOK_CHOOSE, exact: true }).click();
  await expectMeetingOpenRsvpForm(page, preparingOnly);
});

test('모임원에게 책 준비 중으로 보인다', async ({ page, openOtherPage }) => {
  const { member, preparingOnly } = preparation;
  const { owner, clubId, meetingId, clubName, preparingDt } = preparingOnly;
  const memberPage = await openOtherPage();
  await loginAs(page, owner);
  await loginAs(memberPage, member);
  const nextMeetingText = TEXT.NEXT_MEETING_PREPARING(preparingDt);

  for (const clubPage of [page, memberPage]) {
    const main = clubPage.getByRole('main');
    await clubPage.goto(ROUTE.MY_CLUBS);
    const card = main.getByRole('tabpanel').getByRole('link', { name: new RegExp(clubName) });
    await expect(card.getByText(nextMeetingText, { exact: true })).toBeVisible();
    await expect(card).toHaveAttribute('href', ROUTE.CLUB_HOME(clubId));

    await clubPage.goto(ROUTE.CLUB_HOME(clubId));
    const nextMeeting = main.getByRole('region', { name: TEXT.NEXT_MEETING, exact: true });
    await expect(nextMeeting.getByText(nextMeetingText, { exact: true })).toBeVisible();
    if (clubPage === page) {
      await expect(nextMeeting.getByRole('link', { name: TEXT.BOOK_CHOOSE, exact: true })).toHaveAttribute(
        'href',
        ROUTE.MEETING_UPDATE(clubId, meetingId)
      );
    } else {
      await expect(nextMeeting.getByRole('link')).toHaveCount(0);
      await expect(nextMeeting.getByRole('button')).toHaveCount(0);
    }
  }
});

test('모임원은 준비 중 회차를 열 수 없다', async ({ page }) => {
  const { member, preparingOnly } = preparation;
  const { clubId, meetingId } = preparingOnly;
  await loginAs(page, member);

  const received = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname === API_PATH.MEETING(clubId, meetingId) &&
      response.status() !== 401
  );
  await page.goto(ROUTE.MEETING(clubId, meetingId));
  const response = await received;
  expect(response.status(), '모임원의 회차 상세 응답').toBe(404);
  expect(((await response.json()) as { code: string }).code).toBe(ERROR_CODE.MEETING_NOT_FOUND);
  await expect(page.getByRole('heading', { name: TEXT.NOT_FOUND, level: 1 })).toBeVisible();

  await page.goto(ROUTE.MEETING_UPDATE(clubId, meetingId));
  await expect(page.getByRole('heading', { name: TEXT.CLUB_MANAGER_REQUIRED, level: 1 })).toBeVisible();
});

test('달력의 흐린 점은 모임 관리자에게만 보인다', async ({ page, openOtherPage }) => {
  const { member, preparingOnly, upcoming } = preparation;
  const { owner, clubId, meetingId, clubName, preparingDt } = preparingOnly;
  await loginAs(page, owner);
  const section = await openHomeCalendar(page);
  await moveToMonth(section, preparingDt);
  const preparingDay = calendarDay(section, preparingDt, `, 모임 1개, ${TEXT.PREPARING}`);
  await expect(preparingDay).toBeVisible();
  expect(await readDotColorList(preparingDay), '준비 중 회차의 흐린 점').toEqual([expect.stringMatching(FAINT_COLOR_PATTERN)]);
  await expect(legendItemList(page, section)).toHaveText([
    TEXT.ATTENDING,
    TEXT.NO_RSVP,
    TEXT.PREPARING,
    TEXT.TODAY,
    TEXT.SELECTED_DT,
  ]);

  await preparingDay.click();
  await expect(section.getByRole('heading', { name: TEXT.SELECTED_DT_TITLE(preparingDt), exact: true })).toBeVisible();
  const card = section.getByRole('article');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText(`${clubName} · ${TEXT.MEETING_NO(PREPARING_MEETING_NO)}`);
  await expect(card.getByText(TEXT.PREPARING, { exact: true })).toBeVisible();
  await expect(card.getByText(TEXT.DETAIL_TITLE, { exact: true })).toBeVisible();
  await expect(card).toContainText(toMeetingDtmText(toStartDtm(preparingDt)));
  await expect(card).toContainText(TEXT.RSVP_DEADLINE(toMeetingDtmText(toRsvpDeadlineDtm(preparingDt))));
  await expect(card.getByRole('link', { name: TEXT.MEETING_DETAIL })).toHaveAttribute('href', ROUTE.MEETING(clubId, meetingId));

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  const memberSection = await openHomeCalendar(memberPage);
  // 같은 조회가 주는 예정 회차가 달력에 보인 뒤라야 준비 중 회차가 없다는 말이 뜻이 있다
  const upcomingDt = upcoming.requestBody.startDtm.slice(0, 10);
  await moveToMonth(memberSection, upcomingDt);
  await expect(calendarDay(memberSection, upcomingDt, `, 모임 1개, ${TEXT.NO_RSVP}`)).toBeVisible();
  await expect(legendItemList(memberPage, memberSection)).toHaveText([
    TEXT.ATTENDING,
    TEXT.NO_RSVP,
    TEXT.TODAY,
    TEXT.SELECTED_DT,
  ]);
  await moveToMonth(memberSection, preparingDt);
  const memberPreparingDay = calendarDay(memberSection, preparingDt);
  await expect(memberPreparingDay).toBeVisible();
  expect(await readDotColorList(memberPreparingDay), '모임원의 같은 날에는 점이 없다').toEqual([]);
});
