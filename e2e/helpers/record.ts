import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { buildHeaders, isPost } from './backend';
import {
  loginByApi,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './club';
import { joinClubByInviteLinkByApi, readMemberAccountIdByApi, signupClubTestAccountsByApi } from './club-member';
import { waitForHydration } from './hydration';
import { visibleText } from './locator';
import { registerMeetingByApi, type RegisteredMeeting } from './meeting';

export const RECORD_API_PATH = {
  RECORDS: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/records`,
  RECORD: (clubId: number, recordId: number) => `/v1/clubs/${clubId}/records/${recordId}`,
  RECORD_ANSWERS: (clubId: number, recordId: number, questionId: number) =>
    `/v1/clubs/${clubId}/records/${recordId}/questions/${questionId}/answers`,
  RECORD_ANSWER: (clubId: number, recordId: number, answerId: number) =>
    `/v1/clubs/${clubId}/records/${recordId}/answers/${answerId}`,
  RECORD_COMMENTS: (clubId: number, recordId: number) => `/v1/clubs/${clubId}/records/${recordId}/comments`,
} as const;

export const RECORD_ROUTE = {
  MEETING: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}`,
  RECORD_REGISTER: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}/records/new`,
  RECORD: (clubId: number, recordId: number) => `/clubs/${clubId}/records/${recordId}`,
  RECORD_UPDATE: (clubId: number, recordId: number) => `/clubs/${clubId}/records/${recordId}/edit`,
} as const;

export const RECORD_TEXT = {
  PRESENTATION: '발제',
  REFLECTION: '후기',

  RECORD_REGISTER: '기록 쓰기',
  REFLECTION_REGISTER: '후기 쓰기',
  RECORD_EMPTY: '아직 기록이 없어요. 첫 기록을 남겨 보세요',
  RECORD_REGISTERED: { PRESENTATION: '발제를 올렸어요', REFLECTION: '후기를 올렸어요' },
  DRAFT_LOADED: '쓰던 글을 불러왔어요',
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',

  ANSWER_REGISTER: '내 답 쓰기',
  ANSWER_SUBMIT: '답 올리기',
  ANSWER_COUNT: (count: number) => `답 ${count}`,
  ANSWER_EMPTY: '아직 답이 없어요. 먼저 생각을 남겨 보세요',
  COMMENT_COUNT: (count: number) => `댓글 ${count}`,
  COMMENT_EMPTY: '첫 댓글을 남겨 보세요',
  COMMENT_SUBMIT: '등록',

  UPDATE: '수정',
  UPDATE_SUBMIT: '저장',
  DELETE: '삭제',
  BACK: '돌아가기',
  DELETE_CONFIRM: '지우기',
} as const;

const TEXT = {
  RECORD_TEXT_LABEL: /^(발제 소개|후기)$/,
  QUOTE_TEXT_LABEL: '기억에 남는 구절 (선택)',
  QUOTE_PAGE_NO_LABEL: '쪽수',
  QUESTION_LABEL: (questionNo: number) => `질문 ${questionNo}`,
  QUESTION_ADD: '질문 더하기',
  TEMPLATE_INSERT: '서식 넣기',
  SUBMIT: '올리기',
  RECORD_SECTION: /^기록( \d+)?$/,
  COMMENT_SECTION: /^댓글 \d+$/,
  COMMENT_LABEL: '댓글을 남겨 주세요',
  COMMENT_MENU: '내 댓글 메뉴',
} as const;

export type E2eRecordType = 'PRESENTATION' | 'REFLECTION';

export interface RecordInput {
  recordText: string;
  quoteText?: string;
  quotePageNo?: number;
  // 발제에만 준다
  questionTextList?: readonly string[];
}

interface E2eRecordResponse {
  recordDtm: string;
  questionList: {
    questionId: number;
    questionText: string;
    answerList: { answerId: number; answerText: string }[];
  }[];
}

// API 로그인은 그 컨텍스트의 리프레시 쿠키를 바꾸므로 apiPage 는 화면을 열지 않는 컨텍스트라야 한다
async function requestByApi<T>(
  apiPage: Page,
  testAccount: ClubTestAccount,
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  data?: object
): Promise<T> {
  const accessToken = await loginByApi(apiPage, testAccount);
  const response = await apiPage.request.fetch(`${testAccount.apiOrigin}${path}`, {
    method,
    data,
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `${method} ${path} 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as { data: T }).data;
}

export async function registerRecordByApi(
  apiPage: Page,
  author: ClubTestAccount,
  clubId: number,
  meetingId: number,
  recordType: E2eRecordType,
  { recordText, quoteText, quotePageNo, questionTextList = [] }: RecordInput
): Promise<number> {
  const { recordId } = await requestByApi<{ recordId: number }>(
    apiPage,
    author,
    'POST',
    RECORD_API_PATH.RECORDS(clubId, meetingId),
    {
      recordRegisterReqId: randomUUID(),
      recordType,
      recordText,
      quoteText: quoteText ?? null,
      quotePageNo: quotePageNo ?? null,
      questionList: questionTextList.map((questionText) => ({ questionId: null, questionText })),
    }
  );
  return recordId;
}

export function readRecordByApi(
  apiPage: Page,
  member: ClubTestAccount,
  clubId: number,
  recordId: number
): Promise<E2eRecordResponse> {
  return requestByApi(apiPage, member, 'GET', RECORD_API_PATH.RECORD(clubId, recordId));
}

export async function deleteRecordByApi(
  apiPage: Page,
  author: ClubTestAccount,
  clubId: number,
  recordId: number
): Promise<void> {
  await requestByApi(apiPage, author, 'DELETE', RECORD_API_PATH.RECORD(clubId, recordId));
}

export async function registerRecordAnswerByApi(
  apiPage: Page,
  member: ClubTestAccount,
  clubId: number,
  recordId: number,
  { questionText, answerText }: { questionText: string; answerText: string }
): Promise<void> {
  const { questionList } = await readRecordByApi(apiPage, member, clubId, recordId);
  const question = questionList.find((item) => item.questionText === questionText);
  if (!question) throw new Error(`기록 ${recordId} 에 '${questionText}' 질문이 없다`);
  await requestByApi(apiPage, member, 'POST', RECORD_API_PATH.RECORD_ANSWERS(clubId, recordId, question.questionId), {
    answerText,
  });
}

export async function deleteRecordAnswerByApi(
  apiPage: Page,
  member: ClubTestAccount,
  clubId: number,
  recordId: number,
  answerText: string
): Promise<void> {
  const { questionList } = await readRecordByApi(apiPage, member, clubId, recordId);
  const answer = questionList.flatMap(({ answerList }) => answerList).find((item) => item.answerText === answerText);
  if (!answer) throw new Error(`기록 ${recordId} 에 '${answerText}' 답이 없다`);
  await requestByApi(apiPage, member, 'DELETE', RECORD_API_PATH.RECORD_ANSWER(clubId, recordId, answer.answerId));
}

export async function registerRecordCommentByApi(
  apiPage: Page,
  member: ClubTestAccount,
  clubId: number,
  recordId: number,
  commentText: string
): Promise<void> {
  await requestByApi(apiPage, member, 'POST', RECORD_API_PATH.RECORD_COMMENTS(clubId, recordId), {
    commentRegisterReqId: randomUUID(),
    commentText,
  });
}

const main = (page: Page): Locator => page.getByRole('main');

export const recordForm = {
  recordTypes: (page: Page) => main(page).getByRole('radio'),
  recordType: (page: Page, recordType: E2eRecordType) =>
    main(page).getByRole('radio', { name: RECORD_TEXT[recordType], exact: true }),
  recordText: (page: Page) => main(page).getByRole('textbox', { name: TEXT.RECORD_TEXT_LABEL }),
  quoteText: (page: Page) => main(page).getByRole('textbox', { name: TEXT.QUOTE_TEXT_LABEL, exact: true }),
  quotePageNo: (page: Page) => main(page).getByRole('textbox', { name: TEXT.QUOTE_PAGE_NO_LABEL, exact: true }),
  question: (page: Page, questionNo: number) =>
    main(page).getByRole('textbox', { name: TEXT.QUESTION_LABEL(questionNo), exact: true }),
  questionAdd: (page: Page) => main(page).getByRole('button', { name: TEXT.QUESTION_ADD, exact: true }),
  templateInsert: (page: Page) => main(page).getByRole('button', { name: TEXT.TEMPLATE_INSERT, exact: true }),
  submit: (page: Page) => main(page).getByRole('button', { name: TEXT.SUBMIT, exact: true }),
  updateSubmit: (page: Page) => main(page).getByRole('button', { name: RECORD_TEXT.UPDATE_SUBMIT, exact: true }),
} as const;

export async function openRecordRegister(
  page: Page,
  clubId: number,
  meetingId: number,
  recordType?: E2eRecordType
): Promise<void> {
  const search = recordType === undefined ? '' : `?recordType=${recordType}`;
  await page.goto(`${RECORD_ROUTE.RECORD_REGISTER(clubId, meetingId)}${search}`);
  await waitForHydration(page);
  await expect(recordForm.recordText(page)).toBeVisible();
}

export async function openRecordUpdate(page: Page, clubId: number, recordId: number, recordText: string): Promise<void> {
  await page.goto(RECORD_ROUTE.RECORD_UPDATE(clubId, recordId));
  await waitForHydration(page);
  await expect(recordForm.recordText(page)).toHaveValue(recordText);
}

export async function openRecord(page: Page, clubId: number, recordId: number, recordText: string): Promise<void> {
  await page.goto(RECORD_ROUTE.RECORD(clubId, recordId));
  await waitForHydration(page);
  await expect(visibleText(main(page), recordText)).toBeVisible();
}

export async function openMeeting(page: Page, clubId: number, meetingId: number, bookTitle: string): Promise<void> {
  await page.goto(RECORD_ROUTE.MEETING(clubId, meetingId));
  await waitForHydration(page);
  await expect(main(page).getByRole('heading', { name: bookTitle, level: 2, exact: true })).toBeVisible();
  await expect(recordSection(page)).toBeVisible();
}

export async function fillRecordForm(
  page: Page,
  { recordText, quoteText, quotePageNo, questionTextList = [] }: RecordInput
): Promise<void> {
  for (const [index, questionText] of questionTextList.entries()) {
    if (index > 0) await recordForm.questionAdd(page).click();
    await recordForm.question(page, index + 1).fill(questionText);
  }
  if (quoteText !== undefined) await recordForm.quoteText(page).fill(quoteText);
  if (quotePageNo !== undefined) await recordForm.quotePageNo(page).fill(String(quotePageNo));
  await recordForm.recordText(page).fill(recordText);
}

export async function expectRecordFormValues(
  page: Page,
  { recordText, quoteText = '', quotePageNo, questionTextList = [] }: RecordInput
): Promise<void> {
  await expect(recordForm.recordText(page)).toHaveValue(recordText);
  await expect(recordForm.quoteText(page)).toHaveValue(quoteText);
  await expect(recordForm.quotePageNo(page)).toHaveValue(quotePageNo === undefined ? '' : String(quotePageNo));
  for (const [index, questionText] of questionTextList.entries()) {
    await expect(recordForm.question(page, index + 1)).toHaveValue(questionText);
  }
}

// 올린 뒤에 가는 화면은 폭에 따라 달라 부르는 쪽이 본다
export async function submitRecordRegister(page: Page, clubId: number, meetingId: number): Promise<number> {
  const registered = page.waitForResponse((response) => isPost(response, RECORD_API_PATH.RECORDS(clubId, meetingId)));
  await recordForm.submit(page).click();
  const response = await registered;
  expect(response.status(), '기록 올리기 응답').toBe(200);
  return ((await response.json()) as { data: { recordId: number } }).data.recordId;
}

export function recordSection(page: Page): Locator {
  return main(page).getByRole('region', { name: TEXT.RECORD_SECTION });
}

// 같은 구역의 [기록 쓰기] 는 회차 아래 주소라 걸리지 않는다
export function recordCards(scope: Locator, clubId: number): Locator {
  return scope.locator(`a[href^="/clubs/${clubId}/records/"]`).filter({ visible: true });
}

export function recordUpdate(page: Page): Locator {
  return main(page).getByRole('link', { name: RECORD_TEXT.UPDATE, exact: true });
}

export function recordDelete(page: Page): Locator {
  return main(page).getByRole('button', { name: RECORD_TEXT.DELETE, exact: true });
}

export function questionBox(page: Page, questionText: string): Locator {
  return main(page).getByRole('region', { name: questionText, exact: true });
}

// 새로 쓸 때와 고칠 때가 같은 칸이다
export function answerField(box: Locator): Locator {
  return box.getByRole('textbox', { name: /^질문 \d+ 내 답$/ });
}

export function answerCard(box: Locator, answerText: string): Locator {
  return box.getByRole('article').filter({ hasText: answerText });
}

export function answerUpdate(card: Locator): Locator {
  return card.getByRole('button', { name: RECORD_TEXT.UPDATE, exact: true });
}

export function answerDelete(card: Locator): Locator {
  return card.getByRole('button', { name: RECORD_TEXT.DELETE, exact: true });
}

export function commentSection(page: Page): Locator {
  return main(page).getByRole('region', { name: TEXT.COMMENT_SECTION });
}

export function commentRows(page: Page): Locator {
  return commentSection(page).getByRole('listitem');
}

export function commentRow(page: Page, commentText: string): Locator {
  return commentRows(page).filter({ hasText: commentText });
}

export function commentMenu(row: Locator): Locator {
  return row.getByRole('button', { name: TEXT.COMMENT_MENU, exact: true });
}

// 메뉴의 내용은 댓글 줄 밖에 그려진다
export function commentDelete(page: Page): Locator {
  return page.getByRole('menuitem', { name: RECORD_TEXT.DELETE, exact: true });
}

export function commentField(page: Page): Locator {
  return commentSection(page).getByRole('textbox', { name: TEXT.COMMENT_LABEL, exact: true });
}

export function commentSubmit(page: Page): Locator {
  return commentSection(page).getByRole('button', { name: RECORD_TEXT.COMMENT_SUBMIT, exact: true });
}

function waitForPostMatching(page: Page, pattern: RegExp): Promise<Response> {
  return page.waitForResponse(
    (response) => response.request().method() === 'POST' && pattern.test(new URL(response.url()).pathname)
  );
}

export async function submitAnswer(page: Page, box: Locator, answerText: string): Promise<void> {
  await box.getByRole('button', { name: RECORD_TEXT.ANSWER_REGISTER, exact: true }).click();
  await answerField(box).fill(answerText);
  const registered = waitForPostMatching(page, /\/questions\/\d+\/answers$/);
  await box.getByRole('button', { name: RECORD_TEXT.ANSWER_SUBMIT, exact: true }).click();
  expect((await registered).status(), '답 올리기 응답').toBe(200);
}

export async function submitComment(page: Page, commentText: string): Promise<void> {
  await commentField(page).fill(commentText);
  const registered = waitForPostMatching(page, /\/comments$/);
  await commentSubmit(page).click();
  expect((await registered).status(), '댓글 등록 응답').toBe(200);
}

export async function expectAbove(upper: Locator, lower: Locator, message: string): Promise<void> {
  await expect(upper).toBeVisible();
  await expect(lower).toBeVisible();
  const [upperBox, lowerBox] = [await upper.boundingBox(), await lower.boundingBox()];
  expect(upperBox, `${message}: 위 요소가 그려져야 잴 수 있다`).not.toBeNull();
  expect(lowerBox, `${message}: 아래 요소가 그려져야 잴 수 있다`).not.toBeNull();
  expect(upperBox!.y, message).toBeLessThan(lowerBox!.y);
}

export function confirmAlert(page: Page, title: string): Locator {
  return page.getByRole('alertdialog', { name: title, exact: true });
}

const RECORD_CLUB_NICKNAME = { PRESENTER: '삼투이', MEMBER: '사투이', ABSENTEE: '오투이' } as const;

export interface RecordClub {
  clubId: number;
  leader: ClubTestAccount;
  // 역할이 모임원이라 발제를 쓸 수 있으면 발제자여서다
  presenter: ClubTestAccount;
  presenterAccountId: number;
  member: ClubTestAccount;
  absentee: ClubTestAccount;
}

export async function registerRecordClub(signupPage: Page, apiPage: Page, testInfo: TestInfo): Promise<RecordClub> {
  const leader = await signupClubTestAccountThroughScreen(signupPage, testInfo);
  const [presenter, member, absentee] = await signupClubTestAccountsByApi(
    apiPage,
    testInfo,
    leader.apiOrigin,
    Object.values(RECORD_CLUB_NICKNAME)
  );
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, [presenter, member, absentee]);
  const presenterAccountId = await readMemberAccountIdByApi(apiPage, leader, clubId, presenter.account.nickname);
  return { clubId, leader, presenter, presenterAccountId, member, absentee };
}

export interface PresentationMeeting extends RegisteredMeeting {
  recordId: number;
}

// 발제는 시작 전에도 올릴 수 있어서, 시작을 기다릴 까닭이 없는 시험은 앞으로 열릴 회차의 발제로 본다
export async function registerPresentationMeetingByApi(
  apiPage: Page,
  { clubId, leader, presenter, presenterAccountId }: RecordClub,
  bookTitle: string,
  presentation: RecordInput
): Promise<PresentationMeeting> {
  const meeting = await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 5, bookTitle, presenterAccountId });
  const recordId = await registerRecordByApi(apiPage, presenter, clubId, meeting.meetingId, 'PRESENTATION', presentation);
  return { ...meeting, recordId };
}
