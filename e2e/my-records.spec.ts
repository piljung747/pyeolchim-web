import { expect, type Locator, type Page } from '@playwright/test';

import { expectLoggedIn, submitLogin, waitForAccessExpired } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, replaceGetData } from './helpers/backend';
import {
  chooseOption,
  loginAs,
  requestByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { joinClubByInviteLinkByApi, readMemberAccountIdByApi, signupClubTestAccountsByApi } from './helpers/club-member';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  registerMeetingWithDtmsByApi,
  registerRegularClubByApi,
  toDtText,
  type RegisteredMeeting,
} from './helpers/meeting';
import {
  RECORD_API_PATH,
  RECORD_ROUTE,
  RECORD_TEXT,
  answerCard,
  commentRow,
  deleteRecordAnswerByApi,
  expectAbove,
  openRecord,
  questionBox,
  readRecordByApi,
  registerRecordAnswerByApi,
  registerRecordByApi,
  registerRecordCommentByApi,
  type RecordInput,
} from './helpers/record';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  getRemainingMs,
  updateMyRsvpByApi,
  waitForMeetingStat,
} from './helpers/rsvp';

const API_PATH = {
  SESSION: '/v1/session/me',
  READING_STATISTICS: '/v1/clubs/me/reading-statistics',
  LEFT_CLUB_RECORD: (recordId: number) => `/v1/clubs/me/records/${recordId}`,
  MY_CLUB_MEMBER: (clubId: number) => `/v1/clubs/${clubId}/members/me`,
} as const;

const ROUTE = {
  ...RECORD_ROUTE,
  LOGIN: '/login',
  MY_RECORDS: '/records/me',
  READING_STATISTICS: '/records/me/reading-statistics',
  BOOK_RECORD: (meetingId: number) => `/records/me/meetings/${meetingId}/book-record`,
  MEETING_NOTE: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}/note`,
  CLUB_SEARCH: '/search',
} as const;

const TEXT = {
  MY_RECORDS: '내 기록',
  MY_RECORD_TABS: '내 기록 메뉴',
  RECORDS_TAB: '기록',
  STATISTICS_TAB: '통계',
  ALL_CLUBS: '전체 모임',
  CLUB_LEFT: '나간 모임',
  MY_ANSWER: '내 답',
  MORE: '더 보기',
  EMPTY: '아직 남긴 기록이 없어요',

  LEFT_CLUB_RECORD: '나간 모임의 내 글이에요',
  LEFT_CLUB_RECORD_DESCRIPTION: (clubName: string) =>
    `${clubName}에서 나왔어요. 읽기만 할 수 있고, 다른 모임원의 글과 댓글은 보이지 않아요`,
  FORMER_CLUB_MEMBER: '전 모임원',
  MEETING_TITLE: (meetingNo: number, bookTitle: string) => `${meetingNo}회차 · ${bookTitle}`,
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',

  YEAR_LABEL: '연도',
  YEAR: (year: number) => `${year}년`,
  ANSWER_COUNT: (count: number) => `발제 질문에 남긴 답 ${count}개`,
  MONTHLY_ATTENDED_MEETING: '월별 참석',
  READ_BOOKS: (year: number) => `${year}년에 읽은 책`,
  ONLY_ME: '나만 볼 수 있어요',
  NO_ATTENDED_MEETING: (year: number) => `${year}년에는 아직 참석한 모임이 없어요`,
  CLUB_SEARCH: '모임 찾기',

  ATTENDED_MEETING_COUNT: (count: number) => `${count}번 읽었어요`,
  BOOK_RECORD_MEETING: (clubName: string, meetingNo: number, dtText: string) =>
    `${clubName} · ${meetingNo}회차 · ${dtText}`,
  MEETING_NOTE_LINK: /회차 노트 보기$/,
  MY_PRESENTATION: '내 발제',
  MY_REFLECTION: '내 후기',
  NO_ANSWER: '답을 남기지 않았어요',
  NO_PRESENTATION: '이 회차에는 발제가 없었어요',
  NO_MY_RECORD: '이 책에 남긴 기록이 없어요',
  MEETING_LINK: '회차 보기',
} as const;

const MY_RECORD_COUNT_LABEL = { ATTENDED: '참석한 회차', READ_BOOK: '읽은 책', WRITTEN: '쓴 기록' } as const;
const YEAR_COUNT_LABEL = { READ_BOOK: '읽은 책', ATTENDED: '참석', PRESENTATION: '발제', REFLECTION: '후기' } as const;

const RECORD_NOT_FOUND_CODE = '200044';
const MONTHLY_COUNT_PATTERN = /^\d+월 (\d+)번$/;
const FIRST_PAGE_ROW_COUNT = 20;
const FIRST_VISIBLE_BOOK_COUNT = 10;
const TEST_TIMEOUT_MS = 180_000;
const EXPIRY_TEST_TIMEOUT_MS = 300_000;
const PREPARATION_TIMEOUT_MS = 300_000;

const CLUB_NAME = { joined: '목요일 저녁 책모임', left: '일요일 오전 책모임' } as const;
const NICKNAME = { WRITER: '삼투이', READER: '사투이', LEAVER: '오투이', VISITOR: '육투이', GUEST: '손님이투이' } as const;

// 읽은 책은 저자까지 같아야 한 권이다
const READ_BOOK = { bookTitle: '달빛 서점', bookAuthor: '김호연' } as const;
const LEFT_CLUB_BOOK = { bookTitle: '오래된 편지', bookAuthor: '정유정' } as const;
const UNRECORDED_BOOK = { bookTitle: '겨울 정원', bookAuthor: '이민진' } as const;
const WRITER_ATTENDED_BOOK = { bookTitle: '바람의 언덕', bookAuthor: '박완서' } as const;
const WRITER_NO_RSVP_BOOK = { bookTitle: '푸른 저녁', bookAuthor: '박완서' } as const;

const READ_BOOK_PRESENTATION = {
  recordText: '모임장이 올린 달빛 서점 발제문',
  questionTextList: ['서점이 문을 닫지 않은 까닭은 무엇일까요?', '가장 오래 남은 장면은 무엇인가요?'],
} as const;
const READER_PRESENTATION = {
  recordText: '사투이가 올린 달빛 서점 발제문',
  questionTextList: ['다시 읽으니 무엇이 달랐나요?'],
} as const;
const LEFT_CLUB_PRESENTATION = {
  recordText: '모임장이 올린 오래된 편지 발제문',
  questionTextList: ['편지를 부치지 않은 까닭은 무엇일까요?', '누구에게 편지를 쓰고 싶나요?'],
} as const;
const UNANSWERED_PRESENTATION = {
  recordText: '아무도 답하지 않은 발제문',
  questionTextList: ['답하지 않을 질문은 무엇인가요?'],
} as const;

const LEADER_ANSWER = { joined: '모임장이 달빛 서점에 남긴 답', left: '모임장이 오래된 편지에 남긴 답' } as const;
const LEADER_COMMENT = '모임장이 오래된 편지에 남긴 댓글';
const READER_ANSWER = { joined: '사투이가 달빛 서점에 남긴 답', left: '사투이가 오래된 편지에 남긴 답' } as const;
const LEAVER_ANSWER = { joined: '오투이가 달빛 서점에 남긴 답', left: '오투이가 오래된 편지에 남긴 답' } as const;
const READER_REFLECTION = '사투이가 남긴 달빛 서점 후기';
const WRITER_REFLECTION = { firstLine: '삼투이가 남긴 후기의 첫 줄', secondLine: '삼투이가 남긴 후기의 둘째 줄' } as const;

// 발제 둘과 답 열여덟에 후기 하나를 더하면 21개라 [더 보기] 가 생기고, 하나를 지우면 20개라 사라진다
const WRITER_QUESTION_COUNT = { attended: 10, noRsvp: 8 } as const;

interface MeetingRecord extends RegisteredMeeting {
  recordId: number;
}

interface WriterPresentation extends MeetingRecord {
  bookTitle: string;
  questionTextList: string[];
  answerTextList: string[];
}

interface Preparation {
  leader: ClubTestAccount;
  writer: ClubTestAccount;
  reader: ClubTestAccount;
  leaver: ClubTestAccount;
  visitor: ClubTestAccount;
  guest: ClubTestAccount;
  joinedClubId: number;
  leftClubId: number;
  startDtm: string;
  answered: MeetingRecord;
  presented: MeetingRecord;
  unpresented: RegisteredMeeting;
  unrecorded: RegisteredMeeting;
  leftAnswered: MeetingRecord;
  leftUnanswered: MeetingRecord;
  leftUnrecorded: RegisteredMeeting;
  writerPresentationList: [WriterPresentation, WriterPresentation];
}

interface ReadingStatisticsData {
  year: number;
  readBookCount: number;
  attendedMeetingCount: number;
  presentationCount: number;
  reflectionCount: number;
  answerCount: number;
  monthlyAttendedMeetingCountList: { month: number; attendedMeetingCount: number | null }[];
  readBookList: {
    meetingId: number;
    month: number;
    bookTitle: string;
    bookAuthor: string | null;
    bookCoverUri: string | null;
  }[];
}

let preparation: Preparation;
let isReflectionRegistered = false;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

async function leaveClubByApi(apiPage: Page, member: ClubTestAccount, clubId: number): Promise<void> {
  await requestByApi(apiPage, member, 'DELETE', API_PATH.MY_CLUB_MEMBER(clubId));
}

// 참석한 회차와 읽은 책은 시작 시각이 실제로 지나야 센다. 회차를 맨 앞에서 만들어 두면 기다리지 않는 시험이 도는 동안 그 시각이 가까워진다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [signupPage, apiPage] = [await openPage(), await openPage()];
  const leader = await signupClubTestAccountThroughScreen(signupPage, testInfo);
  const [writer, reader, leaver, visitor, guest] = await signupClubTestAccountsByApi(
    apiPage,
    testInfo,
    leader.apiOrigin,
    Object.values(NICKNAME)
  );
  const registerClub = (clubName: string) =>
    registerRegularClubByApi(apiPage, leader, {
      clubName,
      meetingMethod: 'OFFLINE',
      dayOfWeek: 'THURSDAY',
      startTm: '19:30',
      endTm: '21:30',
      defaultPlace: null,
    });
  const joinedClubId = await registerClub(CLUB_NAME.joined);
  const leftClubId = await registerClub(CLUB_NAME.left);
  await joinClubByInviteLinkByApi(apiPage, leader, joinedClubId, [writer, reader, leaver, visitor]);
  await joinClubByInviteLinkByApi(apiPage, leader, leftClubId, [reader, leaver, visitor]);
  const writerAccountId = await readMemberAccountIdByApi(apiPage, leader, joinedClubId, NICKNAME.WRITER);
  const readerAccountId = await readMemberAccountIdByApi(apiPage, leader, joinedClubId, NICKNAME.READER);

  // 참석 응답은 마감 전에만 받으므로 회차와 응답을 먼저 모두 넣고 글은 그 뒤에 쓴다
  const startedDtms = buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm());
  const registerStartedMeeting = async (
    clubId: number,
    book: { bookTitle: string; bookAuthor: string },
    { presenterAccountId, attendee }: { presenterAccountId?: number; attendee?: ClubTestAccount }
  ): Promise<RegisteredMeeting> => {
    const meeting = await registerMeetingWithDtmsByApi(
      apiPage,
      leader,
      clubId,
      { ...book, presenterAccountId },
      startedDtms
    );
    if (attendee) await updateMyRsvpByApi(apiPage, attendee, clubId, meeting.meetingId, 'ATTENDING');
    return meeting;
  };
  // 시작 시각이 모두 같아 나중에 만든 회차가 더 최근이다. 기록이 없는 책은 나갈 모임의 회차가 가장 최근이어야 한다
  const answeredMeeting = await registerStartedMeeting(joinedClubId, READ_BOOK, { attendee: reader });
  const presentedMeeting = await registerStartedMeeting(joinedClubId, READ_BOOK, {
    presenterAccountId: readerAccountId,
    attendee: reader,
  });
  const unpresented = await registerStartedMeeting(joinedClubId, READ_BOOK, {
    presenterAccountId: readerAccountId,
    attendee: reader,
  });
  const unrecorded = await registerStartedMeeting(joinedClubId, UNRECORDED_BOOK, { attendee: visitor });
  const writerAttendedMeeting = await registerStartedMeeting(joinedClubId, WRITER_ATTENDED_BOOK, {
    presenterAccountId: writerAccountId,
    attendee: writer,
  });
  const writerNoRsvpMeeting = await registerStartedMeeting(joinedClubId, WRITER_NO_RSVP_BOOK, {
    presenterAccountId: writerAccountId,
  });
  const leftAnsweredMeeting = await registerStartedMeeting(leftClubId, LEFT_CLUB_BOOK, { attendee: reader });
  const leftUnansweredMeeting = await registerStartedMeeting(leftClubId, LEFT_CLUB_BOOK, { attendee: reader });
  const leftUnrecorded = await registerStartedMeeting(leftClubId, UNRECORDED_BOOK, { attendee: visitor });

  const registerPresentation = async (
    author: ClubTestAccount,
    clubId: number,
    meeting: RegisteredMeeting,
    presentation: RecordInput
  ): Promise<MeetingRecord> => ({
    ...meeting,
    recordId: await registerRecordByApi(apiPage, author, clubId, meeting.meetingId, 'PRESENTATION', presentation),
  });
  const answered = await registerPresentation(leader, joinedClubId, answeredMeeting, READ_BOOK_PRESENTATION);
  const presented = await registerPresentation(reader, joinedClubId, presentedMeeting, READER_PRESENTATION);
  const leftAnswered = await registerPresentation(leader, leftClubId, leftAnsweredMeeting, LEFT_CLUB_PRESENTATION);
  const leftUnanswered = await registerPresentation(leader, leftClubId, leftUnansweredMeeting, UNANSWERED_PRESENTATION);
  const [readBookFirstQuestion] = READ_BOOK_PRESENTATION.questionTextList;
  const [leftClubFirstQuestion, leftClubSecondQuestion] = LEFT_CLUB_PRESENTATION.questionTextList;
  for (const [member, clubId, recordId, questionText, answerText] of [
    [leader, joinedClubId, answered.recordId, readBookFirstQuestion, LEADER_ANSWER.joined],
    [reader, joinedClubId, answered.recordId, readBookFirstQuestion, READER_ANSWER.joined],
    [leaver, joinedClubId, answered.recordId, readBookFirstQuestion, LEAVER_ANSWER.joined],
    [leader, leftClubId, leftAnswered.recordId, leftClubFirstQuestion, LEADER_ANSWER.left],
    [reader, leftClubId, leftAnswered.recordId, leftClubSecondQuestion, READER_ANSWER.left],
    [leaver, leftClubId, leftAnswered.recordId, leftClubFirstQuestion, LEAVER_ANSWER.left],
  ] as const) {
    await registerRecordAnswerByApi(apiPage, member, clubId, recordId, { questionText, answerText });
  }
  await registerRecordCommentByApi(apiPage, leader, leftClubId, leftAnswered.recordId, LEADER_COMMENT);
  await leaveClubByApi(apiPage, leaver, leftClubId);

  // 액세스 토큰이 짧게 만료되는 서버에서도 되게 requestByApi 가 요청마다 새로 로그인한다
  const registerWriterPresentation = async (
    meeting: RegisteredMeeting,
    bookTitle: string,
    questionCount: number
  ): Promise<WriterPresentation> => {
    const questionTextList = Array.from({ length: questionCount }, (_, index) => `${bookTitle} 질문 ${index + 1}`);
    const answerTextList = Array.from({ length: questionCount }, (_, index) => `${bookTitle} 답 ${index + 1}`);
    const { recordId } = await registerPresentation(writer, joinedClubId, meeting, {
      recordText: `${bookTitle} 발제문`,
      questionTextList,
    });
    const { questionList } = await readRecordByApi(apiPage, writer, joinedClubId, recordId);
    for (const [index, { questionId }] of questionList.entries()) {
      await requestByApi(
        apiPage,
        writer,
        'POST',
        RECORD_API_PATH.RECORD_ANSWERS(joinedClubId, recordId, questionId),
        { answerText: answerTextList[index] }
      );
    }
    return { ...meeting, recordId, bookTitle, questionTextList, answerTextList };
  };
  const writerPresentationList: Preparation['writerPresentationList'] = [
    await registerWriterPresentation(writerAttendedMeeting, WRITER_ATTENDED_BOOK.bookTitle, WRITER_QUESTION_COUNT.attended),
    await registerWriterPresentation(writerNoRsvpMeeting, WRITER_NO_RSVP_BOOK.bookTitle, WRITER_QUESTION_COUNT.noRsvp),
  ];

  preparation = {
    leader,
    writer,
    reader,
    leaver,
    visitor,
    guest,
    joinedClubId,
    leftClubId,
    startDtm: startedDtms.startDtm,
    answered,
    presented,
    unpresented,
    unrecorded,
    leftAnswered,
    leftUnanswered,
    leftUnrecorded,
    writerPresentationList,
  };
  await Promise.all([signupPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

// 후기는 시작 시각이 지나야 쓸 수 있어 처음 기다린 시험이 한 번만 쓴다
async function waitForStarted(apiPage: Page, timeoutMs = TEST_TIMEOUT_MS): Promise<void> {
  const { leader, reader, writer, joinedClubId, startDtm, answered, writerPresentationList } = preparation;
  test.setTimeout(timeoutMs + getRemainingMs(startDtm));
  await waitForMeetingStat(apiPage, leader, joinedClubId, answered.meetingId, { meetingStat: 'RECORD_OPEN', dtm: startDtm });
  if (isReflectionRegistered) return;
  await registerRecordByApi(apiPage, reader, joinedClubId, answered.meetingId, 'REFLECTION', {
    recordText: READER_REFLECTION,
  });
  await registerRecordByApi(apiPage, writer, joinedClubId, writerPresentationList[0].meetingId, 'REFLECTION', {
    recordText: `${WRITER_REFLECTION.firstLine}\n${WRITER_REFLECTION.secondLine}`,
  });
  isReflectionRegistered = true;
}

const mainOf = (page: Page): Locator => page.getByRole('main');

const countValue = (page: Page, label: string): Locator => mainOf(page).locator(`dt:text-is("${label}") + dd`);

const recordRows = (page: Page): Locator =>
  mainOf(page).locator('a[href^="/clubs/"][href*="/records/"]').filter({ visible: true });

const myRecordTab = (page: Page, name: string): Locator =>
  mainOf(page).getByRole('navigation', { name: TEXT.MY_RECORD_TABS }).getByRole('link', { name, exact: true });

const clubChips = (page: Page): Locator => mainOf(page).getByRole('radio');

const moreButton = (page: Page): Locator => mainOf(page).getByRole('button', { name: TEXT.MORE, exact: true });

const readBooks = (page: Page, year: number): Locator =>
  mainOf(page).getByRole('region', { name: TEXT.READ_BOOKS(year), exact: true });

const readBookLinks = (page: Page, year: number): Locator => readBooks(page, year).getByRole('link');

const bookRecordMeeting = (page: Page, clubName: string, meetingNo: number): Locator =>
  mainOf(page).getByRole('region', {
    name: TEXT.BOOK_RECORD_MEETING(clubName, meetingNo, toDtText(preparation.startDtm)),
    exact: true,
  });

const meetingNoteLinks = (scope: Locator): Locator => scope.getByRole('link', { name: TEXT.MEETING_NOTE_LINK });

const meetingLink = (page: Page): Locator =>
  mainOf(page).getByRole('link', { name: TEXT.MEETING_LINK, exact: true });

const getStartYear = (): number => Number(preparation.startDtm.slice(0, 4));

async function openMyRecords(page: Page): Promise<void> {
  await page.goto(ROUTE.MY_RECORDS);
  await waitForHydration(page);
  await expect(countValue(page, MY_RECORD_COUNT_LABEL.WRITTEN)).toBeVisible();
}

async function openReadingStatistics(page: Page): Promise<void> {
  await page.goto(ROUTE.READING_STATISTICS);
  await waitForHydration(page);
  await expect(countValue(page, YEAR_COUNT_LABEL.ATTENDED)).toBeVisible();
}

async function openBookRecord(page: Page, meetingId: number, bookTitle: string): Promise<void> {
  await page.goto(ROUTE.BOOK_RECORD(meetingId));
  await waitForHydration(page);
  await expect(mainOf(page).getByRole('heading', { name: bookTitle, level: 1, exact: true })).toBeVisible();
}

test('로그인 뒤 내 기록으로 돌아온다', async ({ page }) => {
  const { leaver } = preparation;
  await page.goto(ROUTE.MY_RECORDS);
  await expect(page).toHaveURL(
    (url) => url.pathname === ROUTE.LOGIN && url.searchParams.get('returnTo') === ROUTE.MY_RECORDS
  );
  await waitForHydration(page);
  expect((await submitLogin(page, leaver.account)).status(), '로그인 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MY_RECORDS);
  await expect(mainOf(page).getByRole('heading', { name: TEXT.MY_RECORDS, level: 1, exact: true })).toBeVisible();
  await expect(recordRows(page)).toHaveCount(2);
  await expect(page.getByRole('banner').getByRole('link', { name: TEXT.MY_RECORDS, exact: true })).toHaveAttribute(
    'aria-current',
    'page'
  );
});

test('내 기록이 최근 순으로 보인다', async ({ page, openOtherPage }) => {
  const { writer, joinedClubId, writerPresentationList } = preparation;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage);
  const [attended, noRsvp] = writerPresentationList;
  const toRowList = ({ recordId, bookTitle, questionTextList, answerTextList }: WriterPresentation) => [
    ...answerTextList
      .map((answerText, index) => ({
        recordId,
        bookTitle,
        typeText: TEXT.MY_ANSWER as string,
        previewText: `질문 ${index + 1} · ${answerText}`,
      }))
      .reverse(),
    {
      recordId,
      bookTitle,
      typeText: RECORD_TEXT.PRESENTATION as string,
      previewText: `질문 ${questionTextList.length}개 · ${questionTextList[0]}`,
    },
  ];
  // 쓴 차례의 거꾸로다
  const writtenRowList = [...toRowList(noRsvp), ...toRowList(attended)];

  await loginAs(page, writer);
  await openMyRecords(page);
  const rows = recordRows(page);
  await expect(countValue(page, MY_RECORD_COUNT_LABEL.ATTENDED)).toHaveText('1');
  await expect(countValue(page, MY_RECORD_COUNT_LABEL.READ_BOOK)).toHaveText('1');
  await expect(countValue(page, MY_RECORD_COUNT_LABEL.WRITTEN)).toHaveText(String(writtenRowList.length + 1));
  await expect(rows).toHaveCount(FIRST_PAGE_ROW_COUNT);

  await moreButton(page).click();
  await expect(rows).toHaveCount(writtenRowList.length + 1);
  await expect(moreButton(page)).toHaveCount(0);

  const reflectionRow = rows.first();
  await expect(visibleText(reflectionRow, RECORD_TEXT.REFLECTION)).toBeVisible();
  await expect(visibleText(reflectionRow, `${CLUB_NAME.joined} · ${attended.bookTitle}`)).toBeVisible();
  await expect(visibleText(reflectionRow, WRITER_REFLECTION.firstLine)).toBeVisible();
  await expect(reflectionRow, '첫 줄만 보인다').not.toContainText(WRITER_REFLECTION.secondLine);
  await expect(visibleText(reflectionRow, /^\d+월 \d+일$/)).toBeVisible();
  for (const [index, { recordId, bookTitle, typeText, previewText }] of writtenRowList.entries()) {
    const row = rows.nth(index + 1);
    await expect(visibleText(row, previewText)).toBeVisible();
    await expect(visibleText(row, typeText)).toBeVisible();
    await expect(visibleText(row, `${CLUB_NAME.joined} · ${bookTitle}`)).toBeVisible();
    await expect(row).toHaveAttribute('href', ROUTE.RECORD(joinedClubId, recordId));
  }
  const { recordDtm } = await readRecordByApi(apiPage, writer, joinedClubId, attended.recordId);
  await expect(visibleText(rows.last(), toDtText(recordDtm))).toBeVisible();

  const [deletedAnswerText] = noRsvp.answerTextList;
  await deleteRecordAnswerByApi(apiPage, writer, joinedClubId, noRsvp.recordId, deletedAnswerText);
  await openMyRecords(page);
  await expect(countValue(page, MY_RECORD_COUNT_LABEL.WRITTEN)).toHaveText(String(FIRST_PAGE_ROW_COUNT));
  await expect(rows).toHaveCount(FIRST_PAGE_ROW_COUNT);
  await expect(visibleText(rows.last(), `질문 ${attended.questionTextList.length}개 · ${attended.questionTextList[0]}`)).toBeVisible();
  await expect(moreButton(page), '20개면 더 볼 것이 없다').toHaveCount(0);
});

test('모임으로 거르고 기록을 연다', async ({ page }) => {
  const { leaver, joinedClubId, leftClubId, answered, leftAnswered } = preparation;
  const rows = recordRows(page);
  const expectCounts = async () => {
    await expect(countValue(page, MY_RECORD_COUNT_LABEL.WRITTEN)).toHaveText('2');
    await expect(countValue(page, MY_RECORD_COUNT_LABEL.ATTENDED)).toHaveText('0');
    await expect(countValue(page, MY_RECORD_COUNT_LABEL.READ_BOOK)).toHaveText('0');
  };

  await loginAs(page, leaver);
  await openMyRecords(page);
  await expect(clubChips(page)).toHaveText([TEXT.ALL_CLUBS, CLUB_NAME.joined, CLUB_NAME.left]);
  await expect(clubChips(page).first()).toBeChecked();
  await expect(rows).toHaveCount(2);
  await expectCounts();

  for (const [clubName, href, answerText] of [
    [CLUB_NAME.left, ROUTE.RECORD(leftClubId, leftAnswered.recordId), LEAVER_ANSWER.left],
    [CLUB_NAME.joined, ROUTE.RECORD(joinedClubId, answered.recordId), LEAVER_ANSWER.joined],
  ] as const) {
    const chip = mainOf(page).getByRole('radio', { name: clubName, exact: true });
    await chip.click();
    await expect(chip).toBeChecked();
    await expect(rows).toHaveCount(1);
    await expect(rows).toHaveAttribute('href', href);
    await expect(visibleText(rows, `질문 1 · ${answerText}`)).toBeVisible();
    await expectCounts();
  }

  await rows.click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(joinedClubId, answered.recordId));
  await expect(visibleText(mainOf(page), READ_BOOK_PRESENTATION.recordText)).toBeVisible();
  await expect(
    answerCard(questionBox(page, READ_BOOK_PRESENTATION.questionTextList[0]), LEAVER_ANSWER.joined)
  ).toBeVisible();
});

test('기록이 없으면 빈 문구가 보인다', async ({ page }) => {
  await loginAs(page, preparation.guest);
  await openMyRecords(page);
  await expect(visibleText(mainOf(page), TEXT.EMPTY)).toBeVisible();
  for (const label of Object.values(MY_RECORD_COUNT_LABEL)) await expect(countValue(page, label)).toHaveText('0');
  await expect(recordRows(page)).toHaveCount(0);
});

test('나간 모임의 글은 읽기 전용으로 열린다', async ({ page, openOtherPage }) => {
  const { leader, leaver, guest, leftClubId, joinedClubId, answered, leftAnswered } = preparation;
  const { recordId } = leftAnswered;
  const path = ROUTE.RECORD(leftClubId, recordId);
  const [answeredQuestion, unansweredQuestion] = LEFT_CLUB_PRESENTATION.questionTextList;

  const leaderPage = await openOtherPage();
  await loginAs(leaderPage, leader);
  await openRecord(leaderPage, leftClubId, recordId, LEFT_CLUB_PRESENTATION.recordText);
  await expect(answerCard(questionBox(leaderPage, answeredQuestion), LEADER_ANSWER.left)).toBeVisible();
  await expect(questionBox(leaderPage, unansweredQuestion)).toBeVisible();
  await expect(commentRow(leaderPage, LEADER_COMMENT)).toBeVisible();

  await loginAs(page, leaver);
  await openMyRecords(page);
  const main = mainOf(page);
  const leftClubRow = main.locator(`a[href="${path}"]`);
  await expect(visibleText(leftClubRow, TEXT.CLUB_LEFT)).toBeVisible();
  const joinedClubRow = main.locator(`a[href="${ROUTE.RECORD(joinedClubId, answered.recordId)}"]`);
  await expect(joinedClubRow).toBeVisible();
  await expect(joinedClubRow).not.toContainText(TEXT.CLUB_LEFT);

  await leftClubRow.click();
  await expect(page).toHaveURL((url) => url.pathname === path);
  await expect(visibleText(main, TEXT.LEFT_CLUB_RECORD)).toBeVisible();
  await expect(visibleText(main, TEXT.LEFT_CLUB_RECORD_DESCRIPTION(CLUB_NAME.left))).toBeVisible();
  await expect(visibleText(main, TEXT.FORMER_CLUB_MEMBER)).toBeVisible();
  await expect(answerCard(questionBox(page, answeredQuestion), LEAVER_ANSWER.left)).toBeVisible();
  const meetingTitle = TEXT.MEETING_TITLE(1, LEFT_CLUB_BOOK.bookTitle);
  await expect(visibleText(main, meetingTitle)).toBeVisible();
  await expect(main.getByRole('link', { name: meetingTitle })).toHaveCount(0);
  await expect(main.locator('a[href^="/clubs/"]'), '모임 안의 화면으로 가는 링크가 없다').toHaveCount(0);
  await expect(main.getByRole('textbox')).toHaveCount(0);
  await expect(main.getByText(/^(수정|삭제|내 답 쓰기)$/)).toHaveCount(0);
  for (const hiddenText of [
    leader.account.nickname,
    LEFT_CLUB_PRESENTATION.recordText,
    unansweredQuestion,
    LEADER_ANSWER.left,
    LEADER_COMMENT,
  ]) {
    await expect(main.getByText(hiddenText), `'${hiddenText}' 은(는) 보이지 않는다`).toHaveCount(0);
  }

  await main.getByRole('link', { name: TEXT.MY_RECORDS, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MY_RECORDS);
  await expect(recordRows(page)).toHaveCount(2);

  const guestPage = await openOtherPage();
  await loginAs(guestPage, guest);
  const received = guestPage.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname === API_PATH.LEFT_CLUB_RECORD(recordId) &&
      response.status() !== 401
  );
  await guestPage.goto(path);
  const response = await received;
  expect({ status: response.status(), code: ((await response.json()) as { code: string }).code }).toEqual({
    status: 404,
    code: RECORD_NOT_FOUND_CODE,
  });
  await expect(guestPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
  await expect(guestPage.getByText(TEXT.LEFT_CLUB_RECORD)).toHaveCount(0);
});

test('모임에서 나온 뒤 다시 연 기록에 남의 글이 남지 않는다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, leftClubId, leftAnswered } = preparation;
  const { recordId } = leftAnswered;
  const [answeredQuestion] = LEFT_CLUB_PRESENTATION.questionTextList;
  const answerText = '곧 나갈 모임원이 남긴 답';
  const apiPage = await openOtherPage();
  // 준비한 계정은 다른 시험이 모임원 여부를 보므로 새로 만든다
  const [member] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, ['칠투이']);
  await joinClubByInviteLinkByApi(apiPage, leader, leftClubId, [member]);
  await registerRecordAnswerByApi(apiPage, member, leftClubId, recordId, { questionText: answeredQuestion, answerText });

  await loginAs(page, member);
  await openRecord(page, leftClubId, recordId, LEFT_CLUB_PRESENTATION.recordText);
  await expect(commentRow(page, LEADER_COMMENT)).toBeVisible();
  const receivedAt = Date.now();
  await page.getByRole('banner').getByRole('link', { name: TEXT.MY_RECORDS, exact: true }).click();
  await expect(recordRows(page)).toHaveCount(1);
  await leaveClubByApi(apiPage, member, leftClubId);

  await recordRows(page).click();
  const main = mainOf(page);
  await expect(visibleText(main, TEXT.LEFT_CLUB_RECORD)).toBeVisible();
  expect(Date.now() - receivedAt, '앞서 받은 글을 새것으로 보는 30초 안에 다시 열었다').toBeLessThan(30_000);
  await expect(answerCard(questionBox(page, answeredQuestion), answerText)).toBeVisible();
  for (const hiddenText of [LEFT_CLUB_PRESENTATION.recordText, LEADER_ANSWER.left, LEADER_COMMENT]) {
    await expect(main.getByText(hiddenText), `'${hiddenText}' 은(는) 보이지 않는다`).toHaveCount(0);
  }
});

test('독서 통계가 보인다', async ({ page, openOtherPage }) => {
  await waitForStarted(await openOtherPage());
  const year = getStartYear();

  await loginAs(page, preparation.reader);
  await openMyRecords(page);
  await myRecordTab(page, TEXT.STATISTICS_TAB).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.READING_STATISTICS);
  await expect(myRecordTab(page, TEXT.STATISTICS_TAB)).toHaveAttribute('aria-current', 'page');
  await expect(countValue(page, YEAR_COUNT_LABEL.READ_BOOK)).toHaveText('2권');
  await expect(countValue(page, YEAR_COUNT_LABEL.ATTENDED)).toHaveText('5번');
  await expect(countValue(page, YEAR_COUNT_LABEL.PRESENTATION)).toHaveText('1개');
  await expect(countValue(page, YEAR_COUNT_LABEL.REFLECTION)).toHaveText('1개');
  await expect(visibleText(mainOf(page), TEXT.ANSWER_COUNT(2))).toBeVisible();

  const monthlyChart = mainOf(page).getByRole('region', { name: TEXT.MONTHLY_ATTENDED_MEETING, exact: true });
  await expect(monthlyChart).toBeVisible();
  await expect(monthlyChart.locator('li')).toHaveCount(12);
  const monthlyCountTextList = await monthlyChart.getByText(MONTHLY_COUNT_PATTERN).allTextContents();
  const monthlyCountList = monthlyCountTextList.map((text) => Number(MONTHLY_COUNT_PATTERN.exec(text.trim())?.[1]));
  expect(
    monthlyCountList.reduce((sum, count) => sum + count, 0),
    `월별 막대의 합: ${monthlyCountTextList.join(', ')}`
  ).toBe(5);

  await expect(readBooks(page, year)).toBeVisible();
  await expect(readBookLinks(page, year)).toHaveCount(2);
  await expect(visibleText(mainOf(page), TEXT.ONLY_ME)).toBeVisible();

  await myRecordTab(page, TEXT.RECORDS_TAB).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MY_RECORDS);
});

// 새로 가입한 계정은 연도 목록이 올해뿐이라, 가입한 해와 지난 두 해의 통계만 실응답에서 바꾼다
test('연도를 바꾸면 통계가 바뀐다', async ({ page, openOtherPage }) => {
  await waitForStarted(await openOtherPage());
  const currentYear = getStartYear();
  const [lastYear, signupYear] = [currentYear - 1, currentYear - 2];
  const bookCountByYear = new Map([
    [lastYear, FIRST_VISIBLE_BOOK_COUNT + 2],
    [signupYear, FIRST_VISIBLE_BOOK_COUNT],
  ]);
  const toPastBookTitle = (year: number, bookNo: number) => `${year}년의 ${bookNo}번째 책`;
  await replaceGetData<{ signupYear: number }>(page, API_PATH.SESSION, (data) => ({ ...data, signupYear }));
  await replaceGetData<ReadingStatisticsData>(page, API_PATH.READING_STATISTICS, (data) => {
    const bookCount = bookCountByYear.get(data.year);
    if (bookCount === undefined) return data;
    return {
      ...data,
      readBookCount: bookCount,
      attendedMeetingCount: bookCount + 1,
      answerCount: bookCount + 2,
      monthlyAttendedMeetingCountList: data.monthlyAttendedMeetingCountList.map(({ month }) => ({
        month,
        attendedMeetingCount: month === 3 ? bookCount : month === 5 ? 1 : 0,
      })),
      readBookList: Array.from({ length: bookCount }, (_, index) => ({
        meetingId: index + 1,
        month: 3,
        bookTitle: toPastBookTitle(data.year, index + 1),
        bookAuthor: null,
        bookCoverUri: null,
      })),
    };
  });
  const yearSelect = mainOf(page).getByRole('combobox', { name: TEXT.YEAR_LABEL, exact: true });
  const chooseYear = async (year: number) => {
    await chooseOption(page, yearSelect, TEXT.YEAR(year));
    await expect(page).toHaveURL((url) => url.searchParams.get('year') === String(year));
  };
  const monthlyText = (text: string) =>
    mainOf(page).getByRole('region', { name: TEXT.MONTHLY_ATTENDED_MEETING, exact: true }).getByText(text, { exact: true });

  await loginAs(page, preparation.reader);
  await openReadingStatistics(page);
  await expect(yearSelect).toHaveText(TEXT.YEAR(currentYear));
  await expect(countValue(page, YEAR_COUNT_LABEL.ATTENDED)).toHaveText('5번');
  await expect(readBookLinks(page, currentYear)).toHaveCount(2);
  await expect(moreButton(page), '10권 이하다').toHaveCount(0);
  await yearSelect.click();
  await expect(page.getByRole('option')).toHaveText([currentYear, lastYear, signupYear].map(TEXT.YEAR));
  await page.keyboard.press('Escape');

  await chooseYear(lastYear);
  await expect(countValue(page, YEAR_COUNT_LABEL.READ_BOOK)).toHaveText('12권');
  await expect(countValue(page, YEAR_COUNT_LABEL.ATTENDED)).toHaveText('13번');
  await expect(visibleText(mainOf(page), TEXT.ANSWER_COUNT(14))).toBeVisible();
  await expect(monthlyText('3월 12번')).toHaveCount(1);
  await expect(monthlyText('5월 1번')).toHaveCount(1);
  await expect(readBooks(page, currentYear)).toHaveCount(0);
  await expect(readBookLinks(page, lastYear)).toHaveCount(FIRST_VISIBLE_BOOK_COUNT);
  await moreButton(page).click();
  await expect(readBookLinks(page, lastYear)).toHaveCount(12);
  await expect(visibleText(readBooks(page, lastYear), toPastBookTitle(lastYear, 12))).toBeVisible();
  await expect(moreButton(page)).toHaveCount(0);

  await chooseYear(signupYear);
  await expect(countValue(page, YEAR_COUNT_LABEL.READ_BOOK)).toHaveText('10권');
  await expect(readBookLinks(page, signupYear)).toHaveCount(FIRST_VISIBLE_BOOK_COUNT);
  await expect(moreButton(page), '꼭 10권이면 더 볼 것이 없다').toHaveCount(0);

  await chooseYear(currentYear);
  await expect(countValue(page, YEAR_COUNT_LABEL.ATTENDED)).toHaveText('5번');
  await expect(readBookLinks(page, currentYear)).toHaveCount(2);
});

test('참석이 없으면 모임 찾기로 안내한다', async ({ page }) => {
  const year = getStartYear();
  await loginAs(page, preparation.leaver);
  await openReadingStatistics(page);
  await expect(countValue(page, YEAR_COUNT_LABEL.ATTENDED)).toHaveText('0번');
  await expect(countValue(page, YEAR_COUNT_LABEL.READ_BOOK)).toHaveText('0권');
  await expect(visibleText(mainOf(page), TEXT.ANSWER_COUNT(2)), '참석이 없어도 답은 센 수 그대로다').toBeVisible();
  await expect(visibleText(mainOf(page), TEXT.NO_ATTENDED_MEETING(year))).toBeVisible();
  await expect(mainOf(page).getByRole('region', { name: TEXT.MONTHLY_ATTENDED_MEETING, exact: true })).toHaveCount(0);
  await expect(readBooks(page, year)).toHaveCount(0);
  await mainOf(page).getByRole('link', { name: TEXT.CLUB_SEARCH, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.CLUB_SEARCH);
});

test('책 기록에 내 답만 보인다', async ({ page, openOtherPage }) => {
  const { leader, reader, joinedClubId, answered } = preparation;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage);
  const year = getStartYear();
  const [answeredQuestion, unansweredQuestion] = READ_BOOK_PRESENTATION.questionTextList;
  const { questionList } = await readRecordByApi(apiPage, leader, joinedClubId, answered.recordId);
  expect(
    questionList.flatMap(({ answerList }) => answerList.map(({ answerText }) => answerText)),
    '다른 모임원의 답이 실제로 있다'
  ).toEqual(expect.arrayContaining([LEADER_ANSWER.joined, READER_ANSWER.joined, LEAVER_ANSWER.joined]));

  await loginAs(page, reader);
  await openReadingStatistics(page);
  await readBooks(page, year)
    .getByRole('link', { name: new RegExp(`^${READ_BOOK.bookTitle}`) })
    .click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.BOOK_RECORD(answered.meetingId));
  const main = mainOf(page);
  await expect(main.getByRole('heading', { name: READ_BOOK.bookTitle, level: 1, exact: true })).toBeVisible();
  await expect(visibleText(main, TEXT.ATTENDED_MEETING_COUNT(3))).toBeVisible();

  const meeting = bookRecordMeeting(page, CLUB_NAME.joined, 1);
  await expect(meeting).toBeVisible();
  await expect(meetingNoteLinks(meeting)).toHaveAttribute('href', ROUTE.MEETING_NOTE(joinedClubId, answered.meetingId));
  const answeredBox = meeting.getByRole('link').filter({ hasText: answeredQuestion });
  await expect(visibleText(answeredBox, '질문 1')).toBeVisible();
  await expect(visibleText(answeredBox, TEXT.MY_ANSWER)).toBeVisible();
  await expect(visibleText(answeredBox, READER_ANSWER.joined)).toBeVisible();
  const unansweredBox = meeting.getByRole('link').filter({ hasText: unansweredQuestion });
  await expect(visibleText(unansweredBox, '질문 2')).toBeVisible();
  await expect(visibleText(unansweredBox, TEXT.NO_ANSWER)).toBeVisible();
  await expect(visibleText(meeting, TEXT.MY_REFLECTION)).toBeVisible();
  await expect(visibleText(meeting, READER_REFLECTION)).toBeVisible();
  for (const otherAnswerText of [LEADER_ANSWER.joined, LEAVER_ANSWER.joined]) {
    await expect(main.getByText(otherAnswerText)).toHaveCount(0);
  }
  await expectAbove(meeting, visibleText(main, new RegExp(`^${TEXT.ONLY_ME}`)), '나만 볼 수 있다는 안내가 맨 아래다');

  await main.getByRole('link', { name: TEXT.STATISTICS_TAB, exact: true }).click();
  await expect(page).toHaveURL(
    (url) => url.pathname === ROUTE.READING_STATISTICS && url.searchParams.get('year') === String(year)
  );
});

test('발제 여부가 묶음에 보인다', async ({ page, openOtherPage }) => {
  const { reader, joinedClubId, answered, presented } = preparation;
  await waitForStarted(await openOtherPage());
  await loginAs(page, reader);
  await openBookRecord(page, answered.meetingId, READ_BOOK.bookTitle);
  const [othersMeeting, myMeeting, unpresentedMeeting] = [1, 2, 3].map((meetingNo) =>
    bookRecordMeeting(page, CLUB_NAME.joined, meetingNo)
  );

  await expect(visibleText(myMeeting, TEXT.MY_PRESENTATION)).toBeVisible();
  await expect(visibleText(myMeeting, READER_PRESENTATION.questionTextList[0])).toBeVisible();
  await expect(visibleText(unpresentedMeeting, TEXT.NO_PRESENTATION)).toBeVisible();
  await expect(unpresentedMeeting.getByText(TEXT.MY_PRESENTATION), '발제자로 정해졌지만 올리지 않았다').toHaveCount(0);
  await expect(visibleText(othersMeeting, READ_BOOK_PRESENTATION.questionTextList[0])).toBeVisible();
  await expect(othersMeeting.getByText(TEXT.MY_PRESENTATION), '남이 올린 발제다').toHaveCount(0);

  await myMeeting.getByRole('link').filter({ hasText: READER_PRESENTATION.questionTextList[0] }).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(joinedClubId, presented.recordId));
  await expect(visibleText(mainOf(page), READER_PRESENTATION.recordText)).toBeVisible();
});

test('나간 모임의 책 기록은 읽기 전용이다', async ({ page, openOtherPage }) => {
  const { reader, leftClubId, leftAnswered } = preparation;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage);
  const main = mainOf(page);
  const [unansweredQuestion, answeredQuestion] = LEFT_CLUB_PRESENTATION.questionTextList;
  const answeredMeeting = bookRecordMeeting(page, CLUB_NAME.left, 1);
  const unansweredMeeting = bookRecordMeeting(page, CLUB_NAME.left, 2);

  await loginAs(page, reader);
  await openBookRecord(page, leftAnswered.meetingId, LEFT_CLUB_BOOK.bookTitle);
  await expect(meetingNoteLinks(main), '나가기 전에는 회차마다 있다').toHaveCount(2);
  await expect(visibleText(answeredMeeting, unansweredQuestion)).toBeVisible();
  await expect(visibleText(unansweredMeeting, UNANSWERED_PRESENTATION.questionTextList[0])).toBeVisible();

  await leaveClubByApi(apiPage, reader, leftClubId);
  await openBookRecord(page, leftAnswered.meetingId, LEFT_CLUB_BOOK.bookTitle);
  const answeredBox = answeredMeeting.getByRole('link').filter({ hasText: answeredQuestion });
  await expect(visibleText(answeredBox, '질문 2'), '번호는 원래 발제의 번호다').toBeVisible();
  await expect(visibleText(answeredBox, READER_ANSWER.left)).toBeVisible();
  await expect(answeredMeeting.getByText(unansweredQuestion)).toHaveCount(0);
  await expect(visibleText(unansweredMeeting, TEXT.NO_ANSWER)).toBeVisible();
  await expect(unansweredMeeting.getByText(UNANSWERED_PRESENTATION.questionTextList[0])).toHaveCount(0);
  await expect(unansweredMeeting.getByRole('link')).toHaveCount(0);
  await expect(meetingNoteLinks(main)).toHaveCount(0);

  await answeredBox.click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(leftClubId, leftAnswered.recordId));
  await expect(visibleText(main, TEXT.LEFT_CLUB_RECORD)).toBeVisible();
  await expect(answerCard(questionBox(page, answeredQuestion), READER_ANSWER.left)).toBeVisible();
});

test('남긴 기록이 없는 책은 회차로 안내한다', async ({ page, openOtherPage }) => {
  const { visitor, joinedClubId, leftClubId, unrecorded, leftUnrecorded } = preparation;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage);
  const openEmptyBookRecord = async () => {
    await openBookRecord(page, unrecorded.meetingId, UNRECORDED_BOOK.bookTitle);
    await expect(visibleText(mainOf(page), TEXT.ATTENDED_MEETING_COUNT(2))).toBeVisible();
    await expect(visibleText(mainOf(page), TEXT.NO_MY_RECORD)).toBeVisible();
  };
  const expectMeetingLinkTo = async (path: string) => {
    await meetingLink(page).click();
    await expect(page).toHaveURL((url) => url.pathname === path);
    await expect(
      mainOf(page).getByRole('heading', { name: UNRECORDED_BOOK.bookTitle, level: 2, exact: true })
    ).toBeVisible();
  };

  await loginAs(page, visitor);
  await openEmptyBookRecord();
  await expectMeetingLinkTo(ROUTE.MEETING(leftClubId, leftUnrecorded.meetingId));

  await leaveClubByApi(apiPage, visitor, leftClubId);
  await openEmptyBookRecord();
  await expectMeetingLinkTo(ROUTE.MEETING(joinedClubId, unrecorded.meetingId));

  await leaveClubByApi(apiPage, visitor, joinedClubId);
  await openEmptyBookRecord();
  await expect(meetingLink(page), '지금 모임원인 모임의 회차가 없다').toHaveCount(0);
});

test('만료 뒤 새로고침해도 내 기록이 열린다', async ({ page, openOtherPage }, testInfo) => {
  const { reader, answered } = preparation;
  await waitForStarted(await openOtherPage(), EXPIRY_TEST_TIMEOUT_MS);
  const isAt = (path: string) => (url: URL) => `${url.pathname}${url.search}` === path;

  for (const { path, screen } of [
    { path: ROUTE.MY_RECORDS, screen: recordRows(page).first() },
    { path: `${ROUTE.READING_STATISTICS}?year=${getStartYear()}`, screen: readBooks(page, getStartYear()) },
    { path: ROUTE.BOOK_RECORD(answered.meetingId), screen: visibleText(mainOf(page), READER_ANSWER.joined) },
  ]) {
    // 로그인 뒤 문서를 새로 열면 로그인 응답을 읽을 수 없어, 주소를 먼저 열고 그 자리에서 로그인한다
    await page.context().clearCookies();
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.LOGIN && url.searchParams.get('returnTo') === path);
    await waitForHydration(page);
    const login = await submitLogin(page, reader.account);
    expect(login.status(), '로그인 응답').toBe(200);
    await expect(page).toHaveURL(isAt(path));
    await expect(screen).toBeVisible();
    await waitForAccessExpired(page, testInfo, login);
    await page.reload();
    await expect(page).toHaveURL(isAt(path));
    await expect(screen).toBeVisible();
    await expectLoggedIn(page, reader.account.nickname);
  }
});
