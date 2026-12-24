import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { expectLoggedIn, submitLogin, waitForAccessExpired } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import { loginAs, registerClubsByApi, requestByApi, type ClubTestAccount } from './helpers/club';
import { joinClubByInviteLinkByApi, signupClubTestAccountsByApi } from './helpers/club-member';
import { closeClubByApi } from './helpers/club-setting';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  addMinutesToDtm,
  getKstNow,
  registerMeetingByApi,
  registerMeetingWithDtmsByApi,
  toDtText,
  type RegisteredMeeting,
} from './helpers/meeting';
import { PHOTO_ROUTE, expectPhotoColor, registerColorPhotosByApi } from './helpers/photo';
import {
  RECORD_ROUTE,
  RECORD_TEXT,
  confirmAlert,
  openMeeting,
  recordForm,
  registerRecordAnswerByApi,
  registerRecordByApi,
  registerRecordClub,
  type RecordClub,
} from './helpers/record';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  cancelMeetingByApi,
  getRemainingMs,
  updateMyRsvpByApi,
  waitForMeetingStat,
} from './helpers/rsvp';

const API_PATH = {
  MEETING_NOTE: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/note`,
  MEETING_NOTE_SUMMARY: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/note/summary`,
} as const;

const ROUTE = {
  ...RECORD_ROUTE,
  MEETING_NOTE: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}/note`,
  BOOKSHELF: (clubId: number) => `/clubs/${clubId}/bookshelf`,
} as const;

const TEXT = {
  MEETING_NOTE_LINK: '회차 노트 보기',
  MEETING_NOTE_TITLE: (meetingNo: number) => `${meetingNo}회차 노트`,
  MEETING_NO: (meetingNo: number) => `${meetingNo}회차`,
  MOBILE_BACK: '회차 상세로',
  LINK_COPY: '링크 복사',
  LINK_COPIED: '링크를 복사했어요',

  SUMMARY: '이번 회차 정리',
  SUMMARY_REGISTER: '정리 쓰기',
  SUMMARY_UPDATE: '수정',
  SUMMARY_SUBMIT: '저장',
  SUMMARY_CANCEL: '취소',
  SUMMARY_SAVED: '정리를 저장했어요',
  SUMMARY_LENGTH: (length: number) => `${length}/1000`,
  CANCEL_ALERT_TITLE: '작성 중인 내용이 저장되지 않아요.',
  CANCEL_ALERT_DESCRIPTION: '나갈까요?',
  CONTINUE: '계속 쓰기',
  LEAVE: '나가기',
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
  RETRY: '다시 확인',

  QUESTION: '발제 질문별 답',
  PRESENTER: (nickname: string) => `${nickname} 발제`,
  ANSWER_COUNT: RECORD_TEXT.ANSWER_COUNT,
  ANSWER_EMPTY: RECORD_TEXT.ANSWER_EMPTY,
  ANSWER_ALL: '답 모두 보기',
  REFLECTION: '후기에서',
  REFLECTION_COUNT: (count: number) => `후기 ${count}`,
  REFLECTION_VIEW: '전체 보기',
  QUOTE: '기억에 남는 구절',
  PHOTO: '이 회차 사진',
  PHOTO_COUNT: (count: number) => `${count}장`,
  ALBUM_LINK: '사진첩 보기',

  EMPTY: '아직 남긴 생각이 없어요',
  EMPTY_GUIDE: '후기를 남기면 여기에 모여요',
  RECORD_REGISTER: RECORD_TEXT.RECORD_REGISTER,
  RECORD_PERMISSION_REQUIRED: '참석한 모임원만 후기를 남길 수 있어요',

  READ_BOOK_COUNT: (count: number) => `함께 읽은 책 ${count}권`,
  COVER_VIEW: '표지',
  LIST_VIEW: '목록',
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
  NOT_FOUND: '페이지를 찾을 수 없어요',
} as const;

const ERROR_CODE = { CLUB_MEMBER_REQUIRED: '200014', MEETING_NOT_FOUND: '200015' } as const;

const SUMMARY_TEXT_MAX_LENGTH = 1000;
const MOBILE_VIEWPORT = { width: 375, height: 812 } as const;
const TEST_TIMEOUT_MS = 180_000;
const EXPIRY_TEST_TIMEOUT_MS = 300_000;
const PREPARATION_TIMEOUT_MS = 300_000;
const TOAST_TIMEOUT_MS = 15_000;
const CLOSING_MARGIN_MS = 1_000;
const PHOTO_NAME_PATTERN = /님이 .*\d{1,2}월 \d{1,2}일에 올린 사진$/;
const PHOTO_ORDER_PATTERN = /^\d+ \/ \d+$/;

const BOOK_AUTHOR = '김호연';
// 정리를 쓰는 시험은 저마다 자기 회차를 쓰고, 읽기만 하는 시험은 앞의 넷을 함께 쓴다. 적은 순서가 회차 번호다
const STARTED_BOOK_TITLE = {
  full: '생각이 다 모인 회차의 책',
  reflected: '후기만 있는 회차의 책',
  questioned: '발제만 있는 회차의 책',
  empty: '아무도 쓰지 않은 회차의 책',
  written: '정리를 쓸 회차의 책',
  failed: '정리 저장이 실패할 회차의 책',
  refetchFailed: '저장 뒤 노트를 못 받을 회차의 책',
  cleared: '정리를 비울 회차의 책',
  cancelled: '정리를 쓰다 말 회차의 책',
} as const;

type StartedMeetingKey = keyof typeof STARTED_BOOK_TITLE;

const STARTED_MEETING_KEY_LIST = Object.keys(STARTED_BOOK_TITLE) as StartedMeetingKey[];

const toMeetingNo = (key: StartedMeetingKey): number => STARTED_MEETING_KEY_LIST.indexOf(key) + 1;

const [THREE_ANSWER_QUESTION, TWO_ANSWER_QUESTION] = ['주인공의 선택에 동의하나요?', '가장 오래 남은 장면은 무엇인가요?'];
const PRESENTATION = {
  recordText: '생각을 모을 발제문',
  quoteText: '발제에 옮긴 구절',
  quotePageNo: 87,
  questionTextList: [THREE_ANSWER_QUESTION, TWO_ANSWER_QUESTION],
} as const;
const ANSWER_TEXT = {
  first: '가장 먼저 단 답',
  second: '두 번째로 단 답',
  third: '세 번째로 단 답',
  otherFirst: '다른 질문에 먼저 단 답',
  otherSecond: '다른 질문에 나중에 단 답',
} as const;
// 카드 폭에서 두 줄을 넘고 서버가 자르는 300자보다 짧다
const LONG_REFLECTION_TEXT = Array(14).fill('길게 이어지는 후기의 문장이에요.').join(' ');
const SHORT_REFLECTION_TEXT = '짧게 남긴 후기';
const REFLECTION_QUOTE_TEXT = '후기에 옮긴 구절';
const REFLECTED_TEXT = '발제 없이 남긴 후기';

interface MeetingNoteRecords {
  leaderReflectionId: number;
  memberReflectionId: number;
}

interface Preparation extends RecordClub {
  startDtm: string;
  started: Record<StartedMeetingKey, RegisteredMeeting>;
  presentationId: number;
  questionedPresentationId: number;
  closing: Record<'clubId' | 'summarizedMeetingId' | 'recordedMeetingId' | 'emptyMeetingId', number>;
  closingEndDtm: string;
}

let preparation: Preparation;
let noteRecordsPromise: Promise<MeetingNoteRecords> | undefined;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

// 회차 노트는 시작 시각이 실제로 지난 회차에만 있다. 참석 응답은 마감 전에만 되므로 회차와 응답을 먼저 넣고 기록은 그 뒤에 넣는다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [signupPage, apiPage] = [await openPage(), await openPage()];
  const club = await registerRecordClub(signupPage, apiPage, testInfo);
  const { clubId, leader, presenter, presenterAccountId, member, absentee } = club;
  const [closingClubId] = await registerClubsByApi(apiPage, leader, 1);

  const startedDtms = buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm());
  const started = {} as Preparation['started'];
  for (const key of STARTED_MEETING_KEY_LIST) {
    started[key] = await registerMeetingWithDtmsByApi(
      apiPage,
      leader,
      clubId,
      { bookTitle: STARTED_BOOK_TITLE[key], bookAuthor: BOOK_AUTHOR, presenterAccountId },
      startedDtms
    );
  }
  // 진행 중인 회차가 있으면 모임을 끝낼 수 없으므로 끝낼 모임의 회차는 가장 짧게 둔다
  const closingDtms = { ...startedDtms, endDtm: addMinutesToDtm(startedDtms.startDtm, 5) };
  const registerClosingMeeting = async (bookTitle: string): Promise<number> =>
    (await registerMeetingWithDtmsByApi(apiPage, leader, closingClubId, { bookTitle }, closingDtms)).meetingId;
  const closing = {
    clubId: closingClubId,
    summarizedMeetingId: await registerClosingMeeting('정리가 남을 회차의 책'),
    recordedMeetingId: await registerClosingMeeting('기록만 남을 회차의 책'),
    emptyMeetingId: await registerClosingMeeting('빈 채로 끝날 회차의 책'),
  };
  for (const [account, meetingClubId, meetingId, rsvpStat] of [
    [leader, clubId, started.full.meetingId, 'ATTENDING'],
    [member, clubId, started.full.meetingId, 'ATTENDING'],
    [member, clubId, started.reflected.meetingId, 'ATTENDING'],
    [leader, clubId, started.empty.meetingId, 'ATTENDING'],
    [absentee, clubId, started.empty.meetingId, 'ABSENT'],
    [leader, closingClubId, closing.emptyMeetingId, 'ATTENDING'],
  ] as const) {
    await updateMyRsvpByApi(apiPage, account, meetingClubId, meetingId, rsvpStat);
  }

  const presentationIds = {} as Record<StartedMeetingKey, number>;
  for (const key of ['full', 'questioned', 'written', 'failed', 'refetchFailed', 'cleared', 'cancelled'] as const) {
    presentationIds[key] = await registerRecordByApi(
      apiPage,
      presenter,
      clubId,
      started[key].meetingId,
      'PRESENTATION',
      PRESENTATION
    );
  }
  for (const [author, questionText, answerText] of [
    [member, THREE_ANSWER_QUESTION, ANSWER_TEXT.first],
    [leader, THREE_ANSWER_QUESTION, ANSWER_TEXT.second],
    [absentee, THREE_ANSWER_QUESTION, ANSWER_TEXT.third],
    [leader, TWO_ANSWER_QUESTION, ANSWER_TEXT.otherFirst],
    [member, TWO_ANSWER_QUESTION, ANSWER_TEXT.otherSecond],
  ] as const) {
    await registerRecordAnswerByApi(apiPage, author, clubId, presentationIds.full, { questionText, answerText });
  }

  preparation = {
    ...club,
    startDtm: startedDtms.startDtm,
    started,
    presentationId: presentationIds.full,
    questionedPresentationId: presentationIds.questioned,
    closing,
    closingEndDtm: closingDtms.endDtm,
  };
  await Promise.all([signupPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

// 후기와 사진은 시작한 뒤에만 남길 수 있어 첫 시험이 기다렸다가 한 번만 넣는다. 사진은 뒤에 올린 것이 앞에 온다
async function registerNoteRecords(apiPage: Page): Promise<MeetingNoteRecords> {
  const { clubId, leader, member, started } = preparation;
  const { meetingId } = started.full;
  const registerReflection = (
    author: ClubTestAccount,
    reflectedMeetingId: number,
    recordText: string,
    quoteText?: string
  ) => registerRecordByApi(apiPage, author, clubId, reflectedMeetingId, 'REFLECTION', { recordText, quoteText });
  const leaderReflectionId = await registerReflection(leader, meetingId, LONG_REFLECTION_TEXT);
  const memberReflectionId = await registerReflection(member, meetingId, SHORT_REFLECTION_TEXT, REFLECTION_QUOTE_TEXT);
  await registerReflection(member, started.reflected.meetingId, REFLECTED_TEXT);
  await registerColorPhotosByApi(apiPage, member, clubId, ['red', 'green', 'blue', 'yellow', 'magenta'], meetingId);
  return { leaderReflectionId, memberReflectionId };
}

async function waitForNotes(apiPage: Page): Promise<MeetingNoteRecords> {
  const { clubId, leader, startDtm, started } = preparation;
  test.setTimeout(test.info().timeout + getRemainingMs(startDtm));
  await waitForMeetingStat(apiPage, leader, clubId, started.full.meetingId, { meetingStat: 'RECORD_OPEN', dtm: startDtm });
  noteRecordsPromise ??= registerNoteRecords(apiPage);
  return noteRecordsPromise;
}

async function updateNoteSummaryByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number,
  meetingId: number,
  summaryText: string
): Promise<void> {
  await requestByApi(apiPage, manager, 'PUT', API_PATH.MEETING_NOTE_SUMMARY(clubId, meetingId), { summaryText });
}

const mainOf = (page: Page): Locator => page.getByRole('main');

const noteTitle = (page: Page, meetingNo: number): Locator =>
  mainOf(page).getByRole('heading', { name: TEXT.MEETING_NOTE_TITLE(meetingNo), exact: true });

const noteLink = (page: Page): Locator =>
  mainOf(page).getByRole('link', { name: TEXT.MEETING_NOTE_LINK, exact: true });

const noteSection = (page: Page, name: string): Locator => mainOf(page).getByRole('region', { name, exact: true });

const recordRegisterLink = (page: Page): Locator =>
  mainOf(page).getByRole('link', { name: TEXT.RECORD_REGISTER, exact: true });

const photoLinks = (page: Page): Locator =>
  noteSection(page, TEXT.PHOTO).getByRole('link', { name: PHOTO_NAME_PATTERN });

const questionBox = (page: Page, questionText: string): Locator =>
  noteSection(page, TEXT.QUESTION).getByRole('region', { name: questionText, exact: true });

const answerCards = (box: Locator): Locator => box.getByRole('listitem').getByRole('link');

// 답이 없는 질문은 상자 전체가 기록 상세로 가는 링크다
const unansweredQuestion = (page: Page, questionText: string): Locator =>
  noteSection(page, TEXT.QUESTION).getByRole('link').filter({ hasText: questionText });

const summary = {
  section: (page: Page) => noteSection(page, TEXT.SUMMARY),
  button: (page: Page, name: string) => summary.section(page).getByRole('button', { name, exact: true }),
  field: (page: Page) => summary.section(page).getByRole('textbox', { name: TEXT.SUMMARY, exact: true }),
} as const;

const isNoteRequest = (response: Response, method: 'GET' | 'PUT', path: string): boolean =>
  response.request().method() === method && new URL(response.url()).pathname === path && response.status() !== 401;

async function openNotePath(page: Page, clubId: number, meetingId: number, meetingNo: number): Promise<void> {
  await page.goto(ROUTE.MEETING_NOTE(clubId, meetingId));
  await waitForHydration(page);
  await expect(noteTitle(page, meetingNo)).toBeVisible();
}

function openNote(page: Page, key: StartedMeetingKey): Promise<void> {
  const { clubId, started } = preparation;
  return openNotePath(page, clubId, started[key].meetingId, toMeetingNo(key));
}

async function openRejectedNote(
  page: Page,
  uri: string,
  clubId: number,
  meetingId: number
): Promise<{ status: number; code: string }> {
  const received = page.waitForResponse((response) =>
    isNoteRequest(response, 'GET', API_PATH.MEETING_NOTE(clubId, meetingId))
  );
  await page.goto(uri);
  const response = await received;
  return { status: response.status(), code: ((await response.json()) as { code: string }).code };
}

async function submitSummary(page: Page, meetingId: number): Promise<void> {
  const path = API_PATH.MEETING_NOTE_SUMMARY(preparation.clubId, meetingId);
  const updated = page.waitForResponse((response) => isNoteRequest(response, 'PUT', path));
  await summary.button(page, TEXT.SUMMARY_SUBMIT).click();
  expect((await updated).status(), '정리 저장 응답').toBe(200);
}

test('시작하지 않은 회차의 노트는 없다', async ({ page, openOtherPage }) => {
  const { clubId, leader } = preparation;
  const apiPage = await openOtherPage();
  const upcomingMeeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '시작하지 않은 회차의 책',
  });
  const cancelledMeeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '취소된 회차의 책',
  });
  await cancelMeetingByApi(apiPage, leader, clubId, cancelledMeeting.meetingId);

  await loginAs(page, leader);
  await openMeeting(page, clubId, upcomingMeeting.meetingId, upcomingMeeting.requestBody.bookTitle);
  await expect(noteLink(page), '시작하지 않은 회차 상세에는 링크가 없다').toHaveCount(0);
  for (const { meetingId } of [upcomingMeeting, cancelledMeeting]) {
    const rejected = await openRejectedNote(page, ROUTE.MEETING_NOTE(clubId, meetingId), clubId, meetingId);
    expect(rejected).toEqual({ status: 404, code: ERROR_CODE.MEETING_NOT_FOUND });
    await expect(page.getByRole('heading', { name: TEXT.NOT_FOUND, level: 1 })).toBeVisible();
  }
});

test('회차 상세에서 회차 노트를 연다', async ({ page, openOtherPage }) => {
  const { clubId, absentee, startDtm, started } = preparation;
  const { meetingId } = started.full;
  await waitForNotes(await openOtherPage());

  // 응답하지 않은 모임원에게도 링크가 있다
  await loginAs(page, absentee);
  await openMeeting(page, clubId, meetingId, STARTED_BOOK_TITLE.full);
  await noteLink(page).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_NOTE(clubId, meetingId));
  await expect(noteTitle(page, toMeetingNo('full'))).toBeVisible();
  await expect(visibleText(mainOf(page), `${STARTED_BOOK_TITLE.full} · ${BOOK_AUTHOR}`)).toBeVisible();
  // 좁은 화면에만 보이는 저자가 같은 줄에 숨어 있어 보이는 글로 견준다
  await expect(mainOf(page).getByText('참석 2명').filter({ visible: true })).toHaveText(
    `${toDtText(startDtm, { hasDayOfWeek: true })} · 참석 2명`,
    { useInnerText: true }
  );

  await mainOf(page)
    .getByRole('link', { name: TEXT.MEETING_NO(toMeetingNo('full')), exact: true })
    .click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
});

test('책장에서 회차 노트를 연다', async ({ page, openOtherPage }) => {
  const { clubId, member, started } = preparation;
  await waitForNotes(await openOtherPage());
  const bookLinks = mainOf(page).locator(`a[href^="/clubs/${clubId}/meetings/"]`).filter({ visible: true });
  const bookCount = STARTED_MEETING_KEY_LIST.length;

  await loginAs(page, member);
  for (const [viewTypeName, key] of [
    [TEXT.COVER_VIEW, 'full'],
    [TEXT.LIST_VIEW, 'empty'],
  ] as const) {
    await page.goto(ROUTE.BOOKSHELF(clubId));
    await waitForHydration(page);
    await expect(
      mainOf(page).getByRole('heading', { name: TEXT.READ_BOOK_COUNT(bookCount), level: 2, exact: true })
    ).toBeVisible();
    await mainOf(page).getByRole('radio', { name: viewTypeName, exact: true }).click();
    await expect(bookLinks).toHaveCount(bookCount);
    for (let index = 0; index < bookCount; index += 1) {
      await expect(visibleText(bookLinks.nth(index), /^회차 노트 보기\s*›$/)).toBeVisible();
    }
    await bookLinks.filter({ hasText: STARTED_BOOK_TITLE[key] }).click();
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_NOTE(clubId, started[key].meetingId));
    await expect(noteTitle(page, toMeetingNo(key))).toBeVisible();
  }
});

test('회차의 생각이 한 화면에 모인다', async ({ page, openOtherPage }) => {
  const { leader, presenter, member, absentee } = preparation;
  await waitForNotes(await openOtherPage());
  const [leaderNickname, presenterNickname, memberNickname] = [leader, presenter, member].map(
    ({ account }) => account.nickname
  );

  await loginAs(page, absentee);
  await openNote(page, 'full');
  await expect(visibleText(noteSection(page, TEXT.QUESTION), TEXT.PRESENTER(presenterNickname))).toBeVisible();
  for (const [questionText, answerCount, answerList] of [
    [
      THREE_ANSWER_QUESTION,
      3,
      [
        [memberNickname, ANSWER_TEXT.first],
        [leaderNickname, ANSWER_TEXT.second],
      ],
    ],
    [
      TWO_ANSWER_QUESTION,
      2,
      [
        [leaderNickname, ANSWER_TEXT.otherFirst],
        [memberNickname, ANSWER_TEXT.otherSecond],
      ],
    ],
  ] as const) {
    const box = questionBox(page, questionText);
    await expect(visibleText(box, TEXT.ANSWER_COUNT(answerCount))).toBeVisible();
    for (const [nickname, answerText] of answerList) {
      const card = answerCards(box).filter({ hasText: answerText });
      await expect(visibleText(card, nickname)).toBeVisible();
      await expect(visibleText(card, answerText)).toBeVisible();
    }
  }

  const reflections = noteSection(page, TEXT.REFLECTION);
  await expect(visibleText(reflections, TEXT.REFLECTION_COUNT(2))).toBeVisible();
  const reflectionCards = reflections.getByRole('link');
  await expect(reflectionCards, '최근에 올린 후기가 먼저다').toHaveText([
    new RegExp(SHORT_REFLECTION_TEXT),
    new RegExp(LONG_REFLECTION_TEXT),
  ]);
  for (const [index, nickname] of [memberNickname, leaderNickname].entries()) {
    const card = reflectionCards.nth(index);
    await expect(visibleText(card, `${nickname} · ${toDtText(getKstNow())}`)).toBeVisible();
    await expect(visibleText(card, /^전체 보기/)).toBeVisible();
  }
  const { clientHeight, scrollHeight, lineHeight } = await visibleText(reflections, LONG_REFLECTION_TEXT).evaluate(
    (element) => ({
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight),
    })
  );
  expect(scrollHeight, '표본이 두 줄보다 길어야 줄인 것을 볼 수 있다').toBeGreaterThan(lineHeight * 2 + 1);
  expect(Math.abs(clientHeight - lineHeight * 2), '후기는 첫 두 줄만 보인다').toBeLessThanOrEqual(1);

  const quotes = noteSection(page, TEXT.QUOTE).getByRole('blockquote');
  await expect(quotes).toHaveCount(2);
  for (const [index, quoteText, writerText] of [
    [0, PRESENTATION.quoteText, `p. ${PRESENTATION.quotePageNo} · ${presenterNickname}`],
    [1, REFLECTION_QUOTE_TEXT, memberNickname],
  ] as const) {
    await expect(visibleText(quotes.nth(index), quoteText)).toBeVisible();
    await expect(visibleText(quotes.nth(index), writerText)).toBeVisible();
  }

  const photos = noteSection(page, TEXT.PHOTO);
  await expect(visibleText(photos, TEXT.PHOTO_COUNT(5))).toBeVisible();
  await expect(photoLinks(page)).toHaveCount(4);
  for (const [index, color] of (['magenta', 'yellow', 'blue', 'green'] as const).entries()) {
    await expectPhotoColor(photoLinks(page).nth(index), color);
  }
  await expect(photos.getByRole('link', { name: TEXT.ALBUM_LINK, exact: true })).toBeVisible();
});

test('발제가 없으면 답 묶음이 없다', async ({ page, openOtherPage }) => {
  const { member } = preparation;
  await waitForNotes(await openOtherPage());
  await loginAs(page, member);
  await openNote(page, 'full');
  await expect(noteSection(page, TEXT.QUESTION)).toBeVisible();

  await openNote(page, 'reflected');
  await expect(visibleText(noteSection(page, TEXT.REFLECTION), REFLECTED_TEXT)).toBeVisible();
  await expect(noteSection(page, TEXT.QUESTION)).toHaveCount(0);
  await expect(visibleText(mainOf(page), TEXT.QUESTION)).toHaveCount(0);
});

test('노트에서 기록과 사진으로 간다', async ({ page, openOtherPage }) => {
  const { clubId, absentee, presentationId, started } = preparation;
  const { memberReflectionId, leaderReflectionId } = await waitForNotes(await openOtherPage());
  await loginAs(page, absentee);

  const answerCard = answerCards(questionBox(page, TWO_ANSWER_QUESTION)).filter({ hasText: ANSWER_TEXT.otherFirst });
  const reflectionCard = noteSection(page, TEXT.REFLECTION).getByRole('link').filter({ hasText: SHORT_REFLECTION_TEXT });
  for (const { target, recordId, recordText } of [
    { target: answerCard, recordId: presentationId, recordText: PRESENTATION.recordText },
    {
      target: visibleText(reflectionCard, /^전체 보기/),
      recordId: memberReflectionId,
      recordText: SHORT_REFLECTION_TEXT,
    },
    {
      target: visibleText(noteSection(page, TEXT.REFLECTION), LONG_REFLECTION_TEXT),
      recordId: leaderReflectionId,
      recordText: LONG_REFLECTION_TEXT,
    },
  ]) {
    await openNote(page, 'full');
    await target.click();
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, recordId));
    await expect(visibleText(mainOf(page), recordText)).toBeVisible();
  }

  await openNote(page, 'full');
  await photoLinks(page).nth(1).click();
  await expect(page).toHaveURL((url) => url.pathname === PHOTO_ROUTE.PHOTOS(clubId));
  const viewer = page.getByRole('dialog').filter({ has: page.getByText(PHOTO_ORDER_PATTERN) });
  await expect(visibleText(viewer, '2 / 5')).toBeVisible();
  await expectPhotoColor(viewer.locator('img').filter({ visible: true }), 'yellow');

  await openNote(page, 'full');
  await noteSection(page, TEXT.PHOTO).getByRole('link', { name: TEXT.ALBUM_LINK, exact: true }).click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === PHOTO_ROUTE.PHOTOS(clubId) &&
      url.searchParams.get('meetingId') === String(started.full.meetingId)
  );
  await expect(
    mainOf(page).getByRole('link', { name: new RegExp(`^${toMeetingNo('full')}회차 · .* · ${STARTED_BOOK_TITLE.full}`) })
  ).toBeFocused();
});

test('정리 쓰기는 모임 관리자에게만 있다', async ({ page, openOtherPage }) => {
  const { leader, member } = preparation;
  await waitForNotes(await openOtherPage());
  const memberPage = await openOtherPage();
  await loginAs(page, leader);
  await loginAs(memberPage, member);
  for (const { rolePage, count } of [
    { rolePage: page, count: 1 },
    { rolePage: memberPage, count: 0 },
  ]) {
    await openNote(rolePage, 'reflected');
    await expect(visibleText(noteSection(rolePage, TEXT.REFLECTION), REFLECTED_TEXT)).toBeVisible();
    await expect(summary.section(rolePage)).toHaveCount(count);
    await expect(mainOf(rolePage).getByRole('button', { name: TEXT.SUMMARY_REGISTER, exact: true })).toHaveCount(count);
  }
});

test('모임 관리자가 정리를 쓰고 모임원이 읽는다', async ({ page, openOtherPage }) => {
  const { leader, member, started } = preparation;
  await waitForNotes(await openOtherPage());
  const dialogTypeList: string[] = [];
  page.on('dialog', (dialog) => {
    dialogTypeList.push(dialog.type());
    void dialog.accept();
  });
  await loginAs(page, leader);
  await openNote(page, 'written');
  await summary.button(page, TEXT.SUMMARY_REGISTER).click();
  const field = summary.field(page);
  const almostFull = '가'.repeat(SUMMARY_TEXT_MAX_LENGTH - 1);
  await field.fill(almostFull);
  await expect(visibleText(summary.section(page), TEXT.SUMMARY_LENGTH(SUMMARY_TEXT_MAX_LENGTH - 1))).toBeVisible();
  await field.press('Control+End');
  await field.pressSequentially('나다');
  await expect(visibleText(summary.section(page), TEXT.SUMMARY_LENGTH(SUMMARY_TEXT_MAX_LENGTH))).toBeVisible();
  await expect(field).toHaveValue(`${almostFull}나`);

  await field.fill('함께 읽은 첫 줄이에요\n둘째 줄이에요');
  await submitSummary(page, started.written.meetingId);
  await expect(visibleText(page, TEXT.SUMMARY_SAVED)).toBeVisible();
  await expect(field).toHaveCount(0);
  await expect(summary.button(page, TEXT.SUMMARY_UPDATE)).toBeVisible();

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  for (const readerPage of [page, memberPage]) {
    await openNote(readerPage, 'written');
    const summaryText = visibleText(summary.section(readerPage), /^함께 읽은 첫 줄이에요\s+둘째 줄이에요$/);
    await expect(summaryText).toBeVisible();
    expect(await summaryText.innerText(), '쓴 줄바꿈을 지킨다').toBe('함께 읽은 첫 줄이에요\n둘째 줄이에요');
    await expect(
      visibleText(summary.section(readerPage), `${leader.account.nickname} · ${toDtText(getKstNow())}`)
    ).toBeVisible();
  }
  await expect(summary.button(memberPage, TEXT.SUMMARY_UPDATE)).toHaveCount(0);
  expect(dialogTypeList, '저장한 뒤에는 떠나도 경고하지 않는다').toEqual([]);
});

test('정리 저장에 실패하면 입력이 남는다', async ({ page, openOtherPage }) => {
  const { clubId, leader, started } = preparation;
  const { meetingId } = started.failed;
  const written = '저장하지 못한 정리\n둘째 줄';
  await waitForNotes(await openOtherPage());
  await loginAs(page, leader);
  await openNote(page, 'failed');

  // 5xx 와 응답 끊김은 실서버로 만들 수 없다. 저장된 경우만 서버에 실제로 보내고 응답을 버린다
  let failure: 'serverError' | 'unsaved' | 'saved' = 'serverError';
  let updateReqCount = 0;
  const savedStatusList: number[] = [];
  await page.route(
    (url) => url.pathname === API_PATH.MEETING_NOTE_SUMMARY(clubId, meetingId),
    async (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      updateReqCount += 1;
      if (failure === 'serverError') {
        return route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } });
      }
      if (failure === 'unsaved') return route.abort('failed');
      const response = await route.fetch();
      // 만료된 토큰의 401 은 돌려줘야 화면이 토큰을 다시 받아 저장을 이어 간다
      if (response.status() === 401) return route.fulfill({ response });
      savedStatusList.push(response.status());
      await route.abort('failed');
    }
  );
  const field = summary.field(page);
  const submit = summary.button(page, TEXT.SUMMARY_SUBMIT);
  const reqFailed = visibleText(page, TEXT.REQ_FAILED);
  const retry = page.getByRole('button', { name: TEXT.RETRY, exact: true });
  const expectInputKept = async () => {
    await expect(reqFailed).toBeVisible();
    await expect(field).toHaveValue(written);
    await expect(field).toBeEditable();
    await expect(submit).toBeEnabled();
  };
  const submitAndLoseResponse = async () => {
    await submit.click();
    await expect(visibleText(page, TEXT.UNKNOWN_RESULT)).toBeVisible();
    await expect(field).toHaveValue(written);
    await expect(field).toBeDisabled();
  };
  const checkResult = async () => {
    const received = page.waitForResponse((response) =>
      isNoteRequest(response, 'GET', API_PATH.MEETING_NOTE(clubId, meetingId))
    );
    await retry.click();
    expect((await received).status(), '다시 확인은 노트를 다시 받는다').toBe(200);
  };

  await summary.button(page, TEXT.SUMMARY_REGISTER).click();
  await field.fill(written);
  await submit.click();
  await expectInputKept();
  await expect(reqFailed, '다음 토스트와 섞이지 않게 닫히기를 기다린다').toHaveCount(0, { timeout: TOAST_TIMEOUT_MS });

  failure = 'unsaved';
  await submitAndLoseResponse();
  let sentReqCount = updateReqCount;
  await checkResult();
  await expectInputKept();
  await expect(submit, '다시 확인한 뒤에 초점이 토스트에 남지 않는다').toBeFocused();
  expect(updateReqCount, '다시 확인은 저장을 다시 보내지 않는다').toBe(sentReqCount);

  failure = 'saved';
  await submitAndLoseResponse();
  sentReqCount = updateReqCount;
  await checkResult();
  const saved = visibleText(page, TEXT.SUMMARY_SAVED);
  await expect(saved).toBeVisible();
  await expect(field).toHaveCount(0);
  await expect(summary.button(page, TEXT.SUMMARY_UPDATE)).toBeFocused();
  await expect(visibleText(summary.section(page), /^저장하지 못한 정리\s+둘째 줄$/)).toBeVisible();
  expect(updateReqCount, '다시 확인은 저장을 다시 보내지 않는다').toBe(sentReqCount);
  expect(savedStatusList, '서버에 닿은 저장은 한 번이고 성공했다').toEqual([200]);
  await expect(saved, '결과 토스트는 저절로 사라진다').toHaveCount(0, { timeout: TOAST_TIMEOUT_MS });
});

test('저장한 정리를 다시 받지 못하면 옛 글로 고치지 않는다', async ({ page, openOtherPage }) => {
  const { clubId, leader, started } = preparation;
  const { meetingId } = started.refetchFailed;
  const [oldText, savedText] = ['고치기 전의 정리', '방금 저장한 정리'];
  const apiPage = await openOtherPage();
  await waitForNotes(apiPage);
  await updateNoteSummaryByApi(apiPage, leader, clubId, meetingId, oldText);
  await loginAs(page, leader);
  await openNote(page, 'refetchFailed');

  // 저장은 실서버에 닿고 노트 조회의 5xx 만 만든다
  let isRefetchFailing = false;
  let failedReqCount = 0;
  await page.route(
    (url) => url.pathname === API_PATH.MEETING_NOTE(clubId, meetingId),
    async (route) => {
      if (route.request().method() !== 'GET' || !isRefetchFailing) return route.fallback();
      failedReqCount += 1;
      await route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } });
    }
  );
  const field = summary.field(page);
  const update = summary.button(page, TEXT.SUMMARY_UPDATE);
  await update.click();
  await expect(field).toHaveValue(oldText);
  await field.fill(savedText);
  isRefetchFailing = true;
  await submitSummary(page, meetingId);
  await expect(visibleText(page, TEXT.SUMMARY_SAVED)).toBeVisible();
  await expect(field).toHaveCount(0);
  const failedCountAfterSave = failedReqCount;
  expect(failedCountAfterSave, '저장 뒤의 노트 조회가 실패했다').toBeGreaterThan(0);

  await update.click();
  await expect(visibleText(page, TEXT.REQ_FAILED)).toBeVisible();
  expect(failedReqCount, '열기 전에 노트를 다시 받는다').toBeGreaterThan(failedCountAfterSave);
  await expect(field, '받지 못하면 열지 않는다').toHaveCount(0);

  isRefetchFailing = false;
  await update.click();
  await expect(field).toHaveValue(savedText);
});

test('노트 링크는 모임원에게만 열린다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, member, started } = preparation;
  const { meetingId } = started.reflected;
  const apiPage = await openOtherPage();
  await waitForNotes(apiPage);
  const [guest] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, ['손님이투이']);

  await loginAs(page, member);
  await openNote(page, 'reflected');
  await mainOf(page).getByRole('button', { name: TEXT.LINK_COPY, exact: true }).click();
  await expect(visibleText(page, TEXT.LINK_COPIED)).toBeVisible();
  const noteUri = new URL(ROUTE.MEETING_NOTE(clubId, meetingId), page.url()).href;
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(noteUri);

  const guestPage = await openOtherPage();
  await loginAs(guestPage, guest);
  expect(await openRejectedNote(guestPage, noteUri, clubId, meetingId)).toEqual({
    status: 403,
    code: ERROR_CODE.CLUB_MEMBER_REQUIRED,
  });
  await expect(guestPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
  for (const text of [STARTED_BOOK_TITLE.reflected, REFLECTED_TEXT]) {
    await expect(guestPage.getByText(text)).toHaveCount(0);
  }
});

test('기록이 없으면 처음 화면이 보인다', async ({ page, openOtherPage }) => {
  const { clubId, leader, started } = preparation;
  await waitForNotes(await openOtherPage());
  await loginAs(page, leader);
  await openNote(page, 'reflected');
  await expect(summary.button(page, TEXT.SUMMARY_REGISTER), '기록이 있으면 모임장에게 보인다').toBeVisible();

  await openNote(page, 'empty');
  for (const text of [TEXT.EMPTY, TEXT.EMPTY_GUIDE]) await expect(visibleText(mainOf(page), text)).toBeVisible();
  await expect(mainOf(page).getByRole('button', { name: TEXT.SUMMARY_REGISTER, exact: true })).toHaveCount(0);
  await expect(visibleText(mainOf(page), TEXT.RECORD_PERMISSION_REQUIRED)).toHaveCount(0);
  await recordRegisterLink(page).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD_REGISTER(clubId, started.empty.meetingId));
  await expect(recordForm.recordText(page)).toBeVisible();
});

test('쓸 수 없는 모임원에게는 기록 쓰기가 없다', async ({ page, openOtherPage }) => {
  const { leader, absentee } = preparation;
  await waitForNotes(await openOtherPage());
  await loginAs(page, leader);
  await openNote(page, 'empty');
  await expect(recordRegisterLink(page), '참석한 사람에게는 있다').toBeVisible();

  const absenteePage = await openOtherPage();
  await loginAs(absenteePage, absentee);
  await openNote(absenteePage, 'empty');
  for (const text of [TEXT.EMPTY, TEXT.RECORD_PERMISSION_REQUIRED]) {
    await expect(visibleText(mainOf(absenteePage), text)).toBeVisible();
  }
  await expect(recordRegisterLink(absenteePage)).toHaveCount(0);
});

test('답은 두 개까지 보이고 모두 보기로 간다', async ({ page, openOtherPage }) => {
  const { clubId, absentee, presentationId } = preparation;
  await waitForNotes(await openOtherPage());
  // 셋째 답을 쓴 사람이다. 기록 상세와 달리 내 답도 앞에 오지 않는다
  await loginAs(page, absentee);
  await openNote(page, 'full');
  const answerAll = (box: Locator): Locator => box.getByRole('link', { name: TEXT.ANSWER_ALL, exact: true });
  const [threeAnswerBox, twoAnswerBox] = [THREE_ANSWER_QUESTION, TWO_ANSWER_QUESTION].map((text) => questionBox(page, text));

  await expect(answerCards(threeAnswerBox)).toHaveText([new RegExp(ANSWER_TEXT.first), new RegExp(ANSWER_TEXT.second)]);
  await expect(visibleText(threeAnswerBox, TEXT.ANSWER_COUNT(3))).toBeVisible();
  await expect(answerAll(threeAnswerBox)).toBeVisible();
  await expect(answerCards(twoAnswerBox)).toHaveText([
    new RegExp(ANSWER_TEXT.otherFirst),
    new RegExp(ANSWER_TEXT.otherSecond),
  ]);
  await expect(visibleText(twoAnswerBox, TEXT.ANSWER_COUNT(2))).toBeVisible();
  await expect(answerAll(twoAnswerBox)).toHaveCount(0);

  await answerAll(threeAnswerBox).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, presentationId));
  await expect(visibleText(mainOf(page), ANSWER_TEXT.third)).toBeVisible();
});

test('발제만 있어도 질문이 보인다', async ({ page, openOtherPage }) => {
  const { clubId, member, questionedPresentationId } = preparation;
  await waitForNotes(await openOtherPage());
  await loginAs(page, member);
  await openNote(page, 'empty');
  await expect(visibleText(mainOf(page), TEXT.EMPTY)).toBeVisible();

  await openNote(page, 'questioned');
  for (const questionText of PRESENTATION.questionTextList) {
    const question = unansweredQuestion(page, questionText);
    await expect(visibleText(question, TEXT.ANSWER_COUNT(0))).toBeVisible();
    await expect(visibleText(question, TEXT.ANSWER_EMPTY)).toBeVisible();
  }
  await expect(visibleText(mainOf(page), TEXT.EMPTY)).toHaveCount(0);

  await unansweredQuestion(page, THREE_ANSWER_QUESTION).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, questionedPresentationId));
});

test('정리를 비우면 지워진다', async ({ page, openOtherPage }) => {
  const { leader, started } = preparation;
  const { meetingId } = started.cleared;
  const summaryText = '비우기 전의 정리';
  await waitForNotes(await openOtherPage());
  await loginAs(page, leader);
  await openNote(page, 'cleared');
  const [register, update, submit] = [TEXT.SUMMARY_REGISTER, TEXT.SUMMARY_UPDATE, TEXT.SUMMARY_SUBMIT].map((name) =>
    summary.button(page, name)
  );
  const field = summary.field(page);

  await register.click();
  await expect(field).toHaveValue('');
  await expect(submit).toBeDisabled();
  await field.fill(summaryText);
  await expect(submit).toBeEnabled();
  await field.fill('  \n ');
  await expect(submit, '공백만 있어도 빈 것이다').toBeDisabled();
  await field.fill(summaryText);
  await submitSummary(page, meetingId);
  await expect(visibleText(summary.section(page), summaryText)).toBeVisible();
  await expect(register).toHaveCount(0);

  await update.click();
  await expect(field).toHaveValue(summaryText);
  await field.fill('');
  await expect(submit, '이미 쓴 정리는 비워서 저장할 수 있다').toBeEnabled();
  await submitSummary(page, meetingId);
  const expectCleared = async () => {
    await expect(register).toBeVisible();
    await expect(update).toHaveCount(0);
    await expect(visibleText(mainOf(page), summaryText)).toHaveCount(0);
  };
  await expectCleared();
  await openNote(page, 'cleared');
  await expectCleared();
});

test('쓰던 정리를 취소하면 묻는다', async ({ page, openOtherPage }) => {
  const { clubId, leader, started } = preparation;
  const { meetingId } = started.cancelled;
  const [savedText, changedText] = ['고치기 전의 정리', '고치다 만 정리'];
  const apiPage = await openOtherPage();
  await waitForNotes(apiPage);
  await updateNoteSummaryByApi(apiPage, leader, clubId, meetingId, savedText);
  const [dialogTypeList, updateReqList]: string[][] = [[], []];
  page.on('dialog', (dialog) => {
    dialogTypeList.push(dialog.type());
    void dialog.dismiss();
  });
  page.on('request', (request) => {
    if (request.method() === 'PUT') updateReqList.push(new URL(request.url()).pathname);
  });

  await loginAs(page, leader);
  await openNote(page, 'cancelled');
  const [update, cancel] = [TEXT.SUMMARY_UPDATE, TEXT.SUMMARY_CANCEL].map((name) => summary.button(page, name));
  const field = summary.field(page);
  const savedSummary = visibleText(summary.section(page), savedText);
  const alert = confirmAlert(page, TEXT.CANCEL_ALERT_TITLE);

  await update.click();
  await expect(field).toHaveValue(savedText);
  await cancel.click();
  await expect(field, '바꾼 내용이 없으면 바로 닫힌다').toHaveCount(0);
  await expect(alert).toHaveCount(0);
  await expect(savedSummary).toBeVisible();

  await update.click();
  await field.fill(changedText);
  await cancel.click();
  await expect(alert).toBeVisible();
  await expect(alert).toHaveAccessibleDescription(TEXT.CANCEL_ALERT_DESCRIPTION);
  await expect(alert.getByRole('button')).toHaveText([TEXT.CONTINUE, TEXT.LEAVE]);
  await alert.getByRole('button', { name: TEXT.CONTINUE, exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(field).toHaveValue(changedText);

  await mainOf(page)
    .getByRole('link', { name: TEXT.MEETING_NO(toMeetingNo('cancelled')), exact: true })
    .click();
  await expect.poll(() => dialogTypeList, { message: '화면 안의 링크로 떠나도 묻는다' }).toEqual(['beforeunload']);
  await expect(field).toHaveValue(changedText);

  await cancel.click();
  await alert.getByRole('button', { name: TEXT.LEAVE, exact: true }).click();
  await expect(field).toHaveCount(0);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_NOTE(clubId, meetingId));
  await expect(savedSummary).toBeVisible();
  await expect(visibleText(mainOf(page), changedText)).toHaveCount(0);
  expect(updateReqList, '저장하는 요청을 보내지 않았다').toEqual([]);
});

test('끝난 모임의 노트는 읽기만 한다', async ({ page, openOtherPage }) => {
  const { leader, startDtm, closing, closingEndDtm } = preparation;
  const { clubId, summarizedMeetingId, recordedMeetingId, emptyMeetingId } = closing;
  const [summaryText, recordText] = ['끝난 뒤에도 남을 정리', '끝난 뒤에도 남을 발제문'];
  const apiPage = await openOtherPage();
  await waitForNotes(apiPage);
  await waitForMeetingStat(apiPage, leader, clubId, emptyMeetingId, { meetingStat: 'RECORD_OPEN', dtm: startDtm });
  await updateNoteSummaryByApi(apiPage, leader, clubId, summarizedMeetingId, summaryText);
  // 발제자가 없는 회차라 모임장이 발제를 쓴다
  await registerRecordByApi(apiPage, leader, clubId, recordedMeetingId, 'PRESENTATION', {
    recordText,
    questionTextList: [THREE_ANSWER_QUESTION],
  });

  await loginAs(page, leader);
  const expectNotes = async (writeCount: 0 | 1) => {
    await openNotePath(page, clubId, summarizedMeetingId, 1);
    await expect(visibleText(summary.section(page), summaryText)).toBeVisible();
    await expect(summary.button(page, TEXT.SUMMARY_UPDATE)).toHaveCount(writeCount);

    await openNotePath(page, clubId, recordedMeetingId, 2);
    await expect(unansweredQuestion(page, THREE_ANSWER_QUESTION)).toBeVisible();
    await expect(mainOf(page).getByRole('button', { name: TEXT.SUMMARY_REGISTER, exact: true })).toHaveCount(writeCount);

    await openNotePath(page, clubId, emptyMeetingId, 3);
    await expect(visibleText(mainOf(page), TEXT.EMPTY)).toBeVisible();
    await expect(recordRegisterLink(page)).toHaveCount(writeCount);
    await expect(visibleText(mainOf(page), TEXT.EMPTY_GUIDE)).toHaveCount(writeCount);
    await expect(visibleText(mainOf(page), TEXT.RECORD_PERMISSION_REQUIRED)).toHaveCount(0);
  };
  await expectNotes(1);
  const closingWaitMs = getRemainingMs(closingEndDtm) + CLOSING_MARGIN_MS;
  test.setTimeout(test.info().timeout + closingWaitMs);
  await apiPage.waitForTimeout(closingWaitMs);
  await closeClubByApi(apiPage, leader, clubId);
  await expectNotes(0);
});

test('만료 뒤 새로고침해도 회차 노트가 열린다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(EXPIRY_TEST_TIMEOUT_MS);
  const { clubId, member, started } = preparation;
  await waitForNotes(await openOtherPage());
  const path = ROUTE.MEETING_NOTE(clubId, started.reflected.meetingId);
  const reflection = visibleText(noteSection(page, TEXT.REFLECTION), REFLECTED_TEXT);

  // 로그인 뒤 문서를 새로 열면 로그인 응답을 읽을 수 없어, 주소를 먼저 열고 그 자리에서 로그인한다
  await page.goto(path);
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === path);
  await waitForHydration(page);
  const login = await submitLogin(page, member.account);
  expect(login.status(), '로그인 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === path);
  await expect(reflection).toBeVisible();
  await waitForAccessExpired(page, testInfo, login);
  await page.reload();
  await expect(page).toHaveURL((url) => url.pathname === path);
  await expect(reflection).toBeVisible();
  await expectLoggedIn(page, member.account.nickname);
});

test('모바일 폭에서도 회차 노트를 연다', async ({ page, openOtherPage }) => {
  const { clubId, leader, started } = preparation;
  await waitForNotes(await openOtherPage());
  const reflectionRegister = mainOf(page).getByRole('link', { name: RECORD_TEXT.REFLECTION_REGISTER, exact: true });
  // 로그인은 웹 머리말의 프로필로 확인하므로 폭은 로그인 뒤에 줄인다
  await loginAs(page, leader);
  await page.setViewportSize(MOBILE_VIEWPORT);

  await openMeeting(page, clubId, started.empty.meetingId, STARTED_BOOK_TITLE.empty);
  await expect(noteLink(page)).toBeVisible();
  await expect(reflectionRegister, '후기를 쓸 수 있으면 두 버튼이 나란하다').toBeVisible();
  const [noteLinkBox, reflectionRegisterBox] = [await noteLink(page).boundingBox(), await reflectionRegister.boundingBox()];
  expect(noteLinkBox!.y).toBe(reflectionRegisterBox!.y);
  expect(noteLinkBox!.x + noteLinkBox!.width).toBeLessThan(reflectionRegisterBox!.x);

  await openMeeting(page, clubId, started.full.meetingId, STARTED_BOOK_TITLE.full);
  await expect(noteLink(page)).toBeVisible();
  await expect(reflectionRegister, '후기를 이미 썼다').toHaveCount(0);
  await noteLink(page).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_NOTE(clubId, started.full.meetingId));
  await expect(noteTitle(page, toMeetingNo('full'))).toBeVisible();
  for (const name of [TEXT.SUMMARY, TEXT.QUESTION, TEXT.REFLECTION, TEXT.QUOTE, TEXT.PHOTO]) {
    await expect(noteSection(page, name)).toBeVisible();
  }
  await expect(mainOf(page).getByRole('button', { name: TEXT.LINK_COPY, exact: true })).toBeVisible();
  await expect(page.getByRole('banner'), '웹 머리말 대신 상단 바가 있다').toHaveCount(0);
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth, '가로 스크롤이 없다').toBeLessThanOrEqual(MOBILE_VIEWPORT.width);

  await mainOf(page).getByRole('link', { name: TEXT.MOBILE_BACK, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, started.full.meetingId));
});
