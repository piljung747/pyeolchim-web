import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { loginThroughScreen } from './helpers/account';
import { markPartUnjudged } from './helpers/annotation';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import { registerClubThroughScreen, registerClubsByApi, signupClubTestAccountThroughScreen } from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import {
  closeInviteShareDialog,
  inviteShareDialog,
  joinClubByInviteLinkThroughScreen,
  readInviteShare,
  signupOtherUserThroughScreen,
  test,
} from './helpers/invite';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  addMinutesToDtm,
  getKstNow,
  registerMeetingWithDtmsByApi,
  registerMeetingByApi,
  registerRegularClubByApi,
  roundUpToTmStep,
  toKstDayOfWeek,
  toKstDt,
  toDtText,
  toMeetingDtmRangeText,
  toMeetingDtmText,
  toTmText,
} from './helpers/meeting';

const API_PATH = {
  LOGIN: '/v1/auth/login',
  REFRESH: '/v1/auth/refresh',
  BOOKS: '/v1/clubs/books',
  MEETINGS: (clubId: number) => `/v1/clubs/${clubId}/meetings`,
  MEETING: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}`,
  MEETING_CANCEL: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/cancel`,
} as const;

const ROUTE = {
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MEETINGS: (clubId: number) => `/clubs/${clubId}/meetings`,
  MEETING_REGISTER: (clubId: number) => `/clubs/${clubId}/meetings/new`,
  MEETING: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}`,
} as const;

const TEXT = {
  MEETING_REGISTER_TITLE: (meetingNo: number) => `${meetingNo}회차 만들기`,
  ONE_TIME_CLUB_MEETING_REGISTER_TITLE: '모임 날짜와 책 정하기',
  MEETING_UPDATE_TITLE: (meetingNo: number) => `${meetingNo}회차 수정`,
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  MEETING_REGISTER: '회차 만들기',
  MEETING_UPDATE: '회차 수정',
  SAVE: '저장',
  BOOK_SEARCH: '책 찾기',
  BOOK_CHANGE: '바꾸기',
  BOOK_LEGEND: '함께 읽을 책',
  BOOK_QUERY: '책 검색어',
  MORE: '더 보기',
  BOOK_COUNT: (bookCount: number) => `검색 결과 ${bookCount}권`,
  MANUAL_OPEN: '직접 입력하기',
  MANUAL_TITLE: '제목 (필수)',
  MANUAL_AUTHOR: '저자 (선택)',
  MANUAL_SUBMIT: '이 책으로 정하기',
  NO_RESULT: '검색 결과가 없어요',
  SEARCH_FAILED: '책 검색이 잠시 안 돼요. 직접 입력할 수 있어요',
  DT: '날짜',
  START_TM: '시작',
  END_TM: '끝',
  RSVP_DEADLINE: '응답 마감',
  PLACE: '장소',
  MAX_ATTENDEE_COUNT: '정원',
  UNLIMITED: '제한 없음',
  OFFLINE: '오프라인',
  NOTICE: '안내문 (선택)',
  PREV_MONTH: '이전 달',
  NEXT_MONTH: '다음 달',
  CALENDAR_MONTH: (year: number, month: number) => `${year}년 ${month}월`,
  CALENDAR_DT: (dt: string) => {
    const [year, month, day] = dt.split('-').map(Number);
    return `${year}년 ${month}월 ${day}일`;
  },
  SAME_TM_MEETING: (meetingNo: number) => `같은 시간에 ${meetingNo}회차가 있어요`,
  BOOK_REQUIRED: '함께 읽을 책을 정해 주세요',
  PAST_DTM: '지난 시간은 고를 수 없어요',
  END_DTM_NOT_AFTER_START: '끝 시간은 시작 뒤로 정해 주세요',
  PLACE_REQUIRED: '장소를 입력해 주세요',
  RSVP_OPEN: '응답 받는 중',
  CANCELLED_BADGE: '취소됨',
  MEETING_CANCEL: '회차 취소하기',
  MEETING_CANCEL_ALERT_TITLE: (meetingNo: number) => `${meetingNo}회차를 취소할까요?`,
  MEETING_CANCEL_ALERT_DESCRIPTION: (rsvpCount: number) => `응답한 ${rsvpCount}명에게 알림이 가요.`,
  MEETING_CANCEL_CONFIRM: '취소하기',
  MEETING_CANCELLED: (meetingNo: number) => `${meetingNo}회차를 취소했어요`,
  CANCELLED_TITLE: '취소된 회차예요',
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
  KAKAO_SHARE: '카카오톡 공유',
  KAKAO_SHARE_FAILED: '카카오톡을 열 수 없어서 링크를 복사했어요',
  KAKAO_SHARE_BUTTON: '회차 보기',
  ONLINE_JOIN: '참여하기',
  UPCOMING_CHIP: (count: number) => `예정 ${count}`,
  PAST_CHIP: (count: number) => `지난 회차 ${count}`,
  UPCOMING_EMPTY: '예정된 회차가 없어요',
  PAST_EMPTY: '아직 지난 회차가 없어요',
  ATTENDEE_COUNT: (attendeeCount: number) => `참석 ${attendeeCount}`,
  ATTENDEE_COUNT_WITH_MAX: (attendeeCount: number, maxAttendeeCount: number | null) =>
    maxAttendeeCount === null ? `참석 ${attendeeCount}명` : `참석 ${attendeeCount}/${maxAttendeeCount}명 · 대기 0명`,
  CLUB_TABS: '모임 탭',
  CLUB_HOME_TAB: '모임 홈',
  MEETINGS_TAB: '회차',
  MOBILE_BACK: '모임 홈으로',
  MOBILE_MORE_MENU: '더 보기 메뉴',
  NOTICE_TITLE: '안내',
  DTM_LABEL: '일시',
  PLACE_LABEL: '장소',
} as const;

const BOOK_AUTHOR = '대역 저자';
// 책 대역은 검색어마다 45권을 20 · 20 · 5 로 나눠 주고 전체 수도 45 로 준다
const FAKE_BOOK_COUNT = 45;
const CALENDAR_MONTH_PATTERN = /^\d{4}년 \d{1,2}월$/;
const TM_OPTION_COUNT = (24 * 60) / 5;
const SHORT_ACCESS_TTL_SECONDS = 60;
const KAKAO_SDK_URI_GLOB = '**/kakao_js_sdk/**';
// 카드에 실리면 안 되는 회차 값이다. 다른 데 나오지 않는 글자라야 없음을 판정할 수 있다
const SECRET_PLACE = '이투이 비밀 책방 지하';
const SECRET_NOTICE = '이투이 회차 안내문 비밀 글자';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test.beforeEach(() => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(180_000);
});

function readClipboard(page: Page): Promise<string> {
  return page.evaluate(() => navigator.clipboard.readText());
}

function visibleText(scope: Locator | Page, text: string): Locator {
  return scope.getByText(text, { exact: true }).filter({ visible: true });
}

function submitButton(main: Locator, name: string = TEXT.MEETING_REGISTER): Locator {
  return main.getByRole('button', { name, exact: true });
}

async function openMeetingRegister(page: Page, clubId: number, title: string): Promise<Locator> {
  await page.goto(ROUTE.MEETING_REGISTER(clubId));
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: title })).toBeVisible();
  return main;
}

async function openMeeting(page: Page, clubId: number, meetingId: number, bookTitle: string): Promise<Locator> {
  await page.goto(ROUTE.MEETING(clubId, meetingId));
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: bookTitle, level: 2 })).toBeVisible();
  return main;
}

async function openMeetings(page: Page, clubId: number): Promise<Locator> {
  await page.goto(ROUTE.MEETINGS(clubId));
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('radiogroup', { name: '회차 구분' })).toBeVisible();
  return main;
}

function bookSearchDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: TEXT.BOOK_SEARCH });
}

async function searchBooks(page: Page, query: string): Promise<void> {
  const dialog = bookSearchDialog(page);
  await dialog.getByRole('textbox', { name: TEXT.BOOK_QUERY }).fill(query);
  await dialog.getByRole('textbox', { name: TEXT.BOOK_QUERY }).press('Enter');
}

function bookRow(page: Page, bookTitle: string): Locator {
  return bookSearchDialog(page)
    .getByRole('button')
    .filter({ has: page.getByText(bookTitle, { exact: true }) });
}

// 책 대역은 검색어 뒤에 번호를 붙인 45권을 준다
async function chooseBookThroughSearch(page: Page, main: Locator, query: string): Promise<string> {
  const bookTitle = `${query} 1`;
  await main.getByRole('button', { name: TEXT.BOOK_SEARCH, exact: true }).click();
  await expect(bookSearchDialog(page)).toBeVisible();
  await searchBooks(page, query);
  await bookRow(page, bookTitle).click();
  await expect(bookSearchDialog(page)).toBeHidden();
  await expect(main.getByRole('group', { name: TEXT.BOOK_LEGEND }).getByText(bookTitle, { exact: true })).toBeVisible();
  return bookTitle;
}

// 달력은 고른 날짜의 달로 열린다. 앞서 다음 달 날짜를 골랐으면 이번 달로 돌아가야 하므로, 보이는 달을 읽고 목표 달 쪽으로 넘긴다
async function chooseDt(page: Page, main: Locator, dt: string): Promise<void> {
  await main.getByRole('button', { name: TEXT.DT, exact: true }).click();
  const shownMonth = page.getByText(CALENDAR_MONTH_PATTERN);
  await expect(shownMonth).toBeVisible();
  const [targetYear, targetMonth] = dt.split('-').map(Number);
  const targetMonthIndex = targetYear * 12 + targetMonth - 1;
  const [shownYear, shownMonthNo] = ((await shownMonth.textContent()) ?? '').match(/\d+/g)?.map(Number) ?? [];
  let shownMonthIndex = shownYear * 12 + shownMonthNo - 1;
  while (shownMonthIndex !== targetMonthIndex) {
    const step = shownMonthIndex < targetMonthIndex ? 1 : -1;
    await page.getByRole('button', { name: step > 0 ? TEXT.NEXT_MONTH : TEXT.PREV_MONTH }).click();
    shownMonthIndex += step;
    await expect(shownMonth).toHaveText(TEXT.CALENDAR_MONTH(Math.floor(shownMonthIndex / 12), (shownMonthIndex % 12) + 1));
  }
  await page.getByRole('button', { name: TEXT.CALENDAR_DT(dt), exact: true }).click();
  await expect(main.getByRole('button', { name: TEXT.DT, exact: true })).toHaveText(toDtText(dt, { hasDayOfWeek: true }));
}

async function chooseTm(page: Page, main: Locator, label: string, tm: string): Promise<void> {
  const combobox = main.getByRole('combobox', { name: label, exact: true });
  await combobox.click();
  await page.getByRole('option', { name: toTmText(tm), exact: true }).click();
  await expect(combobox).toHaveText(toTmText(tm));
}

interface MeetingFormInput {
  dt: string;
  startTm: string;
  endTm: string;
  place: string;
  notice?: string;
}

async function fillMeetingSchedule(page: Page, main: Locator, input: MeetingFormInput): Promise<void> {
  await chooseDt(page, main, input.dt);
  await chooseTm(page, main, TEXT.START_TM, input.startTm);
  await chooseTm(page, main, TEXT.END_TM, input.endTm);
  await main.getByRole('textbox', { name: TEXT.PLACE, exact: true }).fill(input.place);
  if (input.notice !== undefined) await main.getByRole('textbox', { name: TEXT.NOTICE }).fill(input.notice);
}

async function submitMeetingRegister(page: Page, main: Locator, clubId: number): Promise<number> {
  const submit = submitButton(main);
  await expect(submit).toBeEnabled();
  const registered = page.waitForResponse((response) => isPost(response, API_PATH.MEETINGS(clubId)));
  await submit.click();
  const response = await registered;
  expect(response.status(), '회차 만들기 응답').toBe(200);
  const { meetingId } = ((await response.json()) as { data: { meetingId: number } }).data;
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  return meetingId;
}

function isMeetingUpdate(response: Response, clubId: number, meetingId: number): boolean {
  return response.request().method() === 'PUT' && new URL(response.url()).pathname === API_PATH.MEETING(clubId, meetingId);
}

function countRefresh(page: Page): () => number {
  let refreshCount = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === API_PATH.REFRESH) refreshCount += 1;
  });
  return () => refreshCount;
}

test('같은 시간 회차는 안내만 한다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const first = await registerMeetingByApi(page, leader, clubId, { daysFromNow: 7, bookTitle: '먼저 만든 회차의 책' });
  const sameTmMeeting = page.getByText(TEXT.SAME_TM_MEETING(1), { exact: true });

  const main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(2));
  await chooseBookThroughSearch(page, main, '같은시간');
  await fillMeetingSchedule(page, main, { dt: toKstDt(7), startTm: '19:30', endTm: '21:30', place: '이투이 책방 2층' });
  await expect(sameTmMeeting).toBeVisible();
  await chooseTm(page, main, TEXT.START_TM, '19:00');
  await expect(sameTmMeeting).toHaveCount(0);
  await chooseTm(page, main, TEXT.START_TM, first.requestBody.startDtm.slice(11, 16));
  await expect(sameTmMeeting).toBeVisible();
  await expect(submitButton(main)).toBeEnabled();
  await submitMeetingRegister(page, main, clubId);
  await expect(page.getByRole('main').getByText(TEXT.MEETING_NO(2), { exact: true }).filter({ visible: true })).toBeVisible();
});

test('필수 칸이 비면 회차 만들기가 비활성이다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  // 정기 일정이 없는 모임이라 일시와 장소 기본값이 비어 있다
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(1));
  const submit = submitButton(main);

  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(TEXT.BOOK_REQUIRED);
  await expect(main.getByText(TEXT.BOOK_REQUIRED, { exact: true })).toHaveCount(1);
  await main.getByRole('button', { name: TEXT.BOOK_SEARCH, exact: true }).click();
  await bookSearchDialog(page).getByRole('button', { name: '닫기' }).click();
  await expect(bookSearchDialog(page)).toBeHidden();
  await expect(main.getByText(TEXT.BOOK_REQUIRED, { exact: true })).toHaveCount(2);

  await chooseBookThroughSearch(page, main, '필수칸');
  await expect(main.getByText(TEXT.BOOK_REQUIRED, { exact: true })).toHaveCount(0);
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(TEXT.PAST_DTM);

  await chooseDt(page, main, toKstDt(5));
  await chooseTm(page, main, TEXT.START_TM, '19:30');
  await chooseTm(page, main, TEXT.END_TM, '19:00');
  await expect(submit).toHaveAccessibleDescription(TEXT.END_DTM_NOT_AFTER_START);
  await expect(main.getByText(TEXT.END_DTM_NOT_AFTER_START, { exact: true })).toHaveCount(2);
  await chooseTm(page, main, TEXT.END_TM, '21:30');
  await expect(main.getByText(TEXT.END_DTM_NOT_AFTER_START, { exact: true })).toHaveCount(0);

  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(TEXT.PLACE_REQUIRED);
  const place = main.getByRole('textbox', { name: TEXT.PLACE, exact: true });
  await place.focus();
  await place.blur();
  await expect(main.getByText(TEXT.PLACE_REQUIRED, { exact: true })).toHaveCount(2);

  await place.fill('이투이 책방 2층');
  await expect(submit).toBeEnabled();
  await expect(main.getByText(TEXT.PLACE_REQUIRED, { exact: true })).toHaveCount(0);
  await expect(submit).toHaveAccessibleDescription('');
});

test('응답 마감 기본값이 자동으로 채워진다', async ({ page }, testInfo) => {
  // 하루 전 같은 시각이 지난 경우를 '내일, 지금보다 15~10분 이른 시각' 으로 만든다. 그 시각이 0시를 넘지 않고
  // 테스트 도중 날짜가 바뀌지 않아야 하므로 한국 시각 1시 15분 전과 23시 50분 뒤에는 돌지 않는다
  const nowTm = getKstNow().slice(11, 16);
  test.skip(nowTm < '01:15' || nowTm >= '23:50', `자정 가까이에는 '내일 이른 시각' 을 만들 수 없다 (KST ${nowTm})`);
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(1));
  const rsvpDeadline = main.getByRole('button', { name: TEXT.RSVP_DEADLINE, exact: true });

  const startCombobox = main.getByRole('combobox', { name: TEXT.START_TM, exact: true });
  await startCombobox.click();
  const optionList = page.getByRole('option');
  await expect(optionList).toHaveCount(TM_OPTION_COUNT);
  await expect(optionList.nth(0)).toHaveText(toTmText('00:00'));
  await expect(optionList.nth(1)).toHaveText(toTmText('00:05'));
  await expect(optionList.last()).toHaveText(toTmText('23:55'));
  await page.keyboard.press('Escape');
  await expect(optionList).toHaveCount(0);

  await chooseDt(page, main, toKstDt(3));
  await chooseTm(page, main, TEXT.START_TM, '19:30');
  await expect(rsvpDeadline).toHaveText(toMeetingDtmText(`${toKstDt(2)}T19:30:00`));

  const earlyTm = roundUpToTmStep(addMinutesToDtm(getKstNow(), -15)).slice(11, 16);
  const earlyStartDtm = `${toKstDt(1)}T${earlyTm}:00`;
  await chooseDt(page, main, toKstDt(1));
  await chooseTm(page, main, TEXT.START_TM, earlyTm);
  await expect(rsvpDeadline).toHaveText(toMeetingDtmText(addMinutesToDtm(earlyStartDtm, -60)));
});

test('정기 일정 값이 미리 채워진다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  // 정기 요일을 사흘 뒤의 요일로 두면 다음 정기 날짜가 오늘 시각과 상관없이 사흘 뒤다
  const firstDt = toKstDt(3);
  const defaultPlace = '이투이 정기 책방';
  const clubId = await registerRegularClubByApi(page, leader, {
    clubName: '정기 일정 모임',
    meetingMethod: 'BOTH',
    dayOfWeek: toKstDayOfWeek(firstDt),
    startTm: '19:30',
    endTm: '21:30',
    defaultPlace,
  });

  const main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(1));
  await expect(main.getByRole('button', { name: TEXT.DT, exact: true })).toHaveText(toDtText(firstDt, { hasDayOfWeek: true }));
  await expect(main.getByRole('combobox', { name: TEXT.START_TM, exact: true })).toHaveText(toTmText('19:30'));
  await expect(main.getByRole('combobox', { name: TEXT.END_TM, exact: true })).toHaveText(toTmText('21:30'));
  await expect(main.getByRole('radio', { name: TEXT.OFFLINE, exact: true })).toBeChecked();
  await expect(main.getByRole('textbox', { name: TEXT.PLACE, exact: true })).toHaveValue(defaultPlace);
  await expect(main.getByRole('checkbox', { name: TEXT.UNLIMITED })).toBeChecked();
  await expect(main.getByRole('textbox', { name: TEXT.MAX_ATTENDEE_COUNT, exact: true })).toBeDisabled();

  await registerMeetingByApi(page, leader, clubId, { daysFromNow: 3, bookTitle: '첫 정기 회차의 책' });
  await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(2));
  await expect(main.getByRole('button', { name: TEXT.DT, exact: true })).toHaveText(toDtText(toKstDt(10), { hasDayOfWeek: true }));
});

test('책을 검색해 고른다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const searchedQueryList: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === API_PATH.BOOKS && url.searchParams.get('page') === '1') {
      searchedQueryList.push(url.searchParams.get('query') ?? '');
    }
  });

  const main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(1));
  await main.getByRole('button', { name: TEXT.BOOK_SEARCH, exact: true }).click();
  const dialog = bookSearchDialog(page);
  await searchBooks(page, '첫검색');
  await expect(bookRow(page, '첫검색 1')).toBeVisible();
  await expect(bookRow(page, '첫검색 20')).toBeVisible();
  await expect(bookRow(page, '첫검색 21')).toHaveCount(0);
  const bookCount = dialog.getByText(TEXT.BOOK_COUNT(FAKE_BOOK_COUNT), { exact: true });
  await expect(bookCount).toBeVisible();
  await dialog.getByRole('button', { name: TEXT.MORE, exact: true }).click();
  await expect(bookRow(page, '첫검색 40')).toBeVisible();
  await expect(bookCount).toBeVisible();

  // 한글 조합 중의 Enter 는 isComposing 이 참인 keydown 으로 온다. 그 Enter 로 검색하지 않았다면 요청 목록에 '조합중' 이 없다
  const queryInput = dialog.getByRole('textbox', { name: TEXT.BOOK_QUERY });
  await queryInput.fill('조합중');
  await queryInput.evaluate((input) => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', isComposing: true, bubbles: true }));
  });
  await expect(bookRow(page, '첫검색 1')).toBeVisible();
  await searchBooks(page, '고른책');
  await expect(bookRow(page, '고른책 1')).toBeVisible();
  expect(searchedQueryList).toEqual(['첫검색', '고른책']);

  await bookRow(page, '고른책 1').click();
  await expect(dialog).toBeHidden();
  const bookField = main.getByRole('group', { name: TEXT.BOOK_LEGEND });
  await expect(bookField.getByText('고른책 1', { exact: true })).toBeVisible();
  await expect(bookField).toContainText(BOOK_AUTHOR);
  await expect(bookField.getByRole('button', { name: TEXT.BOOK_CHANGE })).toBeVisible();
  // 대역 표지는 null 이라 그림 없이 회색 칸이다
  await expect(bookField.locator('img')).toHaveCount(0);
  markPartUnjudged(testInfo, 'local 책 대역(FakeKakaoBookClient)이 표지 주소를 주지 않아 표지 그림이 보이는 구간 미판정');
});

test('검색이 안 되면 직접 입력으로 만든다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(1));
  await main.getByRole('button', { name: TEXT.BOOK_SEARCH, exact: true }).click();
  const dialog = bookSearchDialog(page);
  const manualOpen = dialog.getByRole('button', { name: TEXT.MANUAL_OPEN, exact: true });

  const bookCount = dialog.getByText(/^검색 결과 \d+권$/);
  await searchBooks(page, '없는책');
  await expect(dialog.getByText(TEXT.NO_RESULT, { exact: true })).toBeVisible();
  await expect(manualOpen).toBeVisible();
  await expect(bookCount).toHaveCount(0);

  await searchBooks(page, '검색실패');
  await expect(dialog.getByText(TEXT.SEARCH_FAILED, { exact: true })).toBeVisible();
  await expect(bookCount).toHaveCount(0);
  await expect(dialog.getByText(TEXT.NO_RESULT, { exact: true })).toHaveCount(0);
  await manualOpen.click();
  const manualTitle = dialog.getByRole('textbox', { name: TEXT.MANUAL_TITLE });
  await expect(manualTitle).toHaveValue('검색실패');
  await manualTitle.fill('직접 적은 책');
  await dialog.getByRole('textbox', { name: TEXT.MANUAL_AUTHOR }).fill('직접 적은 저자');
  await dialog.getByRole('button', { name: TEXT.MANUAL_SUBMIT }).click();
  await expect(dialog).toBeHidden();
  const bookField = main.getByRole('group', { name: TEXT.BOOK_LEGEND });
  await expect(bookField.getByText('직접 적은 책', { exact: true })).toBeVisible();
  await expect(bookField.getByText('직접 적은 저자', { exact: true })).toBeVisible();

  await fillMeetingSchedule(page, main, { dt: toKstDt(4), startTm: '19:30', endTm: '21:30', place: '이투이 책방 2층' });
  const request = page.waitForRequest(
    (sent) => sent.method() === 'POST' && new URL(sent.url()).pathname === API_PATH.MEETINGS(clubId)
  );
  const meetingId = await submitMeetingRegister(page, main, clubId);
  expect((await request).postDataJSON()).toMatchObject({ bookTitle: '직접 적은 책', bookAuthor: '직접 적은 저자', bookIsbn: null });
  const detail = await openMeeting(page, clubId, meetingId, '직접 적은 책');
  await expect(visibleText(detail, '직접 적은 저자')).toBeVisible();
});

test('회차를 만들면 상세에 도착한다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const dt = toKstDt(7);
  const place = '합정역 카페 이투이 2층';
  const notice = '회비 5,000원(음료 포함). 120쪽까지 읽어 오세요.';

  const main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(1));
  const bookTitle = await chooseBookThroughSearch(page, main, '상세도착');
  await fillMeetingSchedule(page, main, { dt, startTm: '19:30', endTm: '21:30', place, notice });
  const rsvpDeadlineDtm = `${toKstDt(6)}T19:30:00`;
  await expect(main.getByRole('button', { name: TEXT.RSVP_DEADLINE, exact: true })).toHaveText(toMeetingDtmText(rsvpDeadlineDtm));
  await submitMeetingRegister(page, main, clubId);

  const detail = page.getByRole('main');
  await expect(detail.getByRole('heading', { name: bookTitle, level: 2 })).toBeVisible();
  await expect(visibleText(detail, TEXT.RSVP_OPEN)).toBeVisible();
  await expect(visibleText(detail, TEXT.MEETING_NO(1))).toBeVisible();
  await expect(visibleText(detail, toMeetingDtmRangeText(`${dt}T19:30:00`, `${dt}T21:30:00`))).toBeVisible();
  await expect(visibleText(detail, place)).toBeVisible();
  await expect(visibleText(detail, toMeetingDtmText(rsvpDeadlineDtm))).toBeVisible();
  await expect(visibleText(detail, notice)).toBeVisible();
});

test('회차를 수정한다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const { meetingId, requestBody } = await registerMeetingByApi(page, leader, clubId, { daysFromNow: 5, bookTitle: '고칠 회차의 책' });
  const nextPlace = '이투이 새 책방 3층';

  const detail = await openMeeting(page, clubId, meetingId, requestBody.bookTitle);
  await expect(visibleText(detail, requestBody.place ?? '')).toBeVisible();
  await detail.getByRole('link', { name: TEXT.MEETING_UPDATE, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === `${ROUTE.MEETING(clubId, meetingId)}/edit`);
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: TEXT.MEETING_UPDATE_TITLE(1) })).toBeVisible();
  const place = main.getByRole('textbox', { name: TEXT.PLACE, exact: true });
  await expect(place).toHaveValue(requestBody.place ?? '');
  await place.fill(nextPlace);

  const updated = page.waitForResponse((response) => isMeetingUpdate(response, clubId, meetingId));
  await submitButton(main, TEXT.SAVE).click();
  expect((await updated).status(), '회차 수정 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await expect(visibleText(page.getByRole('main'), nextPlace)).toBeVisible();
  await expect(visibleText(page.getByRole('main'), requestBody.place ?? '')).toHaveCount(0);
});

test('회차를 취소한다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const { meetingId, requestBody } = await registerMeetingByApi(page, leader, clubId, { daysFromNow: 5, bookTitle: '취소할 회차의 책' });

  const detail = await openMeeting(page, clubId, meetingId, requestBody.bookTitle);
  const meetingUpdate = detail.getByRole('link', { name: TEXT.MEETING_UPDATE, exact: true });
  await meetingUpdate.click();
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: TEXT.MEETING_UPDATE_TITLE(1) })).toBeVisible();
  await main.getByRole('button', { name: TEXT.MEETING_CANCEL }).click();

  const alert = page.getByRole('alertdialog', { name: TEXT.MEETING_CANCEL_ALERT_TITLE(1) });
  await expect(alert).toBeVisible();
  await expect(alert.getByText(TEXT.MEETING_CANCEL_ALERT_DESCRIPTION(0), { exact: true })).toBeVisible();
  const cancelled = page.waitForResponse((response) => isPost(response, API_PATH.MEETING_CANCEL(clubId, meetingId)));
  await alert.getByRole('button', { name: TEXT.MEETING_CANCEL_CONFIRM, exact: true }).click();
  expect((await cancelled).status(), '회차 취소 응답').toBe(200);

  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await expect(page.getByText(TEXT.MEETING_CANCELLED(1), { exact: true })).toBeVisible();
  await expect(visibleText(page.getByRole('main'), TEXT.CANCELLED_TITLE)).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: TEXT.MEETING_UPDATE, exact: true })).toHaveCount(0);

  const meetings = await openMeetings(page, clubId);
  await meetings.getByRole('radio', { name: TEXT.PAST_CHIP(1) }).click();
  const row = meetings.getByRole('link', { name: new RegExp(requestBody.bookTitle) });
  await expect(row).toBeVisible();
  await expect(row).toContainText(TEXT.CANCELLED_BADGE);
});

test('모임 관리자 버튼은 모임원에게 보이지 않는다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const club = await registerClubThroughScreen(page, { clubName: '모임원 확인 모임', visibility: '비공개' });
  const share = await readInviteShare(page);
  await closeInviteShareDialog(page);
  // 회차가 있는 모임에 링크로 들어오면 회차 상세로 가므로, 회차를 만들기 전에 참여해 도우미의 모임 홈 도착 판정을 그대로 쓴다
  const memberPage = await openOtherPage();
  await signupOtherUserThroughScreen(memberPage, testInfo, '모임원이투이');
  await joinClubByInviteLinkThroughScreen(memberPage, share, club.clubName, club.clubId);
  const { meetingId, requestBody } = await registerMeetingByApi(page, leader, club.clubId, {
    daysFromNow: 5,
    bookTitle: '모임원이 볼 회차의 책',
  });
  const meetingRowName = new RegExp(requestBody.bookTitle);

  const leaderMeetings = await openMeetings(page, club.clubId);
  await expect(leaderMeetings.getByRole('link', { name: meetingRowName })).toBeVisible();
  await expect(leaderMeetings.getByRole('link', { name: TEXT.MEETING_REGISTER, exact: true })).toBeVisible();
  const leaderDetail = await openMeeting(page, club.clubId, meetingId, requestBody.bookTitle);
  await expect(leaderDetail.getByRole('link', { name: TEXT.MEETING_UPDATE, exact: true })).toBeVisible();
  await expect(leaderDetail.getByRole('button', { name: TEXT.KAKAO_SHARE })).toBeVisible();

  const memberMeetings = await openMeetings(memberPage, club.clubId);
  await expect(memberMeetings.getByRole('link', { name: meetingRowName })).toBeVisible();
  await expect(memberMeetings.getByRole('link', { name: TEXT.MEETING_REGISTER, exact: true })).toHaveCount(0);
  const memberDetail = await openMeeting(memberPage, club.clubId, meetingId, requestBody.bookTitle);
  await expect(memberDetail.getByRole('link', { name: TEXT.MEETING_UPDATE, exact: true })).toHaveCount(0);
  await expect(memberDetail.getByRole('button', { name: TEXT.KAKAO_SHARE })).toHaveCount(0);

  const guestPage = await openOtherPage();
  await signupOtherUserThroughScreen(guestPage, testInfo, '손님이투이');
  await guestPage.goto(ROUTE.MEETING(club.clubId, meetingId));
  await expect(guestPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
  await expect(guestPage.getByText(requestBody.bookTitle)).toHaveCount(0);
});

test('회차 목록에 예정 회차가 보인다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);

  let main = await openMeetings(page, clubId);
  await expect(main.getByRole('radio', { name: TEXT.UPCOMING_CHIP(0) })).toBeChecked();
  await expect(main.getByText(TEXT.UPCOMING_EMPTY, { exact: true })).toBeVisible();
  await main.getByRole('radio', { name: TEXT.PAST_CHIP(0) }).click();
  await expect(main.getByText(TEXT.PAST_EMPTY, { exact: true })).toBeVisible();

  // 만든 순서(1회차가 먼 날)와 가까운 순이 달라야 정렬을 판정할 수 있다
  const later = await registerMeetingByApi(page, leader, clubId, { daysFromNow: 10, bookTitle: '나중 회차의 책' });
  const sooner = await registerMeetingByApi(page, leader, clubId, { daysFromNow: 3, bookTitle: '가까운 회차의 책' });
  main = await openMeetings(page, clubId);
  await expect(main.getByRole('radio', { name: TEXT.UPCOMING_CHIP(2) })).toBeChecked();
  const rowList = main.getByRole('listitem').getByRole('link');
  await expect(rowList).toHaveCount(2);
  for (const [index, meetingNo, meeting] of [
    [0, 2, sooner],
    [1, 1, later],
  ] as const) {
    const row = rowList.nth(index);
    await expect(row).toHaveAttribute('href', ROUTE.MEETING(clubId, meeting.meetingId));
    await expect(row.getByText(TEXT.MEETING_NO(meetingNo), { exact: true })).toBeVisible();
    await expect(row.getByText(meeting.requestBody.bookTitle, { exact: true })).toBeVisible();
    await expect(row).toContainText(toMeetingDtmText(meeting.requestBody.startDtm));
    await expect(row.getByText(TEXT.RSVP_OPEN, { exact: true })).toBeVisible();
    await expect(row.getByText(TEXT.ATTENDEE_COUNT(0), { exact: true })).toBeVisible();
  }
  await expect(main.getByText(TEXT.UPCOMING_EMPTY, { exact: true })).toHaveCount(0);
});

test('온라인 링크는 30분 전부터 참여하기로 보인다', async ({ page }, testInfo) => {
  // 오늘 시작하는 회차의 끝이 같은 날 23:55 안이어야 하므로 한국 시각 22시 30분 뒤에는 돌지 않는다
  const nowTm = getKstNow().slice(11, 16);
  test.skip(nowTm >= '22:30', `오늘 시작해 오늘 끝나는 회차를 만들 수 없다 (KST ${nowTm})`);
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const soonStartDtm = addMinutesToDtm(roundUpToTmStep(getKstNow()), 10);
  const soonOnlineUri = 'https://meet.example.com/e2e-soon';
  const soon = await registerMeetingWithDtmsByApi(
    page,
    leader,
    clubId,
    { bookTitle: '곧 시작하는 온라인 회차의 책', meetingMethod: 'ONLINE', onlineUri: soonOnlineUri },
    { startDtm: soonStartDtm, endDtm: addMinutesToDtm(soonStartDtm, 60), rsvpDeadlineDtm: addMinutesToDtm(soonStartDtm, -5) }
  );
  const laterOnlineUri = 'https://meet.example.com/e2e-later';
  const later = await registerMeetingByApi(page, leader, clubId, {
    daysFromNow: 1,
    bookTitle: '내일 온라인 회차의 책',
    meetingMethod: 'ONLINE',
    onlineUri: laterOnlineUri,
  });

  const soonDetail = await openMeeting(page, clubId, soon.meetingId, soon.requestBody.bookTitle);
  const join = soonDetail.getByRole('link', { name: TEXT.ONLINE_JOIN, exact: true });
  await expect(join).toBeVisible();
  await expect(join).toHaveAttribute('href', soonOnlineUri);
  await expect(join).toHaveAttribute('target', '_blank');

  const laterDetail = await openMeeting(page, clubId, later.meetingId, later.requestBody.bookTitle);
  await expect(visibleText(laterDetail, laterOnlineUri)).toBeVisible();
  await expect(laterDetail.getByRole('link', { name: TEXT.ONLINE_JOIN, exact: true })).toHaveCount(0);
});

test('모바일 폭에서 회차 상세가 SC-010 배치로 보인다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const notice = ['첫째 줄 안내', '둘째 줄 안내', '셋째 줄 안내', '넷째 줄 안내', '다섯째 줄 안내'].join('\n');
  const { meetingId, requestBody } = await registerMeetingByApi(page, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '모바일 회차의 책',
    notice,
  });

  const webDetail = await openMeeting(page, clubId, meetingId, requestBody.bookTitle);
  await expect(webDetail.getByRole('link', { name: TEXT.MEETING_UPDATE, exact: true })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  const main = page.getByRole('main');

  const orderedList = [
    main.getByRole('link', { name: TEXT.MOBILE_BACK }),
    visibleText(main, TEXT.RSVP_OPEN),
    main.getByRole('heading', { name: requestBody.bookTitle, level: 2 }),
    visibleText(main, TEXT.DTM_LABEL),
    visibleText(main, TEXT.PLACE_LABEL),
    main.getByRole('heading', { name: TEXT.NOTICE_TITLE, level: 2 }),
  ];
  const topList: number[] = [];
  for (const locator of orderedList) {
    await expect(locator).toBeVisible();
    topList.push((await locator.boundingBox())?.y ?? Number.NaN);
  }
  expect(topList, '상단 바 · 상태 배지 · 책 카드 · 일시 · 장소 · 안내 순서').toEqual([...topList].sort((a, b) => a - b));

  // 안내문은 한 문단이라 글자로는 잘림을 볼 수 없어서, 펼친 뒤 문단 높이가 늘었는지로 판정한다
  const noticeBody = main.getByText(/첫째 줄 안내/).filter({ visible: true });
  const clampedHeight = (await noticeBody.boundingBox())?.height ?? 0;
  const more = main.getByRole('button', { name: TEXT.MORE, exact: true });
  await expect(more).toBeVisible();
  await more.click();
  await expect(more).toHaveCount(0);
  await expect.poll(async () => (await noticeBody.boundingBox())?.height ?? 0).toBeGreaterThan(clampedHeight);

  await expect(main.getByRole('link', { name: TEXT.MEETING_UPDATE, exact: true })).toHaveCount(0);
  await main.getByRole('button', { name: TEXT.MOBILE_MORE_MENU }).click();
  const menuItem = page.getByRole('menuitem', { name: TEXT.MEETING_UPDATE });
  await expect(menuItem).toBeVisible();
  await menuItem.click();
  await expect(page).toHaveURL((url) => url.pathname === `${ROUTE.MEETING(clubId, meetingId)}/edit`);
});

test('입력이 있으면 떠날 때 경고한다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const dialogTypeList: string[] = [];
  page.on('dialog', (dialog) => {
    dialogTypeList.push(dialog.type());
    void dialog.accept();
  });

  let main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(1));
  await main.getByRole('textbox', { name: TEXT.NOTICE }).fill('떠나기 전에 적은 안내');
  await page.goto('/clubs/me');
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  expect(dialogTypeList).toEqual(['beforeunload']);

  // 크롬은 사용자 입력이 한 번도 없던 문서에는 경고를 띄우지 않으므로, 입력 칸이 아닌 제목을 눌러 조건을 맞춘다
  main = await openMeetingRegister(page, clubId, TEXT.MEETING_REGISTER_TITLE(1));
  await main.getByRole('heading', { name: TEXT.MEETING_REGISTER_TITLE(1) }).click();
  await page.goto('/clubs/me');
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  expect(dialogTypeList).toEqual(['beforeunload']);
});

test('참석 수는 정원이 없으면 분모 없이 보인다', async ({ page }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const limited = await registerMeetingByApi(page, leader, clubId, {
    daysFromNow: 4,
    bookTitle: '정원 있는 회차의 책',
    maxAttendeeCount: 10,
  });
  const unlimited = await registerMeetingByApi(page, leader, clubId, { daysFromNow: 6, bookTitle: '정원 없는 회차의 책' });

  const limitedDetail = await openMeeting(page, clubId, limited.meetingId, limited.requestBody.bookTitle);
  await expect(visibleText(limitedDetail, TEXT.ATTENDEE_COUNT_WITH_MAX(0, 10))).toBeVisible();

  const unlimitedDetail = await openMeeting(page, clubId, unlimited.meetingId, unlimited.requestBody.bookTitle);
  await expect(visibleText(unlimitedDetail, TEXT.ATTENDEE_COUNT_WITH_MAX(0, null))).toBeVisible();
  await expect(unlimitedDetail.getByText(/^참석 0\//)).toHaveCount(0);
});

test('카카오톡 공유 카드에 회차 정보를 담는다', async ({ page }, testInfo) => {
  // 키를 넣은 환경에서는 실제 SDK 가 아래 대역을 덮어쓰므로 SDK 스크립트 요청 하나만 끊는다.
  // 키가 없는 기본 환경은 스크립트를 부르지 않아 이 주입이 쓰이지 않는다
  let kakaoSdkAbortCount = 0;
  await page.route(KAKAO_SDK_URI_GLOB, (route) => {
    kakaoSdkAbortCount += 1;
    return route.abort('failed');
  });
  const sharedSettingsList: string[] = [];
  await page.exposeFunction('e2eReceiveKakaoShareSettings', (settings: string) => {
    sharedSettingsList.push(settings);
  });
  // SDK 에 넘긴 값을 앱 코드에 통로를 두지 않고 받는다. 받은 뒤 던져서 래퍼의 실패 경로(링크 복사)도 같은 클릭으로 본다
  await page.addInitScript(() => {
    const receive = (settings: string) =>
      (window as unknown as { e2eReceiveKakaoShareSettings: (settings: string) => Promise<void> }).e2eReceiveKakaoShareSettings(
        settings
      );
    Object.assign(window, {
      Kakao: {
        init: () => undefined,
        isInitialized: () => true,
        Share: {
          sendDefault: (settings: unknown) => {
            void receive(JSON.stringify(settings));
            throw new Error('e2e 카카오 대역');
          },
        },
      },
    });
  });

  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const clubName = '카카오 회차 공유 모임';
  const clubId = await registerRegularClubByApi(page, leader, {
    clubName,
    meetingMethod: 'OFFLINE',
    dayOfWeek: toKstDayOfWeek(toKstDt(3)),
    startTm: '19:30',
    endTm: '21:30',
    defaultPlace: null,
  });
  const { meetingId, requestBody } = await registerMeetingByApi(page, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '공유할 회차의 책',
    place: SECRET_PLACE,
    notice: SECRET_NOTICE,
  });

  const detail = await openMeeting(page, clubId, meetingId, requestBody.bookTitle);
  await detail.getByRole('button', { name: TEXT.KAKAO_SHARE }).click();
  await expect(page.getByText(TEXT.KAKAO_SHARE_FAILED, { exact: true })).toBeVisible();
  const meetingUri = `${new URL(page.url()).origin}${ROUTE.MEETING(clubId, meetingId)}`;
  await expect.poll(() => readClipboard(page)).toBe(meetingUri);

  await expect.poll(() => sharedSettingsList.length).toBe(1);
  const [serializedSettings] = sharedSettingsList;
  const link = { mobileWebUrl: meetingUri, webUrl: meetingUri };
  expect(JSON.parse(serializedSettings)).toMatchObject({
    objectType: 'feed',
    content: {
      title: clubName,
      description: `1회차 · ${toMeetingDtmText(requestBody.startDtm)} · ${requestBody.bookTitle}`,
      link,
    },
    buttons: [{ title: TEXT.KAKAO_SHARE_BUTTON, link }],
  });
  expect(serializedSettings).not.toContain(SECRET_PLACE);
  expect(serializedSettings).not.toContain(SECRET_NOTICE);
  testInfo.annotations.push({
    type: 'kakao-sdk',
    description: kakaoSdkAbortCount > 0 ? '키 있음 — SDK 로드 실패를 주입했다' : '키 없음 — 주입 없이 대역만 썼다',
  });
});

test('보호 라우트는 만료 뒤 전체 이동으로 복구된다', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(page, leader, 1);
  const { meetingId, requestBody } = await registerMeetingByApi(page, leader, clubId, { daysFromNow: 5, bookTitle: '만료 확인 회차의 책' });
  await page.context().clearCookies();

  const login = await loginThroughScreen(page, leader.account);
  expect(login.status()).toBe(200);
  const { data } = (await login.json()) as { data: { accessExpiresInSeconds: number } };
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeVisible();
  // 짧은 액세스 TTL 로 띄운 백엔드에서만 만료를 기다릴 수 있다. 긴 TTL 이면 전체 이동이 메모리 토큰을 잃는 경우만 본다
  if (data.accessExpiresInSeconds <= SHORT_ACCESS_TTL_SECONDS) {
    await page.waitForTimeout((data.accessExpiresInSeconds + 2) * 1000);
  } else {
    markPartUnjudged(testInfo, `액세스 TTL 이 길어 만료 대기 구간 미판정 (accessExpiresInSeconds=${data.accessExpiresInSeconds})`);
  }

  const refreshCount = countRefresh(page);
  const destinationList = [
    { path: ROUTE.MEETINGS(clubId), screen: () => page.getByRole('main').getByRole('radiogroup', { name: '회차 구분' }) },
    { path: ROUTE.MEETING_REGISTER(clubId), screen: () => page.getByRole('main').getByRole('heading', { name: TEXT.MEETING_REGISTER_TITLE(2) }) },
    { path: ROUTE.MEETING(clubId, meetingId), screen: () => page.getByRole('main').getByRole('heading', { name: requestBody.bookTitle, level: 2 }) },
  ];
  for (const [index, { path, screen }] of destinationList.entries()) {
    // 화면이 보일 때까지 기다려 리프레시가 끝난 뒤 다음 문서로 간다. 끝나기 전에 떠나면 회전된 리프레시 쿠키를 받지 못한다
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === path);
    await expect(screen()).toBeVisible();
    expect(refreshCount(), `${path} 의 리프레시 수`).toBe(index + 1);
  }
});

test('한 번 모임은 만든 뒤 모임 날짜와 책을 정한다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  const club = await registerClubThroughScreen(page, { clubName: '한 번 모임 회차', visibility: '비공개', clubType: 'ONE_TIME' });
  const main = page.getByRole('main');
  await waitForHydration(page);
  await expect(main.getByRole('heading', { name: TEXT.ONE_TIME_CLUB_MEETING_REGISTER_TITLE })).toBeVisible();
  await expect(main.getByRole('button', { name: TEXT.RSVP_DEADLINE, exact: true })).toBeVisible();
  await expect(inviteShareDialog(page)).toHaveCount(0);
  await expect(main.getByRole('textbox', { name: TEXT.MAX_ATTENDEE_COUNT, exact: true })).toHaveCount(0);
  await expect(main.getByRole('checkbox', { name: TEXT.UNLIMITED })).toHaveCount(0);

  const bookTitle = await chooseBookThroughSearch(page, main, '한번모임');
  await fillMeetingSchedule(page, main, { dt: toKstDt(6), startTm: '19:30', endTm: '21:30', place: '이투이 책방 2층' });
  await submitMeetingRegister(page, main, club.clubId);
  await readInviteShare(page);
  await closeInviteShareDialog(page);
  await expect(page.getByRole('main').getByRole('heading', { name: bookTitle, level: 2 })).toBeVisible();

  const meetings = await openMeetings(page, club.clubId);
  await expect(meetings.getByRole('radio', { name: TEXT.UPCOMING_CHIP(1) })).toBeChecked();
  await expect(meetings.getByRole('link', { name: new RegExp(bookTitle) })).toBeVisible();
  await expect(meetings.getByRole('link', { name: TEXT.MEETING_REGISTER, exact: true })).toHaveCount(0);
});

test('모임 탭 줄로 모임 홈과 회차를 오간다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  const club = await registerClubThroughScreen(page, { clubName: '탭 이동 모임', visibility: '비공개' });
  await closeInviteShareDialog(page);
  const tabs = page.getByRole('navigation', { name: TEXT.CLUB_TABS });
  const homeTab = tabs.getByRole('link', { name: TEXT.CLUB_HOME_TAB, exact: true });
  const meetingsTab = tabs.getByRole('link', { name: TEXT.MEETINGS_TAB, exact: true });
  await expect(homeTab).toHaveAttribute('aria-current', 'page');

  await meetingsTab.click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETINGS(club.clubId));
  await expect(page.getByRole('main').getByRole('radiogroup', { name: '회차 구분' })).toBeVisible();
  await expect(meetingsTab).toHaveAttribute('aria-current', 'page');
  await expect(homeTab).not.toHaveAttribute('aria-current', 'page');

  await homeTab.click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.CLUB_HOME(club.clubId));
  await expect(page.getByRole('heading', { name: club.clubName, level: 1 })).toBeVisible();
  await expect(homeTab).toHaveAttribute('aria-current', 'page');
});
