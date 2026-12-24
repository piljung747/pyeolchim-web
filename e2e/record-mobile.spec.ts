import { expect, type Locator, type Page } from '@playwright/test';

import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import { loginAs } from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { registerMeetingByApi, registerMeetingWithDtmsByApi, type RegisteredMeeting } from './helpers/meeting';
import {
  RECORD_ROUTE,
  RECORD_TEXT,
  answerCard,
  commentRow,
  commentSection,
  confirmAlert,
  expectRecordFormValues,
  fillRecordForm,
  openMeeting,
  openRecordRegister,
  openRecordUpdate,
  questionBox,
  recordCards,
  recordForm,
  recordSection,
  registerPresentationMeetingByApi,
  registerRecordByApi,
  registerRecordClub,
  submitAnswer,
  submitComment,
  submitRecordRegister,
  type RecordClub,
} from './helpers/record';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  getRemainingMs,
  updateMyRsvpByApi,
  waitForMeetingStat,
} from './helpers/rsvp';

const TEXT = {
  ...RECORD_TEXT,
  CLOSE: '닫기',
  PRESENTATION_REGISTER_TITLE: '발제 쓰기',
  REFLECTION_REGISTER_TITLE: '후기 쓰기',
  PRESENTATION_UPDATE_TITLE: '발제 고치기',
  REGISTER_LEAVE_ALERT_TITLE: '작성 중인 글은 임시 저장돼요.',
  UPDATE_LEAVE_ALERT_TITLE: '고친 내용이 저장되지 않아요.',
  LEAVE_ALERT_DESCRIPTION: '나갈까요?',
  CONTINUE: '계속 쓰기',
  LEAVE: '나가기',
  MEETING_NOTE_LINK: '회차 노트 보기',
  MEETING_COUNT: (attendeeCount: number, recordCount: number) => `참석 ${attendeeCount} · 기록 ${recordCount}`,
} as const;

const MOBILE_VIEWPORT = { width: 375, height: 812 } as const;
const QUESTION_TEXT = '주인공의 선택에 동의하나요?';
const TEST_TIMEOUT_MS = 180_000;
const PREPARATION_TIMEOUT_MS = 300_000;

interface Preparation extends RecordClub {
  startedMeeting: RegisteredMeeting;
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
  const { clubId, leader, member, presenterAccountId } = club;
  const startedMeeting = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    clubId,
    { bookTitle: '모바일로 후기를 쓸 회차의 책', presenterAccountId },
    buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm())
  );
  for (const attendee of [leader, member]) {
    await updateMyRsvpByApi(apiPage, attendee, clubId, startedMeeting.meetingId, 'ATTENDING');
  }
  preparation = { ...club, startedMeeting };
  await Promise.all([signupPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

// 로그인은 웹 머리말의 프로필로 확인하므로 폭은 로그인 뒤에 줄인다
async function loginOnMobile(page: Page, account: RecordClub['member']): Promise<void> {
  await loginAs(page, account);
  await page.setViewportSize(MOBILE_VIEWPORT);
}

function openMeetingOf(page: Page, { meetingId, requestBody }: RegisteredMeeting): Promise<void> {
  return openMeeting(page, preparation.clubId, meetingId, requestBody.bookTitle);
}

async function expectNotCut(page: Page, field: Locator): Promise<void> {
  await expect(field).toBeVisible();
  const { scrollWidth, clientWidth, left, right } = await field.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { scrollWidth: element.scrollWidth, clientWidth: element.clientWidth, left: rect.left, right: rect.right };
  });
  expect(clientWidth, '너비가 있는 요소라야 잘림을 잴 수 있다').toBeGreaterThan(0);
  expect(scrollWidth, '글이 잘리지 않는다').toBeLessThanOrEqual(clientWidth);
  expect(left, '화면 왼쪽 밖으로 나가지 않는다').toBeGreaterThanOrEqual(0);
  expect(right, '화면 오른쪽 밖으로 나가지 않는다').toBeLessThanOrEqual(page.viewportSize()!.width);
}

const formTitle = (page: Page, title: string): Locator => page.getByRole('heading', { name: title, exact: true });

const closeButton = (page: Page): Locator => page.getByRole('main').getByRole('button', { name: TEXT.CLOSE, exact: true });

async function openLeaveAlert(page: Page, title: string): Promise<Locator> {
  await closeButton(page).click();
  const alert = confirmAlert(page, title);
  await expect(alert).toBeVisible();
  await expect(alert).toHaveAccessibleDescription(TEXT.LEAVE_ALERT_DESCRIPTION);
  await expect(alert.getByRole('button')).toHaveText([TEXT.CONTINUE, TEXT.LEAVE]);
  return alert;
}

test('모바일 닫기는 임시 저장을 알린다', async ({ page, openOtherPage }) => {
  const { clubId, leader, presenter, presenterAccountId } = preparation;
  const { meetingId } = await registerMeetingByApi(await openOtherPage(), leader, clubId, {
    daysFromNow: 5,
    bookTitle: '모바일로 쓰다 말 회차의 책',
    presenterAccountId,
  });
  await loginOnMobile(page, presenter);

  await openRecordRegister(page, clubId, meetingId);
  await closeButton(page).click();
  await expect(page, '쓴 내용이 없으면 알리지 않고 나간다').toHaveURL(
    (url) => url.pathname === RECORD_ROUTE.MEETING(clubId, meetingId)
  );

  const written = { recordText: '모바일로 쓰다 만 발제문', questionTextList: [QUESTION_TEXT] };
  await openRecordRegister(page, clubId, meetingId);
  await fillRecordForm(page, written);
  const alert = await openLeaveAlert(page, TEXT.REGISTER_LEAVE_ALERT_TITLE);
  await alert.getByRole('button', { name: TEXT.CONTINUE, exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(page).toHaveURL((url) => url.pathname === RECORD_ROUTE.RECORD_REGISTER(clubId, meetingId));
  await expectRecordFormValues(page, written);

  await openLeaveAlert(page, TEXT.REGISTER_LEAVE_ALERT_TITLE);
  await alert.getByRole('button', { name: TEXT.LEAVE, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === RECORD_ROUTE.MEETING(clubId, meetingId));
  await openRecordRegister(page, clubId, meetingId);
  await expect(page.getByText(TEXT.DRAFT_LOADED, { exact: true })).toBeVisible();
  await expectRecordFormValues(page, written);
});

test('모바일 회차 목록에 참석 수와 기록 수가 보인다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member } = preparation;
  const apiPage = await openOtherPage();
  const recordedMeeting = await registerPresentationMeetingByApi(apiPage, preparation, '모바일 목록에서 셀 회차의 책', {
    recordText: '모바일 목록에서 셀 발제문',
    questionTextList: [QUESTION_TEXT],
  });
  await updateMyRsvpByApi(apiPage, member, clubId, recordedMeeting.meetingId, 'ATTENDING');
  const emptyMeeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 5,
    bookTitle: '모바일 목록에서 비어 있을 회차의 책',
  });

  await loginOnMobile(page, member);
  await page.goto(`/clubs/${clubId}/meetings`);
  await waitForHydration(page);
  for (const [{ requestBody }, countText] of [
    [recordedMeeting, TEXT.MEETING_COUNT(1, 1)],
    [emptyMeeting, TEXT.MEETING_COUNT(0, 0)],
  ] as const) {
    const row = page.getByRole('main').getByRole('listitem').filter({ hasText: requestBody.bookTitle });
    await expectNotCut(page, visibleText(row, countText));
  }
});

test('모바일에서 기록 상세를 열어 답과 댓글을 쓴다', async ({ page, openOtherPage }) => {
  const { clubId, member } = preparation;
  const recordText = '모바일로 볼 발제문';
  const meeting = await registerPresentationMeetingByApi(await openOtherPage(), preparation, '모바일로 볼 회차의 책', {
    recordText,
    questionTextList: [QUESTION_TEXT],
  });
  await loginOnMobile(page, member);
  await openMeetingOf(page, meeting);
  await recordCards(recordSection(page), clubId).click();
  await expect(page).toHaveURL((url) => url.pathname === RECORD_ROUTE.RECORD(clubId, meeting.recordId));
  await expect(visibleText(page.getByRole('main'), recordText)).toBeVisible();

  const box = questionBox(page, QUESTION_TEXT);
  await submitAnswer(page, box, '모바일로 쓴 답');
  await expect(answerCard(box, '모바일로 쓴 답')).toBeVisible();
  await expect(box.getByText(TEXT.ANSWER_COUNT(1), { exact: true })).toBeVisible();

  await submitComment(page, '모바일로 쓴 댓글');
  await expect(commentRow(page, '모바일로 쓴 댓글')).toBeVisible();
  await expect(commentSection(page)).toHaveAccessibleName(TEXT.COMMENT_COUNT(1));
});

test('고치다가 닫으면 저장되지 않는다고 알린다', async ({ page, openOtherPage }) => {
  const { clubId, presenter } = preparation;
  const recordText = '모바일로 고칠 발제문';
  const { recordId } = await registerPresentationMeetingByApi(await openOtherPage(), preparation, '모바일로 고칠 회차의 책', {
    recordText,
    questionTextList: [QUESTION_TEXT],
  });
  await loginOnMobile(page, presenter);
  await openRecordUpdate(page, clubId, recordId, recordText);
  await expect(formTitle(page, TEXT.PRESENTATION_UPDATE_TITLE)).toBeVisible();
  await recordForm.recordText(page).fill('저장하지 않을 발제문');

  const alert = await openLeaveAlert(page, TEXT.UPDATE_LEAVE_ALERT_TITLE);
  await alert.getByRole('button', { name: TEXT.CONTINUE, exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(recordForm.recordText(page)).toHaveValue('저장하지 않을 발제문');

  await openLeaveAlert(page, TEXT.UPDATE_LEAVE_ALERT_TITLE);
  await alert.getByRole('button', { name: TEXT.LEAVE, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === RECORD_ROUTE.RECORD(clubId, recordId));
  await expect(visibleText(page.getByRole('main'), recordText)).toBeVisible();
});

test('모바일에서 발제자가 발제를 쓰러 간다', async ({ page, openOtherPage }) => {
  const { clubId, leader, presenter, presenterAccountId, member } = preparation;
  const meeting = await registerMeetingByApi(await openOtherPage(), leader, clubId, {
    daysFromNow: 5,
    bookTitle: '모바일로 발제할 회차의 책',
    presenterAccountId,
  });
  const recordRegister = (target: Page): Locator =>
    recordSection(target).getByRole('link', { name: TEXT.RECORD_REGISTER, exact: true });

  await loginOnMobile(page, presenter);
  await openMeetingOf(page, meeting);
  await expect(recordRegister(page)).toBeVisible();
  const titleBox = await recordSection(page).getByRole('heading', { level: 2 }).boundingBox();
  const recordRegisterBox = await recordRegister(page).boundingBox();
  expect(titleBox, '제목이 그려져야 잴 수 있다').not.toBeNull();
  expect(recordRegisterBox, '버튼이 그려져야 잴 수 있다').not.toBeNull();
  expect(recordRegisterBox!.x, '버튼은 제목 오른쪽이다').toBeGreaterThanOrEqual(titleBox!.x + titleBox!.width);
  const titleCenterY = titleBox!.y + titleBox!.height / 2;
  expect(titleCenterY, '버튼은 제목과 같은 줄이다').toBeGreaterThan(recordRegisterBox!.y);
  expect(titleCenterY, '버튼은 제목과 같은 줄이다').toBeLessThan(recordRegisterBox!.y + recordRegisterBox!.height);

  await recordRegister(page).click();
  await expect(page).toHaveURL((url) => url.pathname === RECORD_ROUTE.RECORD_REGISTER(clubId, meeting.meetingId));
  await expect(formTitle(page, TEXT.PRESENTATION_REGISTER_TITLE)).toBeVisible();
  await expect(recordForm.recordType(page, 'PRESENTATION')).toBeChecked();
  await expect(recordForm.question(page, 1)).toBeVisible();

  const memberPage = await openOtherPage();
  await loginOnMobile(memberPage, member);
  await openMeetingOf(memberPage, meeting);
  await expect(recordSection(memberPage).getByText(TEXT.RECORD_EMPTY, { exact: true })).toBeVisible();
  await expect(recordRegister(memberPage)).toHaveCount(0);
});

test('모바일에서 후기를 올리면 회차 상세로 돌아간다', async ({ page, openOtherPage }) => {
  const { clubId, leader, member, startedMeeting } = preparation;
  const { meetingId, requestBody } = startedMeeting;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(requestBody.startDtm));
  const apiPage = await openOtherPage();
  await waitForMeetingStat(apiPage, leader, clubId, meetingId, { meetingStat: 'RECORD_OPEN', dtm: requestBody.startDtm });
  // 먼저 올라온 후기가 있어야 맨 위인지 볼 수 있다. 발제가 있으면 발제가 맨 위라 발제는 두지 않는다
  const earlierRecordId = await registerRecordByApi(apiPage, leader, clubId, meetingId, 'REFLECTION', {
    recordText: '먼저 올라온 후기',
  });

  await loginOnMobile(page, member);
  await openMeetingOf(page, startedMeeting);
  const cards = recordCards(recordSection(page), clubId);
  await expect(cards).toHaveCount(1);
  const reflectionRegister = page.getByRole('main').getByRole('link', { name: TEXT.REFLECTION_REGISTER, exact: true });
  await reflectionRegister.click();
  await expect(page).toHaveURL((url) => url.pathname === RECORD_ROUTE.RECORD_REGISTER(clubId, meetingId));
  await expect(formTitle(page, TEXT.REFLECTION_REGISTER_TITLE)).toBeVisible();
  await expect(recordForm.recordType(page, 'REFLECTION')).toBeChecked();

  await fillRecordForm(page, { recordText: '모바일로 올린 후기', quoteText: '모바일로 옮긴 구절', quotePageNo: 98 });
  const recordId = await submitRecordRegister(page, clubId, meetingId);
  await expect(page).toHaveURL((url) => url.pathname === RECORD_ROUTE.MEETING(clubId, meetingId));
  await expect(page.getByText(TEXT.RECORD_REGISTERED.REFLECTION, { exact: true })).toBeVisible();
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toHaveAttribute('href', RECORD_ROUTE.RECORD(clubId, recordId));
  await expect(cards.nth(0)).toContainText('모바일로 올린 후기');
  await expect(cards.nth(1)).toHaveAttribute('href', RECORD_ROUTE.RECORD(clubId, earlierRecordId));
  await expect(reflectionRegister, '다 쓴 사람에게는 없다').toHaveCount(0);
  await expect(
    page.getByRole('main').getByRole('link', { name: TEXT.MEETING_NOTE_LINK, exact: true }),
    '다 쓴 뒤에도 하단 바에 남는다'
  ).toBeVisible();
});
