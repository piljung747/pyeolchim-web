import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { markPartUnjudged } from './helpers/annotation';
import { BACKEND_SKIP_REASON, isBackendLive, replaceGetData } from './helpers/backend';
import {
  loginAs,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { joinClubByInviteLinkByApi, signupClubTestAccountsByApi } from './helpers/club-member';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  getKstNow,
  registerMeetingByApi,
  registerMeetingWithDtmsByApi,
  toDtText,
  type RegisteredMeeting,
} from './helpers/meeting';
import { registerRecordByApi } from './helpers/record';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  cancelMeetingByApi,
  getRemainingMs,
  waitForMeetingStat,
} from './helpers/rsvp';

const API_PATH = {
  BOOKSHELF: (clubId: number) => `/v1/clubs/${clubId}/bookshelf`,
} as const;

const ROUTE = {
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  BOOKSHELF: (clubId: number) => `/clubs/${clubId}/bookshelf`,
  MEETING_NOTE: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}/note`,
} as const;

const TEXT = {
  READ_BOOK_COUNT: (count: number) => `함께 읽은 책 ${count}권`,
  SEARCH_PLACEHOLDER: '책 제목이나 저자로 찾기',
  COVER_VIEW: '표지',
  LIST_VIEW: '목록',
  MEETING_HEAD: '회차',
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  MEETING_NOTE_TITLE: (meetingNo: number) => `${meetingNo}회차 노트`,
  RECORD_COUNT: (count: number) => `기록 ${count}`,
  RECORD_EMPTY: '-',
  EMPTY: '첫 회차가 끝나면 여기에 책이 꽂혀요',
  SEARCH_EMPTY: (query: string) => `"${query}"로 찾은 책이 없어요`,
  CLUB_TABS: '모임 탭',
  BOOKSHELF_TAB: '책장',
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
} as const;

const ERROR_CODE = { CLUB_MEMBER_REQUIRED: '200014' } as const;

const MOBILE_VIEWPORT = { width: 375, height: 812 } as const;
const TEST_TIMEOUT_MS = 180_000;
const PREPARATION_TIMEOUT_MS = 300_000;

interface E2eBook {
  bookTitle: string;
  bookAuthor: string;
  // 새 모임에 만든 순서가 회차 번호다
  meetingNo: number;
}

const RECORDED_BOOK: E2eBook = { bookTitle: '달빛 서점', bookAuthor: '김호연', meetingNo: 1 };
const UNRECORDED_BOOK: E2eBook = { bookTitle: '겨울 정원', bookAuthor: '이민진', meetingNo: 2 };
const CANCELLED_BOOK_TITLE = '취소된 회차의 책';
const UPCOMING_BOOK_TITLE = '예정된 회차의 책';

interface BookshelfData {
  readBookCount: number;
  bookshelfItemList: { bookTitle: string; startDtm: string }[];
}

interface Preparation {
  leader: ClubTestAccount;
  member: ClubTestAccount;
  guest: ClubTestAccount;
  clubId: number;
  startDtm: string;
  recordedMeeting: RegisteredMeeting;
  unrecordedMeeting: RegisteredMeeting;
}

let preparation: Preparation;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

// 책장에는 시작 시각이 실제로 지난 회차만 든다. 회차를 맨 앞에서 만들어 두면 기다리지 않는 시험이 도는 동안 그 시각이 가까워진다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [signupPage, apiPage] = [await openPage(), await openPage()];
  const leader = await signupClubTestAccountThroughScreen(signupPage, testInfo);
  const [member, guest] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, ['삼투이', '손님이투이']);
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [member]);

  const startedDtms = buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm());
  const registerStartedMeeting = (book: { bookTitle: string; bookAuthor?: string }) =>
    registerMeetingWithDtmsByApi(apiPage, leader, clubId, book, startedDtms);
  const recordedMeeting = await registerStartedMeeting(RECORDED_BOOK);
  const unrecordedMeeting = await registerStartedMeeting(UNRECORDED_BOOK);
  const cancelledMeeting = await registerStartedMeeting({ bookTitle: CANCELLED_BOOK_TITLE });
  await cancelMeetingByApi(apiPage, leader, clubId, cancelledMeeting.meetingId);
  await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 5, bookTitle: UPCOMING_BOOK_TITLE });
  // 발제자가 없는 회차라 모임장이 발제를 쓴다
  await registerRecordByApi(apiPage, leader, clubId, recordedMeeting.meetingId, 'PRESENTATION', {
    recordText: '책장에서 셀 발제문',
    questionTextList: ['가장 오래 남은 장면은 무엇인가요?'],
  });

  preparation = {
    leader,
    member,
    guest,
    clubId,
    startDtm: startedDtms.startDtm,
    recordedMeeting,
    unrecordedMeeting,
  };
  await Promise.all([signupPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

async function waitForStarted(apiPage: Page): Promise<void> {
  const { leader, clubId, startDtm, recordedMeeting, unrecordedMeeting } = preparation;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(startDtm));
  for (const { meetingId } of [recordedMeeting, unrecordedMeeting]) {
    await waitForMeetingStat(apiPage, leader, clubId, meetingId, { meetingStat: 'RECORD_OPEN', dtm: startDtm });
  }
}

const mainOf = (page: Page): Locator => page.getByRole('main');

const readBookCount = (page: Page, count: number): Locator =>
  mainOf(page).getByRole('heading', { name: TEXT.READ_BOOK_COUNT(count), level: 2, exact: true });

const searchField = (page: Page): Locator => mainOf(page).getByPlaceholder(TEXT.SEARCH_PLACEHOLDER, { exact: true });

const viewType = (page: Page, name: string): Locator => mainOf(page).getByRole('radio', { name, exact: true });

// 표지 보기의 카드와 목록 보기의 줄은 모두 회차 노트로 가는 링크다. 모임 탭의 회차는 뒤에 회차 ID 가 없어 걸리지 않는다
const bookLinks = (page: Page): Locator =>
  mainOf(page).locator(`a[href^="/clubs/${preparation.clubId}/meetings/"]`).filter({ visible: true });

const bookLink = (page: Page, { bookTitle, meetingNo }: E2eBook): Locator =>
  mainOf(page).getByRole('link', { name: new RegExp(`^${bookTitle}, ${meetingNo}회차`) });

async function openBookshelf(page: Page): Promise<void> {
  await page.goto(ROUTE.BOOKSHELF(preparation.clubId));
  await waitForHydration(page);
  await expect(readBookCount(page, 2)).toBeVisible();
  await expect(bookLinks(page)).toHaveCount(2);
}

async function submitQuery(page: Page, query: string): Promise<void> {
  await searchField(page).fill(query);
  await searchField(page).press('Enter');
}

async function readBoxes(page: Page) {
  const [firstBox, secondBox] = [await bookLinks(page).nth(0).boundingBox(), await bookLinks(page).nth(1).boundingBox()];
  if (firstBox === null || secondBox === null) throw new Error('책 둘이 그려져야 자리를 잴 수 있다');
  return { firstBox, secondBox };
}

async function expectCoverView(page: Page): Promise<void> {
  await expect(viewType(page, TEXT.COVER_VIEW)).toBeChecked();
  await expect(viewType(page, TEXT.LIST_VIEW)).not.toBeChecked();
  await expect(visibleText(mainOf(page), '날짜')).toHaveCount(0);
  const { firstBox, secondBox } = await readBoxes(page);
  expect(secondBox.y, '격자는 한 줄에 나란히 놓인다').toBe(firstBox.y);
  expect(secondBox.x).toBeGreaterThan(firstBox.x);
}

async function expectListView(page: Page): Promise<void> {
  await expect(viewType(page, TEXT.LIST_VIEW)).toBeChecked();
  await expect(viewType(page, TEXT.COVER_VIEW)).not.toBeChecked();
  await expect(visibleText(mainOf(page), '날짜')).toBeVisible();
  const { firstBox, secondBox } = await readBoxes(page);
  expect(secondBox.x, '줄은 위아래로 쌓인다').toBe(firstBox.x);
  expect(secondBox.y).toBeGreaterThanOrEqual(firstBox.y + firstBox.height);
}

function waitForBookshelf(page: Page, clubId: number): Promise<Response> {
  return page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname === API_PATH.BOOKSHELF(clubId) &&
      response.status() !== 401
  );
}

test('빈 책장에 빈 문구가 보인다', async ({ page, openOtherPage }) => {
  const { leader } = preparation;
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 3, bookTitle: UPCOMING_BOOK_TITLE });

  await loginAs(page, leader);
  await page.goto(ROUTE.CLUB_HOME(clubId));
  await waitForHydration(page);
  await expect(mainOf(page).getByRole('link', { name: new RegExp(UPCOMING_BOOK_TITLE) })).toBeVisible();
  const tab = page
    .getByRole('navigation', { name: TEXT.CLUB_TABS })
    .getByRole('link', { name: TEXT.BOOKSHELF_TAB, exact: true });
  await tab.click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.BOOKSHELF(clubId));
  await expect(tab).toHaveAttribute('aria-current', 'page');
  await expect(visibleText(mainOf(page), TEXT.EMPTY)).toBeVisible();
  await expect(readBookCount(page, 0)).toBeVisible();
  await expect(mainOf(page).getByText(UPCOMING_BOOK_TITLE), '예정 회차의 책은 없다').toHaveCount(0);
});

test('책장에 지난 회차 책이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { member, clubId, startDtm, recordedMeeting, unrecordedMeeting } = preparation;
  await waitForStarted(await openOtherPage());
  const dtText = toDtText(startDtm);
  const [recorded, unrecorded] = [bookLink(page, RECORDED_BOOK), bookLink(page, UNRECORDED_BOOK)];

  await loginAs(page, member);
  await openBookshelf(page);
  // 시작 시각이 같으면 나중에 만든 회차가 먼저다
  await expect(bookLinks(page).nth(0)).toHaveAttribute('href', ROUTE.MEETING_NOTE(clubId, unrecordedMeeting.meetingId));
  await expect(bookLinks(page).nth(1)).toHaveAttribute('href', ROUTE.MEETING_NOTE(clubId, recordedMeeting.meetingId));
  for (const [card, { bookTitle, meetingNo }] of [
    [recorded, RECORDED_BOOK],
    [unrecorded, UNRECORDED_BOOK],
  ] as const) {
    await expect(visibleText(card, bookTitle)).toBeVisible();
    await expect(visibleText(card, `${TEXT.MEETING_NO(meetingNo)} · ${dtText}`)).toBeVisible();
  }
  await expect(visibleText(recorded, TEXT.RECORD_COUNT(1))).toBeVisible();
  await expect(visibleText(unrecorded, /기록/)).toHaveCount(0);
  await expect(bookLinks(page).locator('img')).toHaveCount(0);
  markPartUnjudged(testInfo, 'local 책 대역(FakeKakaoBookClient)이 표지 주소를 주지 않아 표지 그림이 보이는 구간 미판정');

  await viewType(page, TEXT.LIST_VIEW).click();
  for (const text of ['책', '날짜', '기록']) await expect(visibleText(mainOf(page), text)).toBeVisible();
  await expect(visibleText(mainOf(page), TEXT.MEETING_HEAD), '모임 탭과 표 머리에 하나씩 있다').toHaveCount(2);
  for (const [row, { bookTitle, bookAuthor, meetingNo }, recordText] of [
    [recorded, RECORDED_BOOK, TEXT.RECORD_COUNT(1)],
    [unrecorded, UNRECORDED_BOOK, TEXT.RECORD_EMPTY],
  ] as const) {
    for (const text of [bookTitle, bookAuthor, TEXT.MEETING_NO(meetingNo), dtText, recordText]) {
      await expect(visibleText(row, text)).toBeVisible();
    }
  }

  for (const [viewTypeName, book, { meetingId }] of [
    [TEXT.LIST_VIEW, UNRECORDED_BOOK, unrecordedMeeting],
    [TEXT.COVER_VIEW, RECORDED_BOOK, recordedMeeting],
  ] as const) {
    await openBookshelf(page);
    await viewType(page, viewTypeName).click();
    await bookLink(page, book).click();
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_NOTE(clubId, meetingId));
    await expect(
      mainOf(page).getByRole('heading', { name: TEXT.MEETING_NOTE_TITLE(book.meetingNo), exact: true })
    ).toBeVisible();
    await expect(visibleText(mainOf(page), `${book.bookTitle} · ${book.bookAuthor}`)).toBeVisible();
  }
});

test('모임원이 아니면 책장을 볼 수 없다', async ({ page, openOtherPage }) => {
  const { member, guest, clubId } = preparation;
  await waitForStarted(await openOtherPage());
  await loginAs(page, member);
  await openBookshelf(page);
  await expect(bookLink(page, RECORDED_BOOK)).toBeVisible();

  const guestPage = await openOtherPage();
  await loginAs(guestPage, guest);
  const received = waitForBookshelf(guestPage, clubId);
  await guestPage.goto(ROUTE.BOOKSHELF(clubId));
  const response = await received;
  expect({ status: response.status(), code: ((await response.json()) as { code: string }).code }).toEqual({
    status: 403,
    code: ERROR_CODE.CLUB_MEMBER_REQUIRED,
  });
  await expect(guestPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
  await expect(guestPage.getByText(RECORDED_BOOK.bookTitle)).toHaveCount(0);
  await expect(bookLinks(guestPage)).toHaveCount(0);
});

// Playwright 의 입력은 조합 이벤트를 만들지 않아 조합 중 Enter 를 이벤트로 보낸다
test('제목이나 저자로 책을 찾는다', async ({ page, openOtherPage }) => {
  const { member, clubId } = preparation;
  await waitForStarted(await openOtherPage());
  const [notFoundQuery, composingQuery] = ['없는 책 이름', '조합'];
  const queryList: (string | null)[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (request.method() === 'GET' && url.pathname === API_PATH.BOOKSHELF(clubId)) queryList.push(url.searchParams.get('query'));
  });

  await loginAs(page, member);
  await openBookshelf(page);
  for (const [query, book] of [
    ['달빛', RECORDED_BOOK],
    ['민진', UNRECORDED_BOOK],
  ] as const) {
    await submitQuery(page, query);
    await expect(bookLinks(page)).toHaveCount(1);
    await expect(bookLink(page, book)).toBeVisible();
    await expect(readBookCount(page, 2), '검색해도 권수는 책장 전체다').toBeVisible();
  }

  await submitQuery(page, notFoundQuery);
  await expect(visibleText(mainOf(page), TEXT.SEARCH_EMPTY(notFoundQuery))).toBeVisible();
  await expect(bookLinks(page)).toHaveCount(0);
  await expect(readBookCount(page, 2)).toBeVisible();

  await searchField(page).fill(composingQuery);
  await searchField(page).dispatchEvent('compositionstart', { data: '' });
  await searchField(page).dispatchEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 229, isComposing: true });
  await searchField(page).dispatchEvent('compositionend', { data: composingQuery });
  await submitQuery(page, '');
  await expect(bookLinks(page), '칸을 비우고 Enter 를 누르면 전체로 돌아온다').toHaveCount(2);
  await submitQuery(page, '정원');
  await expect(bookLinks(page)).toHaveCount(1);
  await expect(bookLink(page, UNRECORDED_BOOK)).toBeVisible();
  expect(queryList, '조합이 끝난 Enter 는 요청을 낸다').toEqual(
    expect.arrayContaining(['달빛', '민진', notFoundQuery, '정원'])
  );
  expect(queryList, '조합 중 Enter 는 요청을 내지 않는다').not.toContain(composingQuery);
});

test('표지와 목록 보기를 바꾼다', async ({ page, openOtherPage }) => {
  const { member } = preparation;
  await waitForStarted(await openOtherPage());
  await loginAs(page, member);
  await openBookshelf(page);
  await expectCoverView(page);

  await viewType(page, TEXT.LIST_VIEW).click();
  await expectListView(page);
  await expect(bookLink(page, RECORDED_BOOK)).toBeVisible();
  await expect(bookLink(page, UNRECORDED_BOOK)).toBeVisible();

  await viewType(page, TEXT.COVER_VIEW).click();
  await expectCoverView(page);
});

test('지난해 책에는 연도가 보인다', async ({ page, openOtherPage }) => {
  const { member, clubId, startDtm } = preparation;
  await waitForStarted(await openOtherPage());
  const lastYear = Number(getKstNow().slice(0, 4)) - 1;
  await replaceGetData<BookshelfData>(page, API_PATH.BOOKSHELF(clubId), (data) => ({
    ...data,
    bookshelfItemList: data.bookshelfItemList.map((item) =>
      item.bookTitle === UNRECORDED_BOOK.bookTitle ? { ...item, startDtm: `${lastYear}-12-16T19:30:00` } : item
    ),
  }));

  await loginAs(page, member);
  await openBookshelf(page);
  const bookDtTextList = [
    [UNRECORDED_BOOK, `${lastYear}년 12월 16일`],
    [RECORDED_BOOK, toDtText(startDtm)],
  ] as const;
  for (const [book, dtText] of bookDtTextList) {
    await expect(visibleText(bookLink(page, book), `${TEXT.MEETING_NO(book.meetingNo)} · ${dtText}`)).toBeVisible();
  }
  await viewType(page, TEXT.LIST_VIEW).click();
  for (const [book, dtText] of bookDtTextList) {
    await expect(visibleText(bookLink(page, book), dtText)).toBeVisible();
  }
});

test('좁은 화면의 목록 보기', async ({ page, openOtherPage }) => {
  const { member, startDtm } = preparation;
  await waitForStarted(await openOtherPage());
  const dtText = toDtText(startDtm);

  await loginAs(page, member);
  await openBookshelf(page);
  await viewType(page, TEXT.LIST_VIEW).click();
  await expect(visibleText(bookLink(page, UNRECORDED_BOOK), TEXT.RECORD_EMPTY), '넓은 화면에는 있다').toBeVisible();

  // 로그인은 웹 머리말의 프로필로 확인하므로 폭은 로그인 뒤에 줄인다
  await page.setViewportSize(MOBILE_VIEWPORT);
  await openBookshelf(page);
  await viewType(page, TEXT.LIST_VIEW).click();
  await expect(
    visibleText(bookLink(page, RECORDED_BOOK), `${RECORDED_BOOK.bookAuthor} · ${dtText} · ${TEXT.RECORD_COUNT(1)}`)
  ).toBeVisible();
  const unrecorded = bookLink(page, UNRECORDED_BOOK);
  await expect(visibleText(unrecorded, `${UNRECORDED_BOOK.bookAuthor} · ${dtText}`)).toBeVisible();
  await expect(unrecorded).not.toContainText('-', { useInnerText: true });
});
