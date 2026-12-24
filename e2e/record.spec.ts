import { expect, type Locator, type Page } from '@playwright/test';

import { expectLoggedIn, submitLogin, waitForAccessExpired } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import { loginAs, registerClubsByApi, type ClubTestAccount } from './helpers/club';
import { joinClubByInviteLinkByApi, signupClubTestAccountsByApi } from './helpers/club-member';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  addMinutesToDtm,
  registerMeetingByApi,
  registerMeetingWithDtmsByApi,
  toDtText,
  type RegisteredMeeting,
} from './helpers/meeting';
import {
  RECORD_API_PATH,
  RECORD_ROUTE,
  RECORD_TEXT,
  answerCard,
  answerDelete,
  answerField,
  answerUpdate,
  commentDelete,
  commentField,
  commentMenu,
  commentRow,
  commentRows,
  commentSection,
  commentSubmit,
  confirmAlert,
  expectAbove,
  expectRecordFormValues,
  fillRecordForm,
  openMeeting,
  openRecord,
  openRecordRegister,
  openRecordUpdate,
  questionBox,
  readRecordByApi,
  recordCards,
  recordDelete,
  recordForm,
  recordSection,
  recordUpdate,
  registerPresentationMeetingByApi,
  registerRecordAnswerByApi,
  registerRecordByApi,
  registerRecordClub,
  registerRecordCommentByApi,
  deleteRecordAnswerByApi,
  deleteRecordByApi,
  submitAnswer,
  submitComment,
  submitRecordRegister,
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

const ROUTE = {
  ...RECORD_ROUTE,
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MEETINGS: (clubId: number) => `/clubs/${clubId}/meetings`,
  MY_CLUBS: '/clubs/me',
  NOTIFICATIONS: '/notifications',
} as const;

const TEXT = {
  ...RECORD_TEXT,
  QUESTION_COUNT: (count: number) => `${count}/10`,
  QUESTION_REQUIRED: '질문을 하나 이상 적어 주세요',
  BLANK: '내용을 입력해 주세요',
  MAX_LENGTH_EXCEEDED: (maxLength: number) => `${maxLength.toLocaleString('ko-KR')}자까지 쓸 수 있어요`,
  DRAFT_SAVED: /^(오전|오후) \d{1,2}:\d{2} 임시 저장됨$/,
  RECORD_DT: { PRESENTATION: (dt: string) => `${dt}에 올린 발제예요`, REFLECTION: (dt: string) => `${dt}에 올린 후기예요` },
  RECORD_UPDATED: { PRESENTATION: '발제를 고쳤어요', REFLECTION: '후기를 고쳤어요' },
  RECORD_DELETED: '기록을 지웠어요',
  RECORD_PERMISSION_REQUIRED: '참석한 모임원만 후기를 남길 수 있어요',
  MEETING_NOT_RECORDABLE: '지금은 기록을 남길 수 없는 회차예요',
  MEETING_VIEW: '회차 보기',
  ANSWER_NOT_FOUND: '지워진 답이에요',
  RECORD_DEADLINE: (dt: string) => `${dt}까지 기록을 남길 수 있어요`,
  RECORD_COUNT: (count: number) => `기록 ${count}`,
  RECENT_RECORD: '최근 기록',
  PAST_CHIP: /^지난 회차 \d+$/,

  RECORD_DELETE_ALERT_TITLE: '이 기록을 지울까요?',
  RECORD_DELETE_ALERT_DESCRIPTION: '댓글과 답도 함께 지워져요.',
  ANSWER_DELETE_ALERT_TITLE: '이 답을 지울까요?',
  COMMENT_DELETE_ALERT_TITLE: '이 댓글을 지울까요?',

  PRESENTER_ASSIGNED: (bookTitle: string) => `${bookTitle} 발제를 맡았어요`,
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
  NOT_FOUND: '페이지를 찾을 수 없어요',
} as const;

const ERROR_CODE = { CLUB_MEMBER_REQUIRED: '200014', RECORD_NOT_FOUND: '200044' } as const;

const RECORD_TEMPLATE = '나눈 이야기: \n기억에 남는 구절: \n해 보고 싶은 것: ';
const QUESTION_TEXT_LIST = ['주인공의 선택에 동의하나요?', '가장 오래 남은 장면은 무엇인가요?'] as const;
const MAX_QUESTION_COUNT = 10;
const PRESENTATION_TEXT_MAX_LENGTH = 5000;
const REFLECTION_TEXT_MAX_LENGTH = 3000;
const QUESTION_TEXT_MAX_LENGTH = 200;
const COMMENT_TEXT_MAX_LENGTH = 500;
const DRAFT_SAVE_INTERVAL_MS = 30_000;
const RECORD_DEADLINE_MINUTES = 14 * 24 * 60;
const TEST_TIMEOUT_MS = 180_000;
const PREPARATION_TIMEOUT_MS = 300_000;

// 기록을 올리는 시험은 저마다 자기 회차를 써서 서로의 기록이 보이지 않는다. unwritten 은 읽기만 하는 시험들이 함께 쓴다
const STARTED_BOOK_TITLE = {
  unwritten: '아무도 쓰지 않은 회차의 책',
  registered: '후기를 올릴 회차의 책',
  ordered: '발제가 먼저 보일 회차의 책',
  alreadyWritten: '이미 쓴 회차의 책',
  updated: '후기를 고칠 회차의 책',
  counted: '기록을 셀 회차의 책',
} as const;

type StartedMeetingKey = keyof typeof STARTED_BOOK_TITLE;

interface Preparation extends RecordClub {
  startDtm: string;
  started: Record<StartedMeetingKey, RegisteredMeeting>;
  oneTimeClubId: number;
  oneTimeMeeting: RegisteredMeeting;
}

let preparation: Preparation;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

// 후기는 시작 시각이 실제로 지나야 쓸 수 있다. 회차를 맨 앞에서 만들어 두면 기다리지 않는 시험이 도는 동안 그 시각이 가까워진다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [signupPage, apiPage] = [await openPage(), await openPage()];
  const club = await registerRecordClub(signupPage, apiPage, testInfo);
  const { clubId, leader, presenter, presenterAccountId, member, absentee } = club;
  const [oneTimeClubId] = await registerClubsByApi(apiPage, leader, 1, 'ONE_TIME');
  await joinClubByInviteLinkByApi(apiPage, leader, oneTimeClubId, [member]);

  const startedDtms = buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm());
  const registerStartedMeeting = async (
    key: StartedMeetingKey,
    attendeeList: readonly ClubTestAccount[]
  ): Promise<RegisteredMeeting> => {
    const meeting = await registerMeetingWithDtmsByApi(
      apiPage,
      leader,
      clubId,
      { bookTitle: STARTED_BOOK_TITLE[key], presenterAccountId },
      startedDtms
    );
    for (const attendee of attendeeList) {
      await updateMyRsvpByApi(apiPage, attendee, clubId, meeting.meetingId, 'ATTENDING');
    }
    return meeting;
  };
  const started = {
    unwritten: await registerStartedMeeting('unwritten', [presenter, member]),
    registered: await registerStartedMeeting('registered', [leader, member]),
    ordered: await registerStartedMeeting('ordered', [leader, member]),
    alreadyWritten: await registerStartedMeeting('alreadyWritten', [presenter, member]),
    updated: await registerStartedMeeting('updated', [member]),
    counted: await registerStartedMeeting('counted', [leader, member]),
  };
  await updateMyRsvpByApi(apiPage, absentee, clubId, started.unwritten.meetingId, 'ABSENT');
  const oneTimeMeeting = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    oneTimeClubId,
    { bookTitle: '기한이 있는 한 번 모임의 책' },
    startedDtms
  );

  preparation = { ...club, startDtm: startedDtms.startDtm, started, oneTimeClubId, oneTimeMeeting };
  await Promise.all([signupPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

async function waitForStarted(
  apiPage: Page,
  { meetingId }: RegisteredMeeting,
  clubId: number = preparation.clubId
): Promise<void> {
  const { leader, startDtm } = preparation;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(startDtm));
  await waitForMeetingStat(apiPage, leader, clubId, meetingId, { meetingStat: 'RECORD_OPEN', dtm: startDtm });
}

function registerUpcomingMeeting(apiPage: Page, bookTitle: string): Promise<RegisteredMeeting> {
  const { clubId, leader, presenterAccountId } = preparation;
  return registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 5, bookTitle, presenterAccountId });
}

function openMeetingOf(page: Page, { meetingId, requestBody }: RegisteredMeeting): Promise<void> {
  return openMeeting(page, preparation.clubId, meetingId, requestBody.bookTitle);
}

const recordRegisterLink = (page: Page): Locator =>
  recordSection(page).getByRole('link', { name: TEXT.RECORD_REGISTER, exact: true });

const reflectionRegisterLink = (page: Page): Locator =>
  page.getByRole('main').getByRole('link', { name: TEXT.REFLECTION_REGISTER, exact: true });

// 새 문서의 토큰 갱신이 끝나기 전에 또 떠나면 회전된 쿠키를 받지 못해 세션이 죽으므로 로그인 표시까지 기다린다
async function leaveTo(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page).toHaveURL((url) => url.pathname === path);
  await expectLoggedIn(page);
}

function recordDialogTypes(page: Page): string[] {
  const dialogTypeList: string[] = [];
  page.on('dialog', (dialog) => {
    dialogTypeList.push(dialog.type());
    void dialog.accept();
  });
  return dialogTypeList;
}

// 크롬은 사용자가 한 번도 누르지 않은 문서에는 이탈 경고를 띄우지 않는다. 입력 칸이 아닌 제목을 눌러 조건을 맞춘다
async function clickHeading(page: Page, bookTitle: string): Promise<void> {
  await page.getByRole('main').getByRole('heading', { name: bookTitle }).click();
}

async function expectMaxLength(page: Page, field: Locator, maxLength: number): Promise<void> {
  const exceeded = visibleText(page, TEXT.MAX_LENGTH_EXCEEDED(maxLength));
  await field.fill('가'.repeat(maxLength));
  await expect(field).toHaveValue('가'.repeat(maxLength));
  await expect(exceeded).toHaveCount(0);
  await field.press('Control+End');
  await field.pressSequentially('나');
  await expect(exceeded).toBeVisible();
  await expect(field).toHaveValue('가'.repeat(maxLength));
  await field.press('Backspace');
  await expect(exceeded).toHaveCount(0);
}

async function failPost(page: Page, path: string): Promise<void> {
  await page.route(
    (url) => url.pathname === path,
    (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } })
        : route.fallback()
  );
}

test('질문이 없으면 발제를 올릴 수 없다', async ({ page, openOtherPage }) => {
  const { clubId, presenter } = preparation;
  const { meetingId } = await registerUpcomingMeeting(await openOtherPage(), '질문이 필요한 회차의 책');
  await loginAs(page, presenter);
  await openRecordRegister(page, clubId, meetingId);
  const [submit, recordText, question] = [recordForm.submit(page), recordForm.recordText(page), recordForm.question(page, 1)];
  const questionRequired = visibleText(page, TEXT.QUESTION_REQUIRED);

  await recordText.fill('질문 없이 적은 발제문');
  await expect(questionRequired).toBeVisible();
  await expect(submit).toBeDisabled();

  await question.fill(QUESTION_TEXT_LIST[0]);
  await expect(submit).toBeEnabled();
  await expect(questionRequired).toHaveCount(0);

  await recordText.fill('');
  await expect(submit).toBeDisabled();
  await recordText.fill('   ');
  await recordText.blur();
  await expect(visibleText(page, TEXT.BLANK)).toBeVisible();
  await expect(submit).toBeDisabled();
});

test('쓰던 글을 다시 불러온다', async ({ page, openOtherPage }) => {
  const { clubId, presenter } = preparation;
  const { meetingId } = await registerUpcomingMeeting(await openOtherPage(), '쓰다 만 회차의 책');
  const written = {
    recordText: '쓰다 만 발제문\n둘째 줄',
    quoteText: '마음에 남은 문장',
    quotePageNo: 311,
    questionTextList: QUESTION_TEXT_LIST,
  };
  await loginAs(page, presenter);
  await page.clock.install();
  await openRecordRegister(page, clubId, meetingId);
  await fillRecordForm(page, written);
  const draftSaved = visibleText(page, TEXT.DRAFT_SAVED);
  await expect(draftSaved).toHaveCount(0);
  await page.clock.fastForward(DRAFT_SAVE_INTERVAL_MS);
  await expect(draftSaved).toBeVisible();
  const draftSavedText = (await draftSaved.textContent()) ?? '';

  const reopenedPage = await page.context().newPage();
  await page.close();
  await openRecordRegister(reopenedPage, clubId, meetingId);
  await expect(reopenedPage.getByText(TEXT.DRAFT_LOADED, { exact: true })).toBeVisible();
  await expectRecordFormValues(reopenedPage, written);
  await expect(visibleText(reopenedPage, draftSavedText)).toBeVisible();
});

test('입력이 있을 때만 이탈 경고가 뜬다', async ({ page, openOtherPage }) => {
  const { clubId, presenter } = preparation;
  const { meetingId, requestBody } = await registerUpcomingMeeting(await openOtherPage(), '떠나 볼 회차의 책');
  await loginAs(page, presenter);
  await page.clock.install();
  const dialogTypeList = recordDialogTypes(page);

  await openRecordRegister(page, clubId, meetingId);
  await clickHeading(page, requestBody.bookTitle);
  await leaveTo(page, ROUTE.MY_CLUBS);
  expect(dialogTypeList, '입력이 없다').toEqual([]);

  await openRecordRegister(page, clubId, meetingId);
  await recordForm.recordText(page).fill('떠나기 전에 적은 발제문');
  await leaveTo(page, ROUTE.MY_CLUBS);
  expect(dialogTypeList, '저장하지 않은 입력이 있다').toEqual(['beforeunload']);

  await openRecordRegister(page, clubId, meetingId);
  await recordForm.recordText(page).fill('임시 저장까지 한 발제문');
  await page.clock.fastForward(DRAFT_SAVE_INTERVAL_MS);
  await expect(visibleText(page, TEXT.DRAFT_SAVED)).toBeVisible();
  await leaveTo(page, ROUTE.MY_CLUBS);
  expect(dialogTypeList, '임시 저장했어도 올리지 않은 글이다').toEqual(['beforeunload', 'beforeunload']);

  await openRecordRegister(page, clubId, meetingId);
  await expect(recordForm.recordText(page)).toHaveValue('임시 저장까지 한 발제문');
  await clickHeading(page, requestBody.bookTitle);
  await leaveTo(page, ROUTE.MY_CLUBS);
  expect(dialogTypeList, '불러온 글도 올리지 않은 글이다').toEqual(['beforeunload', 'beforeunload', 'beforeunload']);
});

test('올리기에 실패하면 입력이 남는다', async ({ page, openOtherPage }) => {
  const { clubId, presenter } = preparation;
  const { meetingId } = await registerUpcomingMeeting(await openOtherPage(), '올리기에 실패할 회차의 책');
  const written = {
    recordText: '올리지 못한 발제문',
    quoteText: '올리지 못한 구절',
    quotePageNo: 12,
    questionTextList: QUESTION_TEXT_LIST,
  };
  await loginAs(page, presenter);
  await openRecordRegister(page, clubId, meetingId);
  await fillRecordForm(page, written);

  await failPost(page, RECORD_API_PATH.RECORDS(clubId, meetingId));
  await recordForm.submit(page).click();
  await expect(page.getByText(TEXT.REQ_FAILED, { exact: true })).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD_REGISTER(clubId, meetingId));
  await expectRecordFormValues(page, written);
  await expect(recordForm.submit(page)).toBeEnabled();
});

test('모임 홈에 최근 기록 3개가 보인다', async ({ page, openOtherPage }) => {
  const { leader } = preparation;
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const recordList: { recordId: number; bookTitle: string; recordText: string }[] = [];
  for (const order of [1, 2, 3, 4]) {
    const bookTitle = `${order}번째로 올린 책`;
    const recordText = `${order}번째 발제문`;
    // 발제자가 없는 회차라 모임장이 발제를 쓴다
    const { meetingId } = await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: order, bookTitle });
    const recordId = await registerRecordByApi(apiPage, leader, clubId, meetingId, 'PRESENTATION', {
      recordText,
      questionTextList: QUESTION_TEXT_LIST,
    });
    recordList.push({ recordId, bookTitle, recordText });
  }
  const [, second, third, latest] = recordList;
  await registerRecordAnswerByApi(apiPage, leader, clubId, latest.recordId, {
    questionText: QUESTION_TEXT_LIST[0],
    answerText: '최근 기록에 단 답',
  });
  await registerRecordCommentByApi(apiPage, leader, clubId, latest.recordId, '최근 기록에 단 댓글');

  await loginAs(page, leader);
  await page.goto(ROUTE.CLUB_HOME(clubId));
  await waitForHydration(page);
  const recentRecord = page.getByRole('main').getByRole('region', { name: TEXT.RECENT_RECORD, exact: true });
  const rows = recordCards(recentRecord, clubId);
  await expect(rows).toHaveCount(3);
  for (const [index, { recordId, bookTitle }] of [latest, third, second].entries()) {
    await expect(rows.nth(index)).toHaveAttribute('href', ROUTE.RECORD(clubId, recordId));
    await expect(rows.nth(index)).toContainText(bookTitle);
  }
  await expect(
    rows.first().getByText(`${leader.account.nickname} · 질문 2 · 답 1 · 댓글 1`, { exact: true })
  ).toBeVisible();

  await rows.nth(1).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, third.recordId));
  await expect(visibleText(page.getByRole('main'), third.recordText)).toBeVisible();
});

test('질문에 내 답을 올린다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member } = preparation;
  const apiPage = await openOtherPage();
  const recordText = '답을 받을 발제문';
  const { recordId } = await registerPresentationMeetingByApi(apiPage, preparation, '답을 올릴 회차의 책', {
    recordText,
    questionTextList: QUESTION_TEXT_LIST,
  });
  await registerRecordAnswerByApi(apiPage, leader, clubId, recordId, {
    questionText: QUESTION_TEXT_LIST[0],
    answerText: '먼저 쓴 다른 사람의 답',
  });

  await loginAs(page, member);
  await openRecord(page, clubId, recordId, recordText);
  const [answeredBox, emptyBox] = QUESTION_TEXT_LIST.map((questionText) => questionBox(page, questionText));
  await expect(answeredBox.getByText(TEXT.ANSWER_COUNT(1), { exact: true })).toBeVisible();
  await expect(emptyBox.getByText(TEXT.ANSWER_COUNT(0), { exact: true })).toBeVisible();
  await expect(emptyBox.getByText(TEXT.ANSWER_EMPTY, { exact: true })).toBeVisible();

  await submitAnswer(page, answeredBox, '나중에 쓴 내 답');
  await expect(answeredBox.getByText(TEXT.ANSWER_COUNT(2), { exact: true })).toBeVisible();
  await expectAbove(
    answerCard(answeredBox, '나중에 쓴 내 답'),
    answerCard(answeredBox, '먼저 쓴 다른 사람의 답'),
    '내 답이 그 질문의 맨 위다'
  );
  await expect(answerField(answeredBox)).toHaveCount(0);

  await submitAnswer(page, emptyBox, '첫 답');
  await expect(emptyBox.getByText(TEXT.ANSWER_COUNT(1), { exact: true })).toBeVisible();
  await expect(answerCard(emptyBox, '첫 답')).toBeVisible();
  await expect(emptyBox.getByText(TEXT.ANSWER_EMPTY, { exact: true })).toHaveCount(0);
});

test('내 답만 고치고 지울 수 있다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member } = preparation;
  const apiPage = await openOtherPage();
  const recordText = '답을 고칠 발제문';
  const { recordId } = await registerPresentationMeetingByApi(apiPage, preparation, '답을 고칠 회차의 책', {
    recordText,
    questionTextList: [QUESTION_TEXT_LIST[0]],
  });
  for (const [account, answerText] of [
    [leader, '다른 사람의 답'],
    [member, '고치기 전의 내 답'],
  ] as const) {
    await registerRecordAnswerByApi(apiPage, account, clubId, recordId, { questionText: QUESTION_TEXT_LIST[0], answerText });
  }

  await loginAs(page, member);
  await openRecord(page, clubId, recordId, recordText);
  const box = questionBox(page, QUESTION_TEXT_LIST[0]);
  const otherCard = answerCard(box, '다른 사람의 답');
  const myCard = answerCard(box, '고치기 전의 내 답');
  await expect(answerUpdate(myCard)).toBeVisible();
  await expect(answerDelete(myCard)).toBeVisible();
  await expect(otherCard).toBeVisible();
  await expect(answerUpdate(otherCard)).toHaveCount(0);
  await expect(answerDelete(otherCard)).toHaveCount(0);

  await answerUpdate(myCard).click();
  await expect(answerField(box)).toHaveValue('고치기 전의 내 답');
  await answerField(box).fill('고친 뒤의 내 답');
  await box.getByRole('button', { name: TEXT.UPDATE_SUBMIT, exact: true }).click();
  const updatedCard = answerCard(box, '고친 뒤의 내 답');
  await expect(updatedCard).toBeVisible();
  await expect(answerField(box)).toHaveCount(0);
  await openRecord(page, clubId, recordId, recordText);
  await expect(updatedCard, '다시 열어도 고친 답이다').toBeVisible();
  await expect(myCard).toHaveCount(0);

  await answerDelete(updatedCard).click();
  await confirmAlert(page, TEXT.ANSWER_DELETE_ALERT_TITLE)
    .getByRole('button', { name: TEXT.DELETE_CONFIRM, exact: true })
    .click();
  await expect(box.getByText(TEXT.ANSWER_COUNT(1), { exact: true })).toBeVisible();
  await expect(updatedCard).toHaveCount(0);
  await expect(otherCard).toBeVisible();
});

test('고치던 답이 지워져도 쓰던 글이 남는다', async ({ page, openOtherPage }) => {
  const { clubId, member } = preparation;
  const apiPage = await openOtherPage();
  const recordText = '답이 지워질 발제문';
  const { recordId } = await registerPresentationMeetingByApi(apiPage, preparation, '답이 지워질 회차의 책', {
    recordText,
    questionTextList: [QUESTION_TEXT_LIST[0]],
  });
  const [deletedText, keptText] = ['다른 탭에서 지울 답', '지워진 줄 모르고 고치던 글'];
  await registerRecordAnswerByApi(apiPage, member, clubId, recordId, {
    questionText: QUESTION_TEXT_LIST[0],
    answerText: deletedText,
  });

  await loginAs(page, member);
  await openRecord(page, clubId, recordId, recordText);
  const box = questionBox(page, QUESTION_TEXT_LIST[0]);
  await answerUpdate(answerCard(box, deletedText)).click();
  await answerField(box).fill(keptText);
  await deleteRecordAnswerByApi(apiPage, member, clubId, recordId, deletedText);
  await box.getByRole('button', { name: TEXT.UPDATE_SUBMIT, exact: true }).click();

  await expect(visibleText(page, TEXT.ANSWER_NOT_FOUND)).toBeVisible();
  const answerSubmit = box.getByRole('button', { name: TEXT.ANSWER_SUBMIT, exact: true });
  await expect(answerSubmit, '새 답을 올리는 칸으로 바뀐다').toBeEnabled();
  await expect(answerField(box)).toHaveValue(keptText);
  await expect(answerField(box)).toBeFocused();
  await expect(box.getByText(TEXT.ANSWER_COUNT(0), { exact: true })).toBeVisible();

  await answerSubmit.click();
  await expect(answerCard(box, keptText)).toBeVisible();
  await expect(answerField(box)).toHaveCount(0);
  await expect(box.getByText(TEXT.ANSWER_COUNT(1), { exact: true })).toBeVisible();
});

test('모임원이 아니면 기록을 볼 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId, leader, presenter, member } = preparation;
  const apiPage = await openOtherPage();
  const recordText = '모임원만 볼 발제문';
  const { recordId } = await registerPresentationMeetingByApi(apiPage, preparation, '모임원만 볼 회차의 책', {
    recordText,
    questionTextList: QUESTION_TEXT_LIST,
  });
  const [guest] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, ['손님이투이']);
  const openRejectedRecord = async (rejectedPage: Page): Promise<{ status: number; code: string }> => {
    const received = rejectedPage.waitForResponse(
      (response) =>
        response.request().method() === 'GET' &&
        new URL(response.url()).pathname === RECORD_API_PATH.RECORD(clubId, recordId) &&
        response.status() !== 401
    );
    await rejectedPage.goto(ROUTE.RECORD(clubId, recordId));
    const response = await received;
    return { status: response.status(), code: ((await response.json()) as { code: string }).code };
  };

  await loginAs(page, member);
  await openRecord(page, clubId, recordId, recordText);

  const guestPage = await openOtherPage();
  await loginAs(guestPage, guest);
  expect(await openRejectedRecord(guestPage)).toEqual({ status: 403, code: ERROR_CODE.CLUB_MEMBER_REQUIRED });
  await expect(guestPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
  await expect(guestPage.getByText(recordText)).toHaveCount(0);

  await deleteRecordByApi(apiPage, presenter, clubId, recordId);
  expect(await openRejectedRecord(page)).toEqual({ status: 404, code: ERROR_CODE.RECORD_NOT_FOUND });
  await expect(page.getByRole('heading', { name: TEXT.NOT_FOUND, level: 1 })).toBeVisible();
});

test('댓글을 달고 내 댓글만 지운다', async ({ page, openOtherPage }) => {
  const { clubId, leader, absentee } = preparation;
  const apiPage = await openOtherPage();
  const recordText = '댓글을 받을 발제문';
  const { recordId, meetingId } = await registerPresentationMeetingByApi(apiPage, preparation, '댓글을 달 회차의 책', {
    recordText,
    questionTextList: QUESTION_TEXT_LIST,
  });
  await updateMyRsvpByApi(apiPage, absentee, clubId, meetingId, 'ABSENT');

  await loginAs(page, absentee);
  await openRecord(page, clubId, recordId, recordText);
  const comments = commentSection(page);
  await expect(comments.getByRole('heading', { name: TEXT.COMMENT_COUNT(0), exact: true })).toBeVisible();
  await expect(comments.getByText(TEXT.COMMENT_EMPTY, { exact: true })).toBeVisible();
  await submitComment(page, '불참했지만 남기는 댓글');
  await expect(comments.getByRole('heading', { name: TEXT.COMMENT_COUNT(1), exact: true })).toBeVisible();
  await expect(commentRow(page, '불참했지만 남기는 댓글')).toBeVisible();
  await expect(comments.getByText(TEXT.COMMENT_EMPTY, { exact: true })).toHaveCount(0);
  await expect(commentField(page)).toHaveValue('');

  // 이 회차에 응답하지 않은 모임원이다
  await registerRecordCommentByApi(apiPage, leader, clubId, recordId, '응답하지 않은 사람의 댓글');
  await openRecord(page, clubId, recordId, recordText);
  await submitComment(page, '맨 끝에 붙을 댓글');
  await expect(commentRows(page)).toHaveText([
    /불참했지만 남기는 댓글/,
    /응답하지 않은 사람의 댓글/,
    /맨 끝에 붙을 댓글/,
  ]);
  await expect(commentMenu(commentRow(page, '맨 끝에 붙을 댓글'))).toBeVisible();
  await expect(commentMenu(commentRow(page, '응답하지 않은 사람의 댓글'))).toHaveCount(0);

  await commentMenu(commentRow(page, '불참했지만 남기는 댓글')).click();
  await commentDelete(page).click();
  await confirmAlert(page, TEXT.COMMENT_DELETE_ALERT_TITLE)
    .getByRole('button', { name: TEXT.DELETE_CONFIRM, exact: true })
    .click();
  await expect(comments.getByRole('heading', { name: TEXT.COMMENT_COUNT(2), exact: true })).toBeVisible();
  await expect(commentRows(page)).toHaveText([/응답하지 않은 사람의 댓글/, /맨 끝에 붙을 댓글/]);

  await expectMaxLength(page, commentField(page), COMMENT_TEXT_MAX_LENGTH);
});

test('댓글 등록에 실패하면 입력이 남는다', async ({ page, openOtherPage }) => {
  const { clubId, member } = preparation;
  const recordText = '댓글이 실패할 발제문';
  const { recordId } = await registerPresentationMeetingByApi(await openOtherPage(), preparation, '댓글이 실패할 회차의 책', {
    recordText,
    questionTextList: QUESTION_TEXT_LIST,
  });
  await loginAs(page, member);
  await openRecord(page, clubId, recordId, recordText);

  await failPost(page, RECORD_API_PATH.RECORD_COMMENTS(clubId, recordId));
  await commentField(page).fill('등록하지 못한 댓글');
  await commentSubmit(page).click();
  await expect(page.getByText(TEXT.REQ_FAILED, { exact: true })).toBeVisible();
  await expect(commentField(page)).toHaveValue('등록하지 못한 댓글');
  await expect(commentSubmit(page)).toBeEnabled();
  await expect(commentSection(page).getByRole('heading', { name: TEXT.COMMENT_COUNT(0), exact: true })).toBeVisible();
});

test('작성자는 기록을 지운다', async ({ page, openOtherPage }) => {
  const { clubId, presenter, member } = preparation;
  const recordText = '지울 발제문';
  const meeting = await registerPresentationMeetingByApi(await openOtherPage(), preparation, '기록을 지울 회차의 책', {
    recordText,
    questionTextList: QUESTION_TEXT_LIST,
  });
  const { meetingId, recordId } = meeting;

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  await openRecord(memberPage, clubId, recordId, recordText);
  await expect(recordUpdate(memberPage)).toHaveCount(0);
  await expect(recordDelete(memberPage)).toHaveCount(0);

  await loginAs(page, presenter);
  await openMeetingOf(page, meeting);
  await recordCards(recordSection(page), clubId).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, recordId));
  await expect(recordUpdate(page)).toBeVisible();
  await recordDelete(page).click();
  const alert = confirmAlert(page, TEXT.RECORD_DELETE_ALERT_TITLE);
  await expect(alert).toHaveAccessibleDescription(TEXT.RECORD_DELETE_ALERT_DESCRIPTION);
  await expect(alert.getByRole('button')).toHaveText([TEXT.BACK, TEXT.DELETE_CONFIRM]);
  await alert.getByRole('button', { name: TEXT.BACK, exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(visibleText(page.getByRole('main'), recordText)).toBeVisible();

  await recordDelete(page).click();
  const deleted = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' &&
      new URL(response.url()).pathname === RECORD_API_PATH.RECORD(clubId, recordId)
  );
  await alert.getByRole('button', { name: TEXT.DELETE_CONFIRM, exact: true }).click();
  expect((await deleted).status(), '기록 지우기 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await expect(page.getByText(TEXT.RECORD_DELETED, { exact: true })).toBeVisible();
  await expect(recordSection(page).getByText(TEXT.RECORD_EMPTY, { exact: true })).toBeVisible();
  await expect(recordCards(recordSection(page), clubId)).toHaveCount(0);
});

test('만료 뒤 새로고침해도 기록 화면이 열린다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(300_000);
  const { clubId, presenter } = preparation;
  const apiPage = await openOtherPage();
  const { meetingId } = await registerUpcomingMeeting(apiPage, '만료 뒤 쓸 회차의 책');
  const recordText = '만료 뒤 볼 발제문';
  const { recordId } = await registerPresentationMeetingByApi(apiPage, preparation, '만료 뒤 볼 회차의 책', {
    recordText,
    questionTextList: QUESTION_TEXT_LIST,
  });

  for (const { path, screen } of [
    { path: ROUTE.RECORD_REGISTER(clubId, meetingId), screen: recordForm.recordText(page) },
    { path: ROUTE.RECORD(clubId, recordId), screen: visibleText(page.getByRole('main'), recordText) },
  ]) {
    // 로그인 뒤 문서를 새로 열면 로그인 응답을 읽을 수 없어, 주소를 먼저 열고 그 자리에서 로그인한다
    await page.context().clearCookies();
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === path);
    await waitForHydration(page);
    const login = await submitLogin(page, presenter.account);
    expect(login.status(), '로그인 응답').toBe(200);
    await expect(page).toHaveURL((url) => url.pathname === path);
    await expect(screen).toBeVisible();
    await waitForAccessExpired(page, testInfo, login);
    await page.reload();
    await expect(page).toHaveURL((url) => url.pathname === path);
    await expect(screen).toBeVisible();
    await expectLoggedIn(page, presenter.account.nickname);
  }
});

test('답과 댓글은 확인하고 지운다', async ({ page, openOtherPage }) => {
  const { clubId, member } = preparation;
  const apiPage = await openOtherPage();
  const recordText = '확인하고 지울 발제문';
  const { recordId } = await registerPresentationMeetingByApi(apiPage, preparation, '확인하고 지울 회차의 책', {
    recordText,
    questionTextList: [QUESTION_TEXT_LIST[0]],
  });
  await registerRecordAnswerByApi(apiPage, member, clubId, recordId, {
    questionText: QUESTION_TEXT_LIST[0],
    answerText: '지울 내 답',
  });
  await registerRecordCommentByApi(apiPage, member, clubId, recordId, '지울 내 댓글');
  await loginAs(page, member);
  await openRecord(page, clubId, recordId, recordText);

  const answer = answerCard(questionBox(page, QUESTION_TEXT_LIST[0]), '지울 내 답');
  const comment = commentRow(page, '지울 내 댓글');
  for (const { alertTitle, target, openAlert, count } of [
    {
      alertTitle: TEXT.ANSWER_DELETE_ALERT_TITLE,
      target: answer,
      openAlert: () => answerDelete(answer).click(),
      count: (value: number) => questionBox(page, QUESTION_TEXT_LIST[0]).getByText(TEXT.ANSWER_COUNT(value), { exact: true }),
    },
    {
      alertTitle: TEXT.COMMENT_DELETE_ALERT_TITLE,
      target: comment,
      openAlert: async () => {
        await commentMenu(comment).click();
        await commentDelete(page).click();
      },
      count: (value: number) =>
        commentSection(page).getByRole('heading', { name: TEXT.COMMENT_COUNT(value), exact: true }),
    },
  ]) {
    const alert = confirmAlert(page, alertTitle);
    await openAlert();
    await expect(alert.getByRole('button')).toHaveText([TEXT.BACK, TEXT.DELETE_CONFIRM]);
    await alert.getByRole('button', { name: TEXT.BACK, exact: true }).click();
    await expect(alert).toHaveCount(0);
    await expect(target).toBeVisible();
    await expect(count(1)).toBeVisible();

    await openAlert();
    await alert.getByRole('button', { name: TEXT.DELETE_CONFIRM, exact: true }).click();
    await expect(alert).toHaveCount(0);
    await expect(count(0)).toBeVisible();
    await expect(target).toHaveCount(0);
  }
});

test('발제 알림은 기록 쓰기를 연다', async ({ page, openOtherPage }) => {
  const { clubId, presenter } = preparation;
  const { meetingId, requestBody } = await registerUpcomingMeeting(await openOtherPage(), '발제를 맡은 회차의 책');
  await loginAs(page, presenter);
  await page.goto(ROUTE.NOTIFICATIONS);
  await waitForHydration(page);
  await page
    .getByRole('main')
    .getByRole('listitem')
    .filter({ has: page.getByText(TEXT.PRESENTER_ASSIGNED(requestBody.bookTitle), { exact: true }) })
    .getByRole('link')
    .click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD_REGISTER(clubId, meetingId) && url.search === '');
  await expect(page.getByRole('main').getByRole('heading', { name: requestBody.bookTitle })).toBeVisible();
  await expect(recordForm.recordType(page, 'PRESENTATION')).toBeChecked();
  await expect(recordForm.question(page, 1)).toBeVisible();
});

test('쓸 수 있는 종류만 고를 수 있다', async ({ page, openOtherPage }) => {
  const { clubId, presenter, member, started } = preparation;
  const { meetingId } = started.unwritten;
  await waitForStarted(await openOtherPage(), started.unwritten);
  await loginAs(page, presenter);
  await openRecordRegister(page, clubId, meetingId);
  await expect(recordForm.recordTypes(page)).toHaveText([TEXT.PRESENTATION, TEXT.REFLECTION]);
  await expect(recordForm.recordType(page, 'PRESENTATION')).toBeChecked();

  const questionAdd = recordForm.questionAdd(page);
  for (let questionNo = 1; questionNo < MAX_QUESTION_COUNT; questionNo += 1) {
    await expect(recordForm.question(page, questionNo)).toBeVisible();
    await questionAdd.click();
  }
  await expect(recordForm.question(page, MAX_QUESTION_COUNT)).toBeVisible();
  await expect(visibleText(page, TEXT.QUESTION_COUNT(MAX_QUESTION_COUNT))).toBeVisible();
  await expect(questionAdd).toBeDisabled();

  await recordForm.recordType(page, 'REFLECTION').click();
  await expect(recordForm.recordType(page, 'REFLECTION')).toBeChecked();
  await expect(recordForm.question(page, 1)).toHaveCount(0);
  await expect(questionAdd).toHaveCount(0);

  await openRecordRegister(page, clubId, meetingId, 'REFLECTION');
  await expect(recordForm.recordType(page, 'REFLECTION'), '[후기 쓰기] 와 후기 알림의 주소는 후기를 고른다').toBeChecked();

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  await openRecordRegister(memberPage, clubId, meetingId);
  await expect(recordForm.recordTypes(memberPage)).toHaveText([TEXT.REFLECTION]);
  await expect(recordForm.recordType(memberPage, 'REFLECTION')).toBeChecked();
});

test('서식 넣기는 세 제목을 넣는다', async ({ page, openOtherPage }) => {
  const { clubId, presenter, started } = preparation;
  await waitForStarted(await openOtherPage(), started.unwritten);
  await loginAs(page, presenter);
  await openRecordRegister(page, clubId, started.unwritten.meetingId, 'REFLECTION');
  const recordText = recordForm.recordText(page);
  await recordForm.templateInsert(page).click();
  await expect(recordText).toHaveValue(RECORD_TEMPLATE);

  await recordText.fill('먼저 쓴 글');
  await recordForm.templateInsert(page).click();
  await expect(recordText).toHaveValue(`먼저 쓴 글\n\n${RECORD_TEMPLATE}`);

  await recordForm.recordType(page, 'PRESENTATION').click();
  await expect(recordForm.question(page, 1)).toBeVisible();
  await expect(recordForm.templateInsert(page)).toHaveCount(0);
});

test('글자 수를 넘으면 입력이 막힌다', async ({ page, openOtherPage }) => {
  const { clubId, presenter, started } = preparation;
  await waitForStarted(await openOtherPage(), started.unwritten);
  await loginAs(page, presenter);
  await openRecordRegister(page, clubId, started.unwritten.meetingId);
  await expectMaxLength(page, recordForm.question(page, 1), QUESTION_TEXT_MAX_LENGTH);
  await expectMaxLength(page, recordForm.recordText(page), PRESENTATION_TEXT_MAX_LENGTH);
  await recordForm.recordType(page, 'REFLECTION').click();
  await expectMaxLength(page, recordForm.recordText(page), REFLECTION_TEXT_MAX_LENGTH);
});

test('올린 기록이 상세로 열리고 회차 목록 맨 위에 보인다', async ({ page, openOtherPage }) => {
  const { clubId, leader, presenter, member, started } = preparation;
  const apiPage = await openOtherPage();
  const { meetingId, requestBody } = started.registered;
  await waitForStarted(apiPage, started.registered);
  // 먼저 올라온 후기가 있어야 맨 위인지 볼 수 있다. 발제가 있으면 발제가 맨 위라 발제는 두지 않는다
  const earlierRecordId = await registerRecordByApi(apiPage, leader, clubId, meetingId, 'REFLECTION', {
    recordText: '먼저 올라온 후기',
  });

  await loginAs(page, member);
  await openRecordRegister(page, clubId, meetingId);
  const reflection = { recordText: '방금 올린 후기', quoteText: '옮겨 적은 구절', quotePageNo: 98 };
  await fillRecordForm(page, reflection);
  const recordId = await submitRecordRegister(page, clubId, meetingId);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, recordId));
  await expect(page.getByText(TEXT.RECORD_REGISTERED.REFLECTION, { exact: true })).toBeVisible();
  for (const text of [reflection.recordText, reflection.quoteText, `p. ${reflection.quotePageNo}`]) {
    await expect(visibleText(page.getByRole('main'), text)).toBeVisible();
  }

  await page.getByRole('main').getByRole('link', { name: new RegExp(`^\\d+회차 · ${requestBody.bookTitle}$`) }).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  const cards = recordCards(recordSection(page), clubId);
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toHaveAttribute('href', ROUTE.RECORD(clubId, recordId));
  await expect(cards.nth(0)).toContainText(reflection.recordText);
  await expect(cards.nth(1)).toHaveAttribute('href', ROUTE.RECORD(clubId, earlierRecordId));

  const presentationMeeting = await registerUpcomingMeeting(apiPage, '발제를 올릴 회차의 책');
  const presenterPage = await openOtherPage();
  await loginAs(presenterPage, presenter);
  await openRecordRegister(presenterPage, clubId, presentationMeeting.meetingId);
  await fillRecordForm(presenterPage, { recordText: '방금 올린 발제문', questionTextList: QUESTION_TEXT_LIST });
  const presentationId = await submitRecordRegister(presenterPage, clubId, presentationMeeting.meetingId);
  await expect(presenterPage).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, presentationId));
  await expect(presenterPage.getByText(TEXT.RECORD_REGISTERED.PRESENTATION, { exact: true })).toBeVisible();
  await openMeetingOf(presenterPage, presentationMeeting);
  const presentationCard = recordCards(recordSection(presenterPage), clubId);
  await expect(presentationCard).toHaveCount(1);
  await expect(presentationCard).toContainText('질문 2 · 답 0');
});

test('회차 상세 기록 영역이 권한대로 보인다', async ({ page, openOtherPage }) => {
  const { clubId, leader, presenter, member, absentee, started } = preparation;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage, started.ordered);
  const { meetingId } = started.ordered;
  // 발제를 가장 먼저 올려야 최근 순이 아니라 발제가 먼저라서 위에 있는 것을 볼 수 있다
  const presentationId = await registerRecordByApi(apiPage, presenter, clubId, meetingId, 'PRESENTATION', {
    recordText: '먼저 올린 발제문',
    questionTextList: QUESTION_TEXT_LIST,
  });
  const recordIdList: number[] = [];
  for (const author of [leader, member]) {
    recordIdList.push(
      await registerRecordByApi(apiPage, author, clubId, meetingId, 'REFLECTION', {
        recordText: `${author.account.nickname}의 후기`,
      })
    );
  }

  await loginAs(page, member);
  await openMeetingOf(page, started.ordered);
  const cards = recordCards(recordSection(page), clubId);
  await expect(cards).toHaveCount(3);
  for (const [index, recordId] of [presentationId, ...recordIdList.toReversed()].entries()) {
    await expect(cards.nth(index)).toHaveAttribute('href', ROUTE.RECORD(clubId, recordId));
  }
  await expect(cards.nth(0)).toContainText(QUESTION_TEXT_LIST[0]);

  await openMeetingOf(page, started.unwritten);
  await expect(recordSection(page).getByText(TEXT.RECORD_EMPTY, { exact: true })).toBeVisible();
  await expect(recordRegisterLink(page)).toBeVisible();
  await expect(visibleText(page, TEXT.RECORD_PERMISSION_REQUIRED)).toHaveCount(0);

  const absenteePage = await openOtherPage();
  await loginAs(absenteePage, absentee);
  await openMeetingOf(absenteePage, started.unwritten);
  await expect(recordSection(absenteePage).getByText(TEXT.RECORD_PERMISSION_REQUIRED, { exact: true })).toBeVisible();
  await expect(recordRegisterLink(absenteePage)).toHaveCount(0);
  await expect(reflectionRegisterLink(absenteePage)).toHaveCount(0);

  const upcomingMeeting = await registerUpcomingMeeting(apiPage, '아직 시작하지 않은 회차의 책');
  await openMeetingOf(absenteePage, upcomingMeeting);
  await expect(recordSection(absenteePage).getByText(TEXT.RECORD_EMPTY, { exact: true })).toBeVisible();
  await expect(visibleText(absenteePage, TEXT.RECORD_PERMISSION_REQUIRED), '시작 전에는 비워 둔다').toHaveCount(0);
  await expect(recordRegisterLink(absenteePage)).toHaveCount(0);
});

test('쓸 수 없는 회차의 쓰기 주소는 까닭을 알린다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member } = preparation;
  const apiPage = await openOtherPage();
  const upcomingMeeting = await registerUpcomingMeeting(apiPage, '시작 전이라 쓸 수 없는 회차의 책');
  const cancelledMeeting = await registerUpcomingMeeting(apiPage, '취소되어 쓸 수 없는 회차의 책');
  await cancelMeetingByApi(apiPage, leader, clubId, cancelledMeeting.meetingId);

  await loginAs(page, member);
  for (const { meetingId } of [upcomingMeeting, cancelledMeeting]) {
    await page.goto(ROUTE.RECORD_REGISTER(clubId, meetingId));
    await expect(page.getByRole('heading', { name: TEXT.MEETING_NOT_RECORDABLE, exact: true })).toBeVisible();
    await expect(visibleText(page, TEXT.RECORD_PERMISSION_REQUIRED)).toHaveCount(0);
    await expect(page.getByRole('link', { name: TEXT.MEETING_VIEW, exact: true })).toHaveAttribute(
      'href',
      ROUTE.MEETING(clubId, meetingId)
    );
  }
});

test('이미 쓴 종류는 다시 쓸 수 없다', async ({ page, openOtherPage }) => {
  const { clubId, presenter, member, started } = preparation;
  const apiPage = await openOtherPage();
  const meeting = started.alreadyWritten;
  await waitForStarted(apiPage, meeting);
  await loginAs(page, member);
  await openMeetingOf(page, meeting);
  await expect(recordRegisterLink(page)).toBeVisible();
  await expect(reflectionRegisterLink(page)).toBeVisible();

  const recordText = '하나만 쓸 수 있는 후기';
  const recordId = await registerRecordByApi(apiPage, member, clubId, meeting.meetingId, 'REFLECTION', { recordText });
  await openMeetingOf(page, meeting);
  await expect(recordCards(recordSection(page), clubId)).toHaveCount(1);
  await expect(recordRegisterLink(page)).toHaveCount(0);
  await expect(reflectionRegisterLink(page)).toHaveCount(0);
  await expect(visibleText(page, TEXT.RECORD_PERMISSION_REQUIRED)).toHaveCount(0);
  await page.goto(ROUTE.RECORD_REGISTER(clubId, meeting.meetingId));
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, recordId));
  await expect(visibleText(page.getByRole('main'), recordText)).toBeVisible();

  await registerRecordByApi(apiPage, presenter, clubId, meeting.meetingId, 'PRESENTATION', {
    recordText: '하나만 쓸 수 있는 발제문',
    questionTextList: QUESTION_TEXT_LIST,
  });
  const presenterPage = await openOtherPage();
  await loginAs(presenterPage, presenter);
  await openMeetingOf(presenterPage, meeting);
  await recordRegisterLink(presenterPage).click();
  await expect(presenterPage).toHaveURL((url) => url.pathname === ROUTE.RECORD_REGISTER(clubId, meeting.meetingId));
  await expect(recordForm.recordTypes(presenterPage)).toHaveText([TEXT.REFLECTION]);
  await expect(recordForm.recordType(presenterPage, 'REFLECTION')).toBeChecked();
});

test('고칠 때는 임시 저장하지 않는다', async ({ page, openOtherPage }) => {
  const { clubId, presenter, member, started } = preparation;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage, started.updated);
  const recordText = '고치기 전의 글';
  const presentation = await registerPresentationMeetingByApi(apiPage, preparation, '발제를 고칠 회차의 책', {
    recordText,
    questionTextList: QUESTION_TEXT_LIST,
  });
  const reflectionId = await registerRecordByApi(apiPage, member, clubId, started.updated.meetingId, 'REFLECTION', {
    recordText,
  });

  const memberPage = await openOtherPage();
  for (const { recordType, author, authorPage, recordId } of [
    { recordType: 'PRESENTATION', author: presenter, authorPage: page, recordId: presentation.recordId },
    { recordType: 'REFLECTION', author: member, authorPage: memberPage, recordId: reflectionId },
  ] as const) {
    const { recordDtm } = await readRecordByApi(apiPage, author, clubId, recordId);
    const recordDt = visibleText(authorPage, TEXT.RECORD_DT[recordType](toDtText(recordDtm)));
    await loginAs(authorPage, author);
    await authorPage.clock.install();
    const dialogTypeList = recordDialogTypes(authorPage);

    await openRecordUpdate(authorPage, clubId, recordId, recordText);
    await expect(recordDt).toBeVisible();
    await expect(recordForm.recordTypes(authorPage)).toHaveText([TEXT[recordType]]);
    await recordForm.recordText(authorPage).fill('저장하지 않고 떠날 글');
    await authorPage.clock.fastForward(DRAFT_SAVE_INTERVAL_MS * 2);
    await expect(recordDt).toBeVisible();
    await expect(visibleText(authorPage, TEXT.DRAFT_SAVED)).toHaveCount(0);
    await leaveTo(authorPage, ROUTE.MY_CLUBS);
    expect(dialogTypeList, '바꾼 내용이 있다').toEqual(['beforeunload']);

    await openRecordUpdate(authorPage, clubId, recordId, recordText);
    await expect(authorPage.getByText(TEXT.DRAFT_LOADED, { exact: true })).toHaveCount(0);
    await recordForm.recordText(authorPage).fill('고친 뒤의 글');
    const updated = authorPage.waitForResponse(
      (response) =>
        response.request().method() === 'PUT' &&
        new URL(response.url()).pathname === RECORD_API_PATH.RECORD(clubId, recordId)
    );
    await recordForm.updateSubmit(authorPage).click();
    expect((await updated).status(), '기록 고치기 응답').toBe(200);
    await expect(authorPage).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, recordId));
    await expect(authorPage.getByText(TEXT.RECORD_UPDATED[recordType], { exact: true })).toBeVisible();
    await expect(visibleText(authorPage.getByRole('main'), '고친 뒤의 글')).toBeVisible();
    expect(dialogTypeList, '저장한 뒤에는 경고하지 않는다').toEqual(['beforeunload']);
  }
});

test('고치기의 응답이 끊기면 저장된 글을 확인한다', async ({ page, openOtherPage }) => {
  const { clubId, presenter, member } = preparation;
  const apiPage = await openOtherPage();
  const recordText = '응답이 끊길 발제문';
  const { recordId } = await registerPresentationMeetingByApi(apiPage, preparation, '응답이 끊길 회차의 책', {
    recordText,
    questionTextList: [QUESTION_TEXT_LIST[0]],
  });
  const readQuestionList = async () => {
    const { questionList } = await readRecordByApi(apiPage, member, clubId, recordId);
    return questionList.map(({ questionId, questionText }) => ({ questionId, questionText }));
  };

  await loginAs(page, presenter);
  await openRecordUpdate(page, clubId, recordId, recordText);
  const updateStatusList: number[] = [];
  let updateReqCount = 0;
  let savedQuestionList: Awaited<ReturnType<typeof readQuestionList>> = [];
  await page.route(
    (url) => url.pathname === RECORD_API_PATH.RECORD(clubId, recordId),
    async (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      updateReqCount += 1;
      // 첫 저장은 서버에 닿기 전에 끊는다. 다시 읽지 않고 모두 성공으로 보는 화면을 여기서 잡는다
      if (updateReqCount === 1) return route.abort('failed');
      updateStatusList.push((await route.fetch()).status());
      if (updateStatusList.length === 1) savedQuestionList = await readQuestionList();
      await route.abort('failed');
    }
  );
  await recordForm.questionAdd(page).click();
  await recordForm.question(page, 2).fill(QUESTION_TEXT_LIST[1]);
  await recordForm.updateSubmit(page).click();

  await expect(page.getByText(TEXT.REQ_FAILED, { exact: true })).toBeVisible();
  await expect(recordForm.question(page, 2)).toHaveValue(QUESTION_TEXT_LIST[1]);
  expect(await readQuestionList(), '저장되지 않았다').toHaveLength(1);
  await recordForm.updateSubmit(page).click();

  await expect(page).toHaveURL((url) => url.pathname === ROUTE.RECORD(clubId, recordId));
  await expect(page.getByText(TEXT.RECORD_UPDATED.PRESENTATION, { exact: true })).toBeVisible();
  await expect(questionBox(page, QUESTION_TEXT_LIST[1])).toBeVisible();
  expect(updateStatusList, '서버에 닿은 저장은 한 번이고 성공했다').toEqual([200]);
  expect(savedQuestionList.map(({ questionText }) => questionText)).toEqual([...QUESTION_TEXT_LIST]);
  expect(await readQuestionList(), '새 질문의 ID 가 저장 직후와 같다').toEqual(savedQuestionList);
});

test('회차 목록에 기록 수가 보인다', async ({ page, openOtherPage }) => {
  const { clubId, leader, presenter, member, started } = preparation;
  const apiPage = await openOtherPage();
  const { meetingId, requestBody } = started.counted;
  await waitForStarted(apiPage, started.counted);
  const presentationId = await registerRecordByApi(apiPage, presenter, clubId, meetingId, 'PRESENTATION', {
    recordText: '셀 발제문',
    questionTextList: QUESTION_TEXT_LIST,
  });
  for (const author of [leader, member]) {
    await registerRecordByApi(apiPage, author, clubId, meetingId, 'REFLECTION', { recordText: '셀 후기' });
  }
  // 답과 댓글은 기록 수에 들지 않는다
  await registerRecordAnswerByApi(apiPage, member, clubId, presentationId, {
    questionText: QUESTION_TEXT_LIST[0],
    answerText: '세지 않을 답',
  });
  await registerRecordCommentByApi(apiPage, member, clubId, presentationId, '세지 않을 댓글');

  await loginAs(page, member);
  await page.goto(ROUTE.MEETINGS(clubId));
  await waitForHydration(page);
  const main = page.getByRole('main');
  await main.getByRole('radio', { name: TEXT.PAST_CHIP }).click();
  const row = main.getByRole('listitem').filter({ hasText: requestBody.bookTitle });
  await expect(visibleText(row, TEXT.RECORD_COUNT(3))).toBeVisible();

  await row.getByRole('link').click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await expect(recordSection(page)).toHaveAccessibleName(TEXT.RECORD_COUNT(3));
});

test('한 번 모임은 기록 기한을 보인다', async ({ page, openOtherPage }) => {
  const { leader, member, oneTimeClubId, oneTimeMeeting } = preparation;
  const { meetingId, requestBody } = oneTimeMeeting;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage, oneTimeMeeting, oneTimeClubId);
  const recordDeadlineDtm = addMinutesToDtm(requestBody.endDtm, RECORD_DEADLINE_MINUTES);
  const recordDeadline = TEXT.RECORD_DEADLINE(toDtText(recordDeadlineDtm));

  const memberPage = await openOtherPage();
  for (const [accountPage, account] of [
    [page, leader],
    [memberPage, member],
  ] as const) {
    await loginAs(accountPage, account);
    await openMeeting(accountPage, oneTimeClubId, meetingId, requestBody.bookTitle);
    await expect(recordSection(accountPage).getByText(recordDeadline, { exact: true })).toBeVisible();
  }
  await expectAbove(
    recordSection(page).getByRole('heading', { level: 2 }),
    recordSection(page).getByText(recordDeadline, { exact: true }),
    '기한은 기록 제목 아래다'
  );

  const [upcomingClubId] = await registerClubsByApi(apiPage, leader, 1, 'ONE_TIME');
  const upcomingMeeting = await registerMeetingByApi(apiPage, leader, upcomingClubId, {
    daysFromNow: 5,
    bookTitle: '시작하지 않은 한 번 모임의 책',
  });
  await openMeeting(page, upcomingClubId, upcomingMeeting.meetingId, upcomingMeeting.requestBody.bookTitle);
  await expect(recordSection(page).getByText(TEXT.RECORD_EMPTY, { exact: true })).toBeVisible();
  await expect(page.getByText(/까지 기록을 남길 수 있어요$/)).toHaveCount(0);
});
