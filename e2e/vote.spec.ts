import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { expectLoggedIn, submitLogin, waitForAccessExpired } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import {
  loginAs,
  registerClubsByApi,
  requestByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { joinClubByInviteLinkByApi, signupClubTestAccountsByApi } from './helpers/club-member';
import { CLUB_SERVICE_SKIP_REASON, isClubServiceConfigured, prepareMeetingsByApi } from './helpers/club-service';
import { closeClubByApi } from './helpers/club-setting';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  addMinutesToDtm,
  getKstNow,
  registerMeetingWithDtmsByApi,
  registerRegularClubByApi,
  roundUpToTmStep,
  toDtText,
  toKstDayOfWeek,
  toKstDt,
  toMeetingDtmText,
  toTmText,
} from './helpers/meeting';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  getRemainingMs,
  waitForMeetingStat,
} from './helpers/rsvp';
import {
  VOTE_API_PATH,
  VOTE_ROUTE,
  buildVoteDeadlineDtm,
  closeVoteByApi,
  readCandidateIdByApi,
  registerVoteByApi,
  registerVoteCandidateByApi,
  updateMyBallotByApi,
} from './helpers/vote';

const API_PATH = {
  MEETINGS: (clubId: number) => `/v1/clubs/${clubId}/meetings`,
  MEETING_RSVP_OPEN: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/open-rsvp`,
} as const;

const ROUTE = {
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MEETING_REGISTER: (clubId: number) => `/clubs/${clubId}/meetings/new`,
  MEETING: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}`,
  MEETING_UPDATE: (clubId: number, meetingId: number) => `/clubs/${clubId}/meetings/${meetingId}/edit`,
} as const;

const TEXT = {
  CLUB_TABS: '모임 탭',
  CLUB_HOME_TAB: '모임 홈',
  VOTES_TAB: '투표',
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
  NOT_FOUND: '페이지를 찾을 수 없어요',

  OPEN_CHIP: (count: number) => `진행 중 ${count}`,
  CLOSED_CHIP: (count: number) => `끝난 투표 ${count}`,
  VOTE_REGISTER: '투표 만들기',
  VOTES_EMPTY: '아직 투표가 없어요',
  VOTES_EMPTY_MEMBER_GUIDE: '투표가 열리면 알려 드릴게요',
  VOTES_GUIDE: '투표는 모임 관리자가 만들어요. 마감되면 결과가 모임원에게 알려져요',
  OPEN_VOTE_COUNT_EXCEEDED: '진행 중인 투표는 5개까지예요',
  DEADLINE: (dtmText: string) => `마감 ${dtmText}`,
  VOTER_COUNT: (memberCount: number, voterCount: number) => `${memberCount}명 중 ${voterCount}명 투표`,
  BALLOT_UPDATE: '투표하기',
  VOTED: '투표함',
  RESULT_SHOW: '결과 보기',

  BOOK_TYPE: '책 고르기',
  TEXT_TYPE: '직접 쓰기 (장소 · 날짜 등)',
  VOTE_QUESTION: '질문',
  TEXT_CANDIDATE_PLACEHOLDER: '예: 합정역 카페 ○○ 2층',
  TEXT_CANDIDATE_ADD: '추가',
  ALL_MEMBER: '모임원 모두',
  MULTIPLE_BALLOT: '여러 개 고를 수 있게',
  CANCEL: '취소',
  VOTE_REGISTER_SUBMIT: '투표 열기',
  VOTE_REGISTERED: '투표를 열었어요',
  QUESTION_REQUIRED: '질문을 적어 주세요',
  DEADLINE_TOO_LATE: '30일 안으로 정해 주세요',
  DEADLINE_TOO_EARLY: '지금부터 1시간 뒤로 정해 주세요',
  CANCEL_ALERT_TITLE: /^작성한 내용이 사라져요/,
  CANCEL_ALERT_DESCRIPTION: '나갈까요?',
  CONTINUE: '계속 쓰기',
  LEAVE: '나가기',
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
  RETRY: '다시 확인',

  BOOK_SEARCH: '책 찾기',
  BOOK_QUERY: '책 검색어',
  PREV_MONTH: '이전 달',
  NEXT_MONTH: '다음 달',
  CALENDAR_DT: (dt: string) => {
    const [year, month, day] = dt.split('-').map(Number);
    return `${year}년 ${month}월 ${day}일`;
  },

  BACK_TO_VOTES: '투표 목록',
  OPEN: '투표 중',
  CLOSED: '투표 마감',
  SINGLE_BALLOT_GUIDE: '한 사람 1표, 마감 전까지 바꿀 수 있어요. 표 수는 투표한 뒤에 보여요',
  MULTIPLE_BALLOT_GUIDE: '여러 개 고를 수 있고, 마감 전까지 바꿀 수 있어요. 표 수는 투표한 뒤에 보여요',
  RECOMMENDED: (nickname: string) => `${nickname}님 추천`,
  BALLOT_COUNT: (ballotCount: number) => `${ballotCount}표`,
  BALLOT_UPDATED: '투표했어요',
  BALLOT_DELETED: '투표를 거뒀어요',
  CANDIDATE_EMPTY: '아직 후보가 없어요',
  CANDIDATE_REGISTER: '후보 올리기',
  CANDIDATE_REGISTER_MANAGER_ONLY: '후보는 모임 관리자가 올려요',
  BOOK_CANDIDATE_COUNT_EXCEEDED: '후보는 10권까지예요',
  TEXT_CANDIDATE_COUNT_EXCEEDED: '후보는 10개까지예요',
  CANDIDATE_DELETE: '내리기',
  CANDIDATE_DELETED: '후보를 내렸어요',

  BOOK_CANDIDATE_DIALOG: '후보 책 올리기',
  BOOK_CANDIDATE_QUERY_PLACEHOLDER: '제목이나 저자를 입력해 주세요',
  BOOK_COUNT: (bookCount: number) => `검색 결과 ${bookCount}개`,
  SELECTED_BOOK: '고른 책',
  TEXT_CANDIDATE: '후보',
  RECOMMEND_REASON: '추천 이유 (선택)',
  RECOMMEND_REASON_LENGTH: (length: number) => `${length} / 100`,
  CANDIDATE_SUBMIT: '후보로 올리기',
  CANDIDATE_REGISTERED: '후보에 올렸어요',
  BOOK_CANDIDATE_ALREADY_EXISTS: '이미 후보에 있는 책이에요',
  TEXT_CANDIDATE_ALREADY_EXISTS: '이미 후보에 있어요',

  VOTE_CLOSE: '지금 마감하기',
  VOTE_CLOSE_CANDIDATE_REQUIRED: '후보가 있어야 마감할 수 있어요',
  VOTE_CLOSE_ALERT_TITLE: '지금 마감할까요?',
  VOTE_CLOSE_ALERT_DESCRIPTION: (voterCount: number) =>
    new RegExp(`^${voterCount}명이 투표했어요\\. 마감하면 더는 투표할 수 없고\\s+결과가 모임원에게 알려져요\\.$`),
  BACK: '돌아가기',
  VOTE_CLOSE_CONFIRM: '마감하기',
  VOTE_CLOSED: '투표를 마감했어요',

  TOP_BOOK: '가장 많이 받은 책',
  TOP_CANDIDATE: '가장 많이 받은 후보',
  MEETING_REGISTER_GUIDE: '모임 관리자는 이 책으로 바로 회차를 만들 수 있어요',
  MEETING_REGISTER_WITH_BOOK: '이 책으로 회차 만들기',
  NO_BALLOT: '아무도 투표하지 않았어요',

  MEETING_REGISTER_TITLE: (meetingNo: number) => `${meetingNo}회차 만들기`,
  MEETING_OPEN_RSVP_TITLE: (meetingNo: number) => `${meetingNo}회차 준비`,
  BOOK_LEGEND: '함께 읽을 책',
  BOOK_UNSELECTED: '아직 고른 책이 없어요',
  VOTED_BOOK_GUIDE: (voteQuestion: string) => `'${voteQuestion}' 투표에서 가장 많이 받은 책을 가져왔어요`,
  PRESENTER: '발제자',
  PRESENTER_MYSELF: (nickname: string) => `${nickname} (나)`,
  MEETING_REGISTER: '회차 만들기',
  MEETING_RSVP_OPEN: '응답 받기 시작',

  NEXT_MEETING: '다음 모임',
  OPEN_VOTE_SECTION: /^진행 중인 투표/,
  OPEN_VOTE_SECTION_TITLE: (count: number) => new RegExp(`^진행 중인 투표\\s*${count}$`),
  NOT_VOTED: '미투표',
  VOTE_LINK: '투표하러 가기',
  ALL_VOTES: '모두 보기',
} as const;

const ERROR_CODE = { CLUB_MEMBER_REQUIRED: '200014' } as const;

// signupClubTestAccountThroughScreen 이 모임장에게 주는 닉네임이다
const LEADER_NICKNAME = '이투이';
const [HANEUL, BADA, GUREUM] = ['하늘이투이', '바다이투이', '구름이투이'] as const;
const CALENDAR_MONTH_PATTERN = /^\d{4}년 \d{1,2}월$/;
const OPEN_CHIP_PATTERN = /^진행 중 \d+$/;
const DT_WITH_DAY_OF_WEEK_PATTERN = /\d{1,2}월 \d{1,2}일\(.\)$/;
const BALLOT_PATH_PATTERN = /\/votes\/\d+\/candidates\/\d+\/ballots\/me$/;
const CANDIDATE_PATH_PATTERN = /\/votes\/\d+\/candidates\/\d+$/;
// 책 대역은 검색어마다 45권을 주고 제목은 '{검색어} {번호}' 다. ISBN 은 번호로만 정해져 검색어가 달라도 번호가 같으면 같은 책이다
const FAKE_BOOK_COUNT = 45;
const FAKE_BOOK_AUTHOR = '대역 저자';
const MAX_OPEN_VOTE_COUNT = 5;
const MAX_CANDIDATE_COUNT = 10;
const DEFAULT_DEADLINE_DAYS = 7;
const DAY_MINUTES = 24 * 60;
const SCHEDULE = { startTm: '19:30', endTm: '21:30', defaultPlace: '이투이 책방 2층' } as const;
const TEST_TIMEOUT_MS = 240_000;
const PREPARATION_TIMEOUT_MS = 300_000;

interface StartedClub {
  leader: ClubTestAccount;
  clubId: number;
  meetingId: number;
  startDtm: string;
}

interface VoteClub {
  leader: ClubTestAccount;
  apiPage: Page;
  clubId: number;
}

let startedClub: StartedClub;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

// 준비 중 회차는 앞 회차가 실제로 시작해야 생긴다. 맨 앞에서 만들고 그 회차를 쓰는 시험을 맨 끝에 두면 다른 시험이 도는 동안 그 시각이 가까워진다
test.beforeAll(async ({ browser }, testInfo) => {
  if (!isClubServiceConfigured()) return;
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [signupPage, apiPage] = [await openPage(), await openPage()];
  const leader = await signupClubTestAccountThroughScreen(signupPage, testInfo);
  const startedDtms = buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm());
  const clubId = await registerRegularClubByApi(apiPage, leader, {
    clubName: '준비 중 회차가 생길 모임',
    meetingMethod: 'OFFLINE',
    dayOfWeek: toKstDayOfWeek(addMinutesToDtm(startedDtms.startDtm, 3 * DAY_MINUTES).slice(0, 10)),
    ...SCHEDULE,
  });
  const { meetingId } = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    clubId,
    { bookTitle: '이미 시작한 회차의 책' },
    startedDtms
  );
  startedClub = { leader, clubId, meetingId, startDtm: startedDtms.startDtm };
  await Promise.all([signupPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

// 끝나면 page 는 모임장으로 로그인한 화면이다
async function prepareClub(
  page: Page,
  openOtherPage: () => Promise<Page>,
  testInfo: TestInfo,
  registerClub = async (apiPage: Page, leader: ClubTestAccount) => (await registerClubsByApi(apiPage, leader, 1))[0]
): Promise<VoteClub> {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  return { leader, apiPage, clubId: await registerClub(apiPage, leader) };
}

async function joinMembersByApi(
  { leader, apiPage, clubId }: VoteClub,
  testInfo: TestInfo,
  nicknameList: readonly string[]
): Promise<ClubTestAccount[]> {
  const memberList = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, nicknameList);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, memberList);
  return memberList;
}

const mainOf = (page: Page): Locator => page.getByRole('main');

const buttonOf = (scope: Locator, name: string): Locator => scope.getByRole('button', { name, exact: true });

const alertOf = (page: Page, name: string | RegExp): Locator => page.getByRole('alertdialog', { name });

const dialogOf = (page: Page, name: string): Locator => page.getByRole('dialog', { name, exact: true });

const chip = (page: Page, name: string): Locator => mainOf(page).getByRole('radio', { name, exact: true });

const clubTab = (page: Page, name: string): Locator =>
  page.getByRole('navigation', { name: TEXT.CLUB_TABS }).getByRole('link', { name, exact: true });

// 모임 탭과 뒤로 링크의 투표 목록은 뒤에 투표 ID 가 없어 걸리지 않는다
const voteRows = (page: Page, clubId: number): Locator =>
  mainOf(page).locator(`a[href^="${VOTE_ROUTE.VOTES(clubId)}/"]`).filter({ visible: true });

const voteRow = (page: Page, clubId: number, voteQuestion: string): Locator =>
  voteRows(page, clubId).filter({ hasText: voteQuestion });

const voteHeading = (page: Page, voteQuestion: string): Locator =>
  mainOf(page).getByRole('heading', { name: voteQuestion, level: 2, exact: true });

const candidateRows = (page: Page): Locator => mainOf(page).getByRole('listitem');

const candidateRow = (page: Page, candidateName: string): Locator =>
  candidateRows(page).filter({ has: page.getByText(candidateName, { exact: true }) });

const ballotUpdateButton = (row: Locator): Locator =>
  row.getByRole('button').filter({ hasText: new RegExp(`^${TEXT.BALLOT_UPDATE}$`) });

const votedButton = (row: Locator): Locator =>
  row.getByRole('button').filter({ hasText: new RegExp(`^${TEXT.VOTED}$`) });

const candidateRegister = (page: Page): Locator => buttonOf(mainOf(page), TEXT.CANDIDATE_REGISTER);

const meetingRegisterWithBook = (page: Page): Locator =>
  mainOf(page).getByRole('link', { name: TEXT.MEETING_REGISTER_WITH_BOOK, exact: true });

const resultText = (page: Page, title: string): Locator =>
  mainOf(page)
    .locator('*')
    .filter({ has: page.getByText(title, { exact: true }) })
    .filter({ hasText: /님 추천/ })
    .last();

const openVoteSection = (page: Page): Locator => mainOf(page).getByRole('region', { name: TEXT.OPEN_VOTE_SECTION });

const bookButton = (page: Page, dialog: Locator, bookTitle: string): Locator =>
  dialog.getByRole('button').filter({ has: page.getByText(bookTitle, { exact: true }) });

async function openVotes(page: Page, clubId: number): Promise<void> {
  await page.goto(VOTE_ROUTE.VOTES(clubId));
  await waitForHydration(page);
  await expect(mainOf(page).getByRole('radio', { name: OPEN_CHIP_PATTERN })).toBeVisible();
}

async function openVote(page: Page, clubId: number, voteId: number, voteQuestion: string): Promise<void> {
  await page.goto(VOTE_ROUTE.VOTE(clubId, voteId));
  await waitForHydration(page);
  await expect(voteHeading(page, voteQuestion)).toBeVisible();
}

async function openClubHome(page: Page, clubId: number): Promise<void> {
  await page.goto(ROUTE.CLUB_HOME(clubId));
  await waitForHydration(page);
  await expect(mainOf(page).getByRole('region', { name: TEXT.NEXT_MEETING, exact: true })).toBeVisible();
}

async function submitAndExpectOk(
  page: Page,
  button: Locator,
  method: 'POST' | 'PUT' | 'DELETE',
  isTarget: (path: string) => boolean
): Promise<Response> {
  const received = page.waitForResponse(
    (response) => response.request().method() === method && isTarget(new URL(response.url()).pathname)
  );
  await button.click();
  const response = await received;
  expect(response.status(), `${method} ${new URL(response.url()).pathname} 응답`).toBe(200);
  return response;
}

async function updateBallotThroughScreen(page: Page, candidateName: string): Promise<void> {
  const row = candidateRow(page, candidateName);
  await submitAndExpectOk(page, ballotUpdateButton(row), 'PUT', (path) => BALLOT_PATH_PATTERN.test(path));
  await expect(visibleText(page, TEXT.BALLOT_UPDATED)).toBeVisible();
  await expect(votedButton(row)).toHaveAttribute('aria-pressed', 'true');
  await expect(ballotUpdateButton(row)).toHaveCount(0);
}

// 막대에는 이름이 없어 높이 8 인 그림으로 찾는다. 가장 긴 것이 바탕이고 다음이 채움이다
function readBarPercent(row: Locator): Promise<number | null> {
  return row.evaluate((element) => {
    const [track, fill] = [...element.querySelectorAll('*')]
      .filter((child) => child instanceof HTMLElement)
      .map((child) => child.getBoundingClientRect())
      .filter(({ height }) => Math.round(height) === 8)
      .map(({ width }) => width)
      .sort((left, right) => right - left);
    return track === undefined ? null : Math.round(((fill ?? 0) / track) * 100);
  });
}

async function expectBallotCount(row: Locator, ballotCount: number, percent: number): Promise<void> {
  await expect(visibleText(row, TEXT.BALLOT_COUNT(ballotCount))).toBeVisible();
  await expect(visibleText(row, `${percent}%`)).toBeVisible();
  await expect.poll(() => readBarPercent(row), { message: '막대의 길이는 표의 비율이다' }).toBe(percent);
}

async function expectBallotCountHidden(row: Locator): Promise<void> {
  await expect(visibleText(row, /^\d+(표|%)/)).toHaveCount(0);
  await expect.poll(() => readBarPercent(row), { message: '막대가 없다' }).toBeNull();
}

// 바탕은 줄과 폭이 같은 요소가 칠한다. 줄 자신이 칠하지 않으면 그 안의 상자를 본다
function readRowColor(row: Locator): Promise<string | null> {
  return row.evaluate((element) => {
    const { width } = element.getBoundingClientRect();
    return (
      [element, ...element.querySelectorAll('*')]
        .filter((child) => Math.abs(child.getBoundingClientRect().width - width) < 1)
        .map((child) => window.getComputedStyle(child).backgroundColor)
        .find((color) => color !== 'rgba(0, 0, 0, 0)') ?? null
    );
  });
}

// 해가 다른 일시에는 연도가 붙는다. 연말에 돌면 7일 뒤가 이듬해다
function toVoteDtmText(dtm: string): string {
  const year = dtm.slice(0, 4);
  return year === getKstNow().slice(0, 4) ? toMeetingDtmText(dtm) : `${year}년 ${toMeetingDtmText(dtm)}`;
}

const voteRegisterDialog = (page: Page): Locator => dialogOf(page, TEXT.VOTE_REGISTER);

const voteDialog = {
  question: (page: Page) => voteRegisterDialog(page).getByRole('textbox', { name: TEXT.VOTE_QUESTION, exact: true }),
  radio: (page: Page, name: string) => voteRegisterDialog(page).getByRole('radio', { name, exact: true }),
  multipleBallot: (page: Page) =>
    voteRegisterDialog(page).getByRole('checkbox', { name: TEXT.MULTIPLE_BALLOT, exact: true }),
  deadlineDt: (page: Page) =>
    voteRegisterDialog(page).getByRole('button').filter({ hasText: DT_WITH_DAY_OF_WEEK_PATTERN }),
  deadlineTm: (page: Page) => voteRegisterDialog(page).getByRole('combobox'),
  submit: (page: Page) => buttonOf(voteRegisterDialog(page), TEXT.VOTE_REGISTER_SUBMIT),
  // 비활성 버튼의 설명으로도 같은 문구를 두면 둘이 된다
  guide: (page: Page, text: string) => visibleText(voteRegisterDialog(page), text),
} as const;

async function openVoteRegisterDialog(page: Page, clubId: number): Promise<void> {
  await openVotes(page, clubId);
  await buttonOf(mainOf(page), TEXT.VOTE_REGISTER).click();
  await expect(voteDialog.question(page)).toBeVisible();
}

// 달력은 고른 날짜의 달로 열린다
async function chooseDeadlineDt(page: Page, dt: string): Promise<void> {
  await voteDialog.deadlineDt(page).click();
  const shownMonth = page.getByText(CALENDAR_MONTH_PATTERN);
  const [shownYear, shownMonthNo] = ((await shownMonth.textContent()) ?? '').match(/\d+/g)?.map(Number) ?? [];
  const [year, month] = dt.split('-').map(Number);
  const moveCount = (year - shownYear) * 12 + (month - shownMonthNo);
  for (let index = 0; index < Math.abs(moveCount); index += 1) {
    await page.getByRole('button', { name: moveCount > 0 ? TEXT.NEXT_MONTH : TEXT.PREV_MONTH, exact: true }).click();
  }
  await expect(shownMonth).toHaveText(`${year}년 ${month}월`);
  await page.getByRole('button', { name: TEXT.CALENDAR_DT(dt), exact: true }).click();
  await expect(voteDialog.deadlineDt(page)).toContainText(toDtText(dt, { hasDayOfWeek: true }));
}

async function chooseDeadlineTm(page: Page, tm: string): Promise<void> {
  await voteDialog.deadlineTm(page).click();
  await page.getByRole('option', { name: toTmText(tm), exact: true }).click();
  await expect(voteDialog.deadlineTm(page)).toHaveText(toTmText(tm));
}

async function addBookCandidate(page: Page, query: string, bookTitle: string): Promise<void> {
  await buttonOf(voteRegisterDialog(page), TEXT.BOOK_SEARCH).click();
  const bookSearch = dialogOf(page, TEXT.BOOK_SEARCH);
  await bookSearch.getByRole('textbox', { name: TEXT.BOOK_QUERY }).fill(query);
  await bookSearch.getByRole('textbox', { name: TEXT.BOOK_QUERY }).press('Enter');
  await bookButton(page, bookSearch, bookTitle).click();
  await expect(bookSearch).toHaveCount(0);
  await expect(visibleText(voteRegisterDialog(page), bookTitle)).toBeVisible();
}

async function submitVoteRegister(page: Page, clubId: number, voteQuestion: string): Promise<number> {
  const response = await submitAndExpectOk(
    page,
    voteDialog.submit(page),
    'POST',
    (path) => path === VOTE_API_PATH.VOTES(clubId)
  );
  const { voteId } = ((await response.json()) as { data: { voteId: number } }).data;
  await expect(visibleText(page, TEXT.VOTE_REGISTERED)).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === VOTE_ROUTE.VOTE(clubId, voteId));
  await expect(voteHeading(page, voteQuestion)).toBeVisible();
  return voteId;
}

async function submitCandidateRegister(page: Page, dialog: Locator, clubId: number, voteId: number): Promise<void> {
  await submitAndExpectOk(
    page,
    buttonOf(dialog, TEXT.CANDIDATE_SUBMIT),
    'POST',
    (path) => path === VOTE_API_PATH.VOTE_CANDIDATES(clubId, voteId)
  );
  await expect(visibleText(page, TEXT.CANDIDATE_REGISTERED)).toBeVisible();
  await expect(dialog).toHaveCount(0);
}

async function expectVotedBook(
  page: Page,
  voteQuestion: string,
  { bookTitle, bookAuthor }: { bookTitle: string; bookAuthor: string }
): Promise<void> {
  const book = mainOf(page).getByRole('group', { name: TEXT.BOOK_LEGEND });
  await expect(visibleText(book, bookTitle)).toBeVisible();
  await expect(visibleText(book, bookAuthor)).toBeVisible();
  await expect(visibleText(mainOf(page), TEXT.VOTED_BOOK_GUIDE(voteQuestion))).toBeVisible();
  await expect(mainOf(page).getByRole('combobox', { name: TEXT.PRESENTER, exact: true })).toHaveText(
    TEXT.PRESENTER_MYSELF(LEADER_NICKNAME)
  );
}

test('모임원이 아니면 투표를 볼 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const [otherClubId] = await registerClubsByApi(apiPage, leader, 1);
  const voteQuestion = '모임원만 볼 질문';
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, { voteQuestion });
  await openVotes(page, clubId);
  await expect(voteRow(page, clubId, voteQuestion)).toBeVisible();
  await openVote(page, clubId, voteId, voteQuestion);

  const guestPage = await openOtherPage();
  const [guest] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [HANEUL]);
  await loginAs(guestPage, guest);
  for (const { path, apiPath } of [
    { path: VOTE_ROUTE.VOTES(clubId), apiPath: VOTE_API_PATH.VOTES(clubId) },
    { path: VOTE_ROUTE.VOTE(clubId, voteId), apiPath: VOTE_API_PATH.VOTE(clubId, voteId) },
  ]) {
    const received = guestPage.waitForResponse(
      (response) =>
        response.request().method() === 'GET' &&
        new URL(response.url()).pathname === apiPath &&
        response.status() !== 401
    );
    await guestPage.goto(path);
    const response = await received;
    expect({ status: response.status(), code: ((await response.json()) as { code: string }).code }).toEqual({
      status: 403,
      code: ERROR_CODE.CLUB_MEMBER_REQUIRED,
    });
    await expect(guestPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
    await expect(guestPage.getByText(voteQuestion)).toHaveCount(0);
  }

  await page.goto(VOTE_ROUTE.VOTE(otherClubId, voteId));
  await expect(page.getByRole('heading', { name: TEXT.NOT_FOUND, level: 1 }), '이 모임에 없는 투표다').toBeVisible();
});

test('모임원에게는 투표 만들기가 없다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const candidateList = [{ bookTitle: '순서를 볼 책' }];
  const registerVote = (voteQuestion: string, deadlineDays: number) =>
    registerVoteByApi(apiPage, leader, clubId, { voteQuestion, candidateList, deadlineDays });
  const closedLater = await registerVote('나중에 마감한 투표', 4);
  const closedEarlier = await registerVote('먼저 마감한 투표', 6);
  await closeVoteByApi(apiPage, leader, clubId, closedEarlier.voteId);
  // 마감 일시는 초까지만 저장되고 같으면 나중에 연 투표가 먼저다. 연 순서와 갈리게 1초를 넘긴다
  await apiPage.waitForTimeout(1100);
  await closeVoteByApi(apiPage, leader, clubId, closedLater.voteId);
  await registerVote('닷새 뒤 마감하는 투표', 5);
  const nearest = await registerVote('이틀 뒤 마감하는 투표', 2);
  await registerVote('사흘 뒤 마감하는 투표', 3);
  await updateMyBallotByApi(apiPage, member, clubId, nearest.voteId, '순서를 볼 책');

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  for (const { rolePage, isManager } of [
    { rolePage: page, isManager: true },
    { rolePage: memberPage, isManager: false },
  ]) {
    await openVotes(rolePage, clubId);
    await expect(chip(rolePage, TEXT.OPEN_CHIP(3))).toBeChecked();
    await expect(voteRows(rolePage, clubId)).toHaveText([
      /이틀 뒤 마감하는 투표/,
      /사흘 뒤 마감하는 투표/,
      /닷새 뒤 마감하는 투표/,
    ]);
    await expect(voteRow(rolePage, clubId, '이틀 뒤 마감하는 투표')).toContainText(
      `${TEXT.DEADLINE(toVoteDtmText(nearest.voteDeadlineDtm))} · ${TEXT.VOTER_COUNT(2, 1)}`,
      { useInnerText: true }
    );
    await expect(visibleText(mainOf(rolePage), TEXT.VOTES_GUIDE)).toBeVisible();
    await expect(buttonOf(mainOf(rolePage), TEXT.VOTE_REGISTER)).toHaveCount(isManager ? 1 : 0);

    await chip(rolePage, TEXT.CLOSED_CHIP(2)).click();
    await expect(voteRows(rolePage, clubId)).toHaveText([/나중에 마감한 투표/, /먼저 마감한 투표/]);
    await expect(visibleText(voteRows(rolePage, clubId), TEXT.RESULT_SHOW)).toHaveCount(2);
  }

  await chip(memberPage, TEXT.OPEN_CHIP(3)).click();
  await expect(visibleText(voteRow(memberPage, clubId, '이틀 뒤 마감하는 투표'), TEXT.VOTED)).toBeVisible();
  await expect(visibleText(voteRow(memberPage, clubId, '사흘 뒤 마감하는 투표'), TEXT.BALLOT_UPDATE)).toBeVisible();
});

test('진행 중 투표가 5개면 만들 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const voteRegister = buttonOf(mainOf(page), TEXT.VOTE_REGISTER);
  const countExceeded = visibleText(mainOf(page), TEXT.OPEN_VOTE_COUNT_EXCEEDED);

  await openVotes(page, clubId);
  await expect(visibleText(mainOf(page), TEXT.VOTES_EMPTY)).toBeVisible();
  await expect(voteRegister).toBeEnabled();
  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  await openVotes(memberPage, clubId);
  await expect(visibleText(mainOf(memberPage), TEXT.VOTES_EMPTY)).toBeVisible();
  await expect(visibleText(mainOf(memberPage), TEXT.VOTES_EMPTY_MEMBER_GUIDE)).toBeVisible();
  await expect(buttonOf(mainOf(memberPage), TEXT.VOTE_REGISTER)).toHaveCount(0);

  for (let voteNo = 1; voteNo < MAX_OPEN_VOTE_COUNT; voteNo += 1) {
    await registerVoteByApi(apiPage, leader, clubId, { voteQuestion: `진행 중인 질문 ${voteNo}` });
  }
  await openVotes(page, clubId);
  await expect(voteRows(page, clubId)).toHaveCount(MAX_OPEN_VOTE_COUNT - 1);
  await expect(voteRegister).toBeEnabled();
  await expect(countExceeded).toHaveCount(0);

  await registerVoteByApi(apiPage, leader, clubId, { voteQuestion: `진행 중인 질문 ${MAX_OPEN_VOTE_COUNT}` });
  await openVotes(page, clubId);
  await expect(voteRows(page, clubId)).toHaveCount(MAX_OPEN_VOTE_COUNT);
  await expect(voteRegister).toBeDisabled();
  await expect(countExceeded).toBeVisible();
});

test('질문과 마감이 맞아야 투표를 연다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo);
  const submit = voteDialog.submit(page);
  const questionRequired = voteDialog.guide(page, TEXT.QUESTION_REQUIRED);
  const tooLate = voteDialog.guide(page, TEXT.DEADLINE_TOO_LATE);
  const tooEarly = voteDialog.guide(page, TEXT.DEADLINE_TOO_EARLY);

  const openedFrom = buildVoteDeadlineDtm(DEFAULT_DEADLINE_DAYS);
  await openVoteRegisterDialog(page, clubId);
  const openedUntil = buildVoteDeadlineDtm(DEFAULT_DEADLINE_DAYS);
  const defaultDeadline = `${await voteDialog.deadlineDt(page).innerText()} ${await voteDialog.deadlineTm(page).innerText()}`;
  expect([openedFrom, openedUntil].map(toMeetingDtmText), '7일 뒤 같은 시간').toContain(defaultDeadline.trim());
  await expect(voteDialog.radio(page, TEXT.BOOK_TYPE)).toBeChecked();
  await expect(voteDialog.radio(page, TEXT.ALL_MEMBER)).toBeChecked();
  await expect(voteDialog.multipleBallot(page)).not.toBeChecked();

  await voteDialog.question(page).focus();
  await voteDialog.question(page).blur();
  await expect(questionRequired.first()).toBeVisible();
  await expect(submit).toBeDisabled();
  await voteDialog.question(page).fill('마감을 바꿔 볼 질문');
  await expect(questionRequired).toHaveCount(0);
  await expect(submit).toBeEnabled();

  await chooseDeadlineDt(page, toKstDt(31));
  await expect(tooLate.first()).toBeVisible();
  await expect(submit).toBeDisabled();
  await chooseDeadlineDt(page, toKstDt(2));
  await expect(tooLate).toHaveCount(0);
  await expect(submit).toBeEnabled();

  const earlyDtm = roundUpToTmStep(addMinutesToDtm(getKstNow(), 30));
  await chooseDeadlineDt(page, earlyDtm.slice(0, 10));
  await chooseDeadlineTm(page, earlyDtm.slice(11, 16));
  await expect(tooEarly.first()).toBeVisible();
  await expect(submit).toBeDisabled();
  await chooseDeadlineDt(page, toKstDt(3));
  await expect(tooEarly).toHaveCount(0);
  await expect(submit).toBeEnabled();
});

test('모임 관리자가 투표를 연다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo);
  const voteQuestion = '13회차 책 뭐 읽을까?';
  const dialog = voteRegisterDialog(page);
  const alert = alertOf(page, TEXT.CANCEL_ALERT_TITLE);

  await openVoteRegisterDialog(page, clubId);
  await buttonOf(dialog, TEXT.CANCEL).click();
  await expect(dialog, '쓴 내용이 없으면 바로 닫힌다').toHaveCount(0);
  await expect(alert).toHaveCount(0);

  await buttonOf(mainOf(page), TEXT.VOTE_REGISTER).click();
  await voteDialog.question(page).fill(voteQuestion);
  await buttonOf(dialog, TEXT.CANCEL).click();
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(TEXT.CANCEL_ALERT_DESCRIPTION);
  await expect(alert.getByRole('button')).toHaveText([TEXT.CONTINUE, TEXT.LEAVE]);
  await buttonOf(alert, TEXT.CONTINUE).click();
  await expect(alert).toHaveCount(0);
  await expect(voteDialog.question(page)).toHaveValue(voteQuestion);
  await buttonOf(dialog, TEXT.CANCEL).click();
  await buttonOf(alert, TEXT.LEAVE).click();
  await expect(dialog).toHaveCount(0);
  await expect(visibleText(mainOf(page), TEXT.VOTES_EMPTY), '열린 투표가 없다').toBeVisible();

  await buttonOf(mainOf(page), TEXT.VOTE_REGISTER).click();
  await voteDialog.question(page).fill(voteQuestion);
  await addBookCandidate(page, '투표책', '투표책 1');
  await addBookCandidate(page, '투표책', '투표책 2');
  const request = page.waitForRequest(
    (sent) => sent.method() === 'POST' && new URL(sent.url()).pathname === VOTE_API_PATH.VOTES(clubId)
  );
  await submitVoteRegister(page, clubId, voteQuestion);
  const requestBody = (await request).postDataJSON() as { voteDeadlineDtm: string };
  expect(requestBody).toMatchObject({
    voteType: 'BOOK',
    voteQuestion,
    candidateList: [{ bookTitle: '투표책 1' }, { bookTitle: '투표책 2' }],
    candidateRegisterScope: 'ALL_MEMBER',
    multipleBallotEnabled: false,
  });

  await expect(visibleText(mainOf(page), TEXT.OPEN)).toBeVisible();
  await expect(mainOf(page)).toContainText(
    `책 투표 · ${LEADER_NICKNAME}님이 ${toDtText(getKstNow())}에 엶 · ${TEXT.DEADLINE(toVoteDtmText(requestBody.voteDeadlineDtm))} · ${TEXT.VOTER_COUNT(1, 0)}`,
    { useInnerText: true }
  );
  await expect(candidateRows(page)).toHaveText([/투표책 1/, /투표책 2/]);
  await expect(clubTab(page, TEXT.VOTES_TAB)).toHaveAttribute('aria-current', 'page');
  await mainOf(page).getByRole('link', { name: TEXT.BACK_TO_VOTES, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === VOTE_ROUTE.VOTES(clubId));
  await expect(voteRows(page, clubId)).toHaveText([/13회차 책 뭐 읽을까\?/]);
});

test('한 표를 던지고 옮긴다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const voteQuestion = '한 표만 던질 질문';
  const [firstBook, secondBook] = ['처음 고를 책', '옮겨 갈 책'];
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [{ bookTitle: firstBook }, { bookTitle: secondBook }],
  });
  await updateMyBallotByApi(apiPage, leader, clubId, voteId, secondBook);
  let voteFetchCount = 0;
  page.on('request', (request) => {
    if (request.method() === 'GET' && new URL(request.url()).pathname === VOTE_API_PATH.VOTE(clubId, voteId)) {
      voteFetchCount += 1;
    }
  });

  await loginAs(page, member);
  await openVote(page, clubId, voteId, voteQuestion);
  const [firstRow, secondRow] = [candidateRow(page, firstBook), candidateRow(page, secondBook)];
  await expect(visibleText(mainOf(page), TEXT.SINGLE_BALLOT_GUIDE)).toBeVisible();
  for (const row of [firstRow, secondRow]) {
    await expect(ballotUpdateButton(row)).toBeVisible();
    await expectBallotCountHidden(row);
  }
  const openedVoteFetchCount = voteFetchCount;
  expect(openedVoteFetchCount, '상세를 연 조회가 세어졌다').toBeGreaterThan(0);

  await updateBallotThroughScreen(page, firstBook);
  await expectBallotCount(firstRow, 1, 50);
  await expectBallotCount(secondRow, 1, 50);
  await expect(ballotUpdateButton(secondRow)).toBeVisible();
  await expect(mainOf(page)).toContainText(TEXT.VOTER_COUNT(2, 2));

  await updateBallotThroughScreen(page, secondBook);
  await expect(ballotUpdateButton(firstRow)).toBeVisible();
  await expect(votedButton(firstRow)).toHaveCount(0);
  await expectBallotCount(firstRow, 0, 0);
  await expectBallotCount(secondRow, 2, 100);
  await expect(mainOf(page)).toContainText(TEXT.VOTER_COUNT(2, 2));
  expect(voteFetchCount, '투표할 때마다 상세를 다시 받지 않는다').toBe(openedVoteFetchCount);
});

test('모임원이 후보 책을 올린다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const voteQuestion = '후보를 올릴 질문';
  const [existingBook, newBook] = ['올릴책 1', '올릴책 3'];
  const recommendReason = '겨울에 같이 읽기 좋아요';
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [{ bookTitle: existingBook }],
  });

  await loginAs(page, member);
  await openVote(page, clubId, voteId, voteQuestion);
  await candidateRegister(page).click();
  const dialog = dialogOf(page, TEXT.BOOK_CANDIDATE_DIALOG);
  const submit = buttonOf(dialog, TEXT.CANDIDATE_SUBMIT);
  const alreadyExists = visibleText(dialog, TEXT.BOOK_CANDIDATE_ALREADY_EXISTS);
  await expect(submit).toBeDisabled();
  const query = dialog.getByPlaceholder(TEXT.BOOK_CANDIDATE_QUERY_PLACEHOLDER, { exact: true });
  await query.fill('올릴책');
  await query.press('Enter');
  await expect(visibleText(dialog, TEXT.BOOK_COUNT(FAKE_BOOK_COUNT))).toBeVisible();

  await bookButton(page, dialog, existingBook).click();
  await expect(visibleText(dialog, TEXT.SELECTED_BOOK)).toBeVisible();
  await expect(alreadyExists.first()).toBeVisible();
  await expect(submit).toBeDisabled();
  await bookButton(page, dialog, newBook).click();
  await expect(bookButton(page, dialog, newBook)).toHaveAttribute('aria-pressed', 'true');
  await expect(alreadyExists).toHaveCount(0);
  await expect(visibleText(dialog, TEXT.RECOMMEND_REASON_LENGTH(0))).toBeVisible();
  await dialog.getByRole('textbox', { name: TEXT.RECOMMEND_REASON, exact: true }).fill(recommendReason);
  await expect(visibleText(dialog, TEXT.RECOMMEND_REASON_LENGTH(recommendReason.length))).toBeVisible();
  await expect(submit).toBeEnabled();
  await submitCandidateRegister(page, dialog, clubId, voteId);

  await expect(candidateRows(page), '목록 끝에 붙는다').toHaveText([/올릴책 1/, /올릴책 3/]);
  const newRow = candidateRow(page, newBook);
  await expect(visibleText(newRow, FAKE_BOOK_AUTHOR)).toBeVisible();
  await expect(newRow).toContainText(`${TEXT.RECOMMENDED(HANEUL)} · ${recommendReason}`, { useInnerText: true });
  await expect(candidateRow(page, existingBook)).toContainText(TEXT.RECOMMENDED(LEADER_NICKNAME));
});

test('후보 올리기가 막히면 이유가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const managerOnly = { voteQuestion: '모임 관리자만 후보를 올릴 질문' };
  const full = { voteQuestion: '후보가 다 찬 질문' };
  const managerOnlyVote = await registerVoteByApi(apiPage, leader, clubId, {
    ...managerOnly,
    candidateList: [{ bookTitle: '모임장이 올린 책' }],
    candidateRegisterScope: 'MANAGER',
  });
  const fullVote = await registerVoteByApi(apiPage, leader, clubId, {
    ...full,
    candidateList: Array.from({ length: MAX_CANDIDATE_COUNT }, (_, index) => ({ bookTitle: `다 찬 후보 ${index + 1}` })),
  });

  await openVote(page, clubId, managerOnlyVote.voteId, managerOnly.voteQuestion);
  await expect(candidateRegister(page)).toBeEnabled();
  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  await openVote(memberPage, clubId, managerOnlyVote.voteId, managerOnly.voteQuestion);
  await expect(visibleText(mainOf(memberPage), TEXT.CANDIDATE_REGISTER_MANAGER_ONLY)).toBeVisible();
  await expect(candidateRegister(memberPage)).toHaveCount(0);

  await openVote(memberPage, clubId, fullVote.voteId, full.voteQuestion);
  await expect(candidateRows(memberPage)).toHaveCount(MAX_CANDIDATE_COUNT);
  await expect(candidateRegister(memberPage)).toBeDisabled();
  await expect(visibleText(mainOf(memberPage), TEXT.BOOK_CANDIDATE_COUNT_EXCEEDED)).toBeVisible();

  for (let index = 2; index <= MAX_CANDIDATE_COUNT; index += 1) {
    await registerVoteCandidateByApi(apiPage, leader, clubId, managerOnlyVote.voteId, { bookTitle: `모임장이 올린 책 ${index}` });
  }
  await openVote(memberPage, clubId, managerOnlyVote.voteId, managerOnly.voteQuestion);
  await expect(candidateRows(memberPage)).toHaveCount(MAX_CANDIDATE_COUNT);
  await expect(visibleText(mainOf(memberPage), TEXT.CANDIDATE_REGISTER_MANAGER_ONLY)).toBeVisible();
  await expect(candidateRegister(memberPage)).toHaveCount(0);
});

test('표가 없는 내 후보를 내린다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const voteQuestion = '후보를 내릴 질문';
  const [leaderBook, votedBook, deletableBook] = ['모임장이 올린 책', '표를 받은 내 책', '내릴 내 책'];
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [{ bookTitle: leaderBook }],
  });
  for (const bookTitle of [votedBook, deletableBook]) {
    await registerVoteCandidateByApi(apiPage, member, clubId, voteId, { bookTitle });
  }
  await updateMyBallotByApi(apiPage, leader, clubId, voteId, votedBook);

  await loginAs(page, member);
  await openVote(page, clubId, voteId, voteQuestion);
  const candidateDelete = (bookTitle: string) =>
    candidateRow(page, bookTitle).getByRole('button').filter({ hasText: TEXT.CANDIDATE_DELETE });
  await expect(candidateDelete(deletableBook)).toBeVisible();
  for (const bookTitle of [leaderBook, votedBook]) {
    await expect(ballotUpdateButton(candidateRow(page, bookTitle))).toBeVisible();
    await expect(candidateDelete(bookTitle)).toHaveCount(0);
  }

  await submitAndExpectOk(page, candidateDelete(deletableBook), 'DELETE', (path) => CANDIDATE_PATH_PATTERN.test(path));
  await expect(visibleText(page, TEXT.CANDIDATE_DELETED)).toBeVisible();
  await expect(candidateRows(page)).toHaveText([/모임장이 올린 책/, /표를 받은 내 책/]);
});

test('모임 관리자가 투표를 지금 마감한다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const empty = { voteQuestion: '후보가 없는 질문' };
  const emptyVote = await registerVoteByApi(apiPage, leader, clubId, empty);
  const voteQuestion = '지금 마감할 질문';
  const [topBook, otherBook] = ['가장 많이 받을 책', '덜 받을 책'];
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [{ bookTitle: otherBook }, { bookTitle: topBook }],
  });
  for (const voter of [leader, member]) await updateMyBallotByApi(apiPage, voter, clubId, voteId, topBook);
  const voteClose = buttonOf(mainOf(page), TEXT.VOTE_CLOSE);

  await openVote(page, clubId, emptyVote.voteId, empty.voteQuestion);
  await expect(visibleText(mainOf(page), TEXT.CANDIDATE_EMPTY)).toBeVisible();
  await expect(candidateRegister(page)).toBeEnabled();
  await expect(voteClose).toBeDisabled();
  await expect(visibleText(mainOf(page), TEXT.VOTE_CLOSE_CANDIDATE_REQUIRED)).toBeVisible();

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  await openVote(memberPage, clubId, voteId, voteQuestion);
  await expect(visibleText(mainOf(memberPage), TEXT.OPEN)).toBeVisible();
  await expect(buttonOf(mainOf(memberPage), TEXT.VOTE_CLOSE)).toHaveCount(0);

  await openVote(page, clubId, voteId, voteQuestion);
  const alert = alertOf(page, TEXT.VOTE_CLOSE_ALERT_TITLE);
  await voteClose.click();
  await expect(alert).toHaveAccessibleDescription(TEXT.VOTE_CLOSE_ALERT_DESCRIPTION(2));
  await expect(alert.getByRole('button')).toHaveText([TEXT.BACK, TEXT.VOTE_CLOSE_CONFIRM]);
  await buttonOf(alert, TEXT.BACK).click();
  await expect(alert).toHaveCount(0);
  await expect(visibleText(mainOf(page), TEXT.OPEN)).toBeVisible();

  await voteClose.click();
  await submitAndExpectOk(
    page,
    buttonOf(alert, TEXT.VOTE_CLOSE_CONFIRM),
    'POST',
    (path) => path === VOTE_API_PATH.VOTE_CLOSE(clubId, voteId)
  );
  await expect(visibleText(page, TEXT.VOTE_CLOSED)).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(visibleText(mainOf(page), TEXT.CLOSED)).toBeVisible();
  const result = resultText(page, TEXT.TOP_BOOK);
  await expect(visibleText(result, topBook)).toBeVisible();
  await expect(result).toContainText(
    `${TEXT.BALLOT_COUNT(2)} · ${TEXT.RECOMMENDED(LEADER_NICKNAME)}. ${TEXT.MEETING_REGISTER_GUIDE}`,
    { useInnerText: true }
  );
  await expect(voteClose).toHaveCount(0);
  await expect(candidateRegister(page)).toHaveCount(0);
});

test('책 투표 결과로 회차를 만든다', async ({ page, openOtherPage }, testInfo) => {
  // 정기 일정이 있으면 날짜 · 시각 · 장소가 채워져 책만으로 회차를 만들 수 있다
  const club = await prepareClub(page, openOtherPage, testInfo, (apiPage, leader) =>
    registerRegularClubByApi(apiPage, leader, {
      clubName: '투표로 회차를 만들 모임',
      meetingMethod: 'OFFLINE',
      dayOfWeek: toKstDayOfWeek(toKstDt(3)),
      ...SCHEDULE,
    })
  );
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const voteQuestion = '회차로 만들 책은?';
  const topBook = { bookTitle: '회차가 될 책', bookAuthor: '뽑힌 저자', bookIsbn: '9790000000001' };
  const otherBook = { bookTitle: '회차가 되지 않을 책', bookAuthor: '밀린 저자' };
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [otherBook, topBook],
  });
  await updateMyBallotByApi(apiPage, member, clubId, voteId, topBook.bookTitle);
  await closeVoteByApi(apiPage, leader, clubId, voteId);
  const otherCandidateId = await readCandidateIdByApi(apiPage, leader, clubId, voteId, otherBook.bookTitle);

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  await openVote(memberPage, clubId, voteId, voteQuestion);
  await expect(visibleText(resultText(memberPage, TEXT.TOP_BOOK), topBook.bookTitle)).toBeVisible();
  await expect(meetingRegisterWithBook(memberPage)).toHaveCount(0);

  await openVote(page, clubId, voteId, voteQuestion);
  await meetingRegisterWithBook(page).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_REGISTER(clubId));
  await expect(mainOf(page).getByRole('heading', { name: TEXT.MEETING_REGISTER_TITLE(1) })).toBeVisible();
  await expectVotedBook(page, voteQuestion, topBook);

  const response = await submitAndExpectOk(
    page,
    buttonOf(mainOf(page), TEXT.MEETING_REGISTER),
    'POST',
    (path) => path === API_PATH.MEETINGS(clubId)
  );
  expect(response.request().postDataJSON()).toMatchObject(topBook);
  const { meetingId } = ((await response.json()) as { data: { meetingId: number } }).data;
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await expect(mainOf(page).getByRole('heading', { name: topBook.bookTitle, level: 2, exact: true })).toBeVisible();

  await page.goto(`${ROUTE.MEETING_REGISTER(clubId)}?voteId=${voteId}&candidateId=${otherCandidateId}`);
  await waitForHydration(page);
  await expect(mainOf(page).getByRole('heading', { name: TEXT.MEETING_REGISTER_TITLE(2) })).toBeVisible();
  await expect(visibleText(mainOf(page), TEXT.BOOK_UNSELECTED), '가장 많이 받은 후보가 아니면 빈 폼이다').toBeVisible();
  await expect(mainOf(page).getByText(otherBook.bookTitle)).toHaveCount(0);
  await expect(mainOf(page).getByText(TEXT.VOTED_BOOK_GUIDE(voteQuestion))).toHaveCount(0);
});

test('직접 쓰기 투표는 글 후보만 받는다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const voteQuestion = '송년 번개 장소 어디로 할까요?';
  const [firstPlace, lastPlace] = ['합정역 카페', '홍대입구역 서점'];

  await openVoteRegisterDialog(page, clubId);
  await voteDialog.radio(page, TEXT.TEXT_TYPE).click();
  await voteDialog.question(page).fill(voteQuestion);
  await voteRegisterDialog(page).getByPlaceholder(TEXT.TEXT_CANDIDATE_PLACEHOLDER, { exact: true }).fill(firstPlace);
  await buttonOf(voteRegisterDialog(page), TEXT.TEXT_CANDIDATE_ADD).click();
  await expect(visibleText(voteRegisterDialog(page), firstPlace)).toBeVisible();
  const voteId = await submitVoteRegister(page, clubId, voteQuestion);
  await expect(mainOf(page)).toContainText('직접 쓰기 투표');
  await expect(candidateRow(page, firstPlace), '표지 · 저자 없이 글만 있다').toHaveText(
    new RegExp(`^${firstPlace}\\s*${TEXT.RECOMMENDED(LEADER_NICKNAME)}\\s*0표\\s*0%\\s*${TEXT.BALLOT_UPDATE}\\s*${TEXT.CANDIDATE_DELETE}$`),
    { useInnerText: true }
  );

  for (let candidateNo = 2; candidateNo < MAX_CANDIDATE_COUNT; candidateNo += 1) {
    await registerVoteCandidateByApi(apiPage, leader, clubId, voteId, { candidateText: `번개 장소 ${candidateNo}` });
  }
  await openVote(page, clubId, voteId, voteQuestion);
  await candidateRegister(page).click();
  const dialog = dialogOf(page, TEXT.CANDIDATE_REGISTER);
  const candidateText = dialog.getByRole('textbox', { name: TEXT.TEXT_CANDIDATE, exact: true });
  const submit = buttonOf(dialog, TEXT.CANDIDATE_SUBMIT);
  const alreadyExists = visibleText(dialog, TEXT.TEXT_CANDIDATE_ALREADY_EXISTS);
  await candidateText.fill(firstPlace);
  await expect(alreadyExists.first()).toBeVisible();
  await expect(submit).toBeDisabled();
  await candidateText.fill(lastPlace);
  await expect(alreadyExists).toHaveCount(0);
  await expect(submit).toBeEnabled();
  await submitCandidateRegister(page, dialog, clubId, voteId);
  await expect(candidateRows(page)).toHaveCount(MAX_CANDIDATE_COUNT);
  await expect(candidateRows(page).last()).toContainText(lastPlace);
  await expect(visibleText(mainOf(page), TEXT.TEXT_CANDIDATE_COUNT_EXCEEDED)).toBeVisible();
  await expect(candidateRegister(page)).toBeDisabled();

  await updateMyBallotByApi(apiPage, leader, clubId, voteId, lastPlace);
  await closeVoteByApi(apiPage, leader, clubId, voteId);
  await openVote(page, clubId, voteId, voteQuestion);
  const result = resultText(page, TEXT.TOP_CANDIDATE);
  await expect(visibleText(result, lastPlace)).toBeVisible();
  await expect(result).toContainText(`${TEXT.BALLOT_COUNT(1)} · ${TEXT.RECOMMENDED(LEADER_NICKNAME)}`, {
    useInnerText: true,
  });
  await expect(mainOf(page).getByText(TEXT.MEETING_REGISTER_GUIDE)).toHaveCount(0);
  await expect(meetingRegisterWithBook(page)).toHaveCount(0);
});

test('모임 홈에 진행 중인 투표가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const voteQuestion = '모임 홈에 보일 질문';
  const { voteId, voteDeadlineDtm } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [{ bookTitle: '모임 홈에서 고를 책' }, { bookTitle: '모임 홈에서 고르지 않을 책' }],
  });
  const section = openVoteSection(page);
  const expectCard = async (badgeText: string, voterCount: number) => {
    await expect(section.getByRole('heading', { level: 2 })).toHaveText(TEXT.OPEN_VOTE_SECTION_TITLE(1));
    await expect(visibleText(section, badgeText)).toBeVisible();
    await expect(section).toContainText(`${voteQuestion} · 후보 2권`, { useInnerText: true });
    await expect(section).toContainText(
      `${TEXT.DEADLINE(toVoteDtmText(voteDeadlineDtm))} · ${TEXT.VOTER_COUNT(2, voterCount)}`,
      { useInnerText: true }
    );
  };

  await loginAs(page, member);
  await openClubHome(page, clubId);
  await expectCard(TEXT.NOT_VOTED, 0);
  await section.getByRole('link', { name: TEXT.VOTE_LINK, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === VOTE_ROUTE.VOTE(clubId, voteId));
  await expect(voteHeading(page, voteQuestion)).toBeVisible();

  // 문서를 새로 열지 않고 돌아가야 투표 뒤에 모임 홈의 낡은 카드가 남는지 보인다
  await updateBallotThroughScreen(page, '모임 홈에서 고를 책');
  await clubTab(page, TEXT.CLUB_HOME_TAB).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.CLUB_HOME(clubId));
  await expectCard(TEXT.VOTED, 1);
  await expect(visibleText(section, TEXT.NOT_VOTED)).toHaveCount(0);
});

test('만료 뒤 새로고침해도 투표 화면이 열린다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(300_000);
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const voteQuestion = '만료 뒤 볼 질문';
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, { voteQuestion });

  for (const { path, screen } of [
    { path: VOTE_ROUTE.VOTES(clubId), screen: voteRow(page, clubId, voteQuestion) },
    { path: VOTE_ROUTE.VOTE(clubId, voteId), screen: voteHeading(page, voteQuestion) },
  ]) {
    // 로그인 뒤 문서를 새로 열면 로그인 응답을 읽을 수 없어, 주소를 먼저 열고 그 자리에서 로그인한다
    await page.context().clearCookies();
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === path);
    await waitForHydration(page);
    const login = await submitLogin(page, leader.account);
    expect(login.status(), '로그인 응답').toBe(200);
    await expect(page).toHaveURL((url) => url.pathname === path);
    await expect(screen).toBeVisible();
    await waitForAccessExpired(page, testInfo, login);
    await page.reload();
    await expect(page).toHaveURL((url) => url.pathname === path);
    await expect(screen).toBeVisible();
    await expectLoggedIn(page, leader.account.nickname);
  }
});

test('던진 표를 거둔다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const voteQuestion = '표를 거둘 질문';
  const [votedBook, otherBook] = ['표를 거둘 책', '모임장이 고른 책'];
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [{ bookTitle: votedBook }, { bookTitle: otherBook }],
  });
  await updateMyBallotByApi(apiPage, leader, clubId, voteId, otherBook);

  await loginAs(page, member);
  await openVote(page, clubId, voteId, voteQuestion);
  const [votedRow, otherRow] = [candidateRow(page, votedBook), candidateRow(page, otherBook)];
  await updateBallotThroughScreen(page, votedBook);
  await expectBallotCount(votedRow, 1, 50);
  await expectBallotCount(otherRow, 1, 50);

  await submitAndExpectOk(page, votedButton(votedRow), 'DELETE', (path) => BALLOT_PATH_PATTERN.test(path));
  await expect(visibleText(page, TEXT.BALLOT_DELETED)).toBeVisible();
  await expect(ballotUpdateButton(votedRow)).toBeVisible();
  await expect(votedButton(votedRow)).toHaveCount(0);
  for (const row of [votedRow, otherRow]) await expectBallotCountHidden(row);
  await expect(mainOf(page)).toContainText(TEXT.VOTER_COUNT(2, 1));
});

test('아무도 투표하지 않은 투표는 안내만 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const voteQuestion = '아무도 고르지 않은 질문';
  const bookTitle = '표가 없는 책';
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, { voteQuestion, candidateList: [{ bookTitle }] });
  await closeVoteByApi(apiPage, leader, clubId, voteId);

  await openVote(page, clubId, voteId, voteQuestion);
  await expect(visibleText(mainOf(page), TEXT.CLOSED)).toBeVisible();
  await expect(visibleText(mainOf(page), TEXT.NO_BALLOT)).toBeVisible();
  await expectBallotCount(candidateRow(page, bookTitle), 0, 0);
  await expect(mainOf(page).getByText(TEXT.TOP_BOOK)).toHaveCount(0);
  await expect(meetingRegisterWithBook(page)).toHaveCount(0);
});

test('투표가 여럿이면 모두 보기로 목록을 연다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const section = openVoteSection(page);
  const allVotes = section.getByRole('link').filter({ hasText: TEXT.ALL_VOTES });

  await openClubHome(page, clubId);
  await expect(section).toHaveCount(0);

  await registerVoteByApi(apiPage, leader, clubId, { voteQuestion: '나중에 마감되는 질문', deadlineDays: 5 });
  await openClubHome(page, clubId);
  await expect(visibleText(section, /^나중에 마감되는 질문/)).toBeVisible();
  await expect(allVotes).toHaveCount(0);

  await registerVoteByApi(apiPage, leader, clubId, { voteQuestion: '먼저 마감되는 질문', deadlineDays: 2 });
  await openClubHome(page, clubId);
  await expect(section.getByRole('heading', { level: 2 })).toHaveText(TEXT.OPEN_VOTE_SECTION_TITLE(2));
  await expect(visibleText(section, /^먼저 마감되는 질문/)).toBeVisible();
  await expect(section.getByText(/나중에 마감되는 질문/)).toHaveCount(0);
  await allVotes.click();
  await expect(page).toHaveURL((url) => url.pathname === VOTE_ROUTE.VOTES(clubId));
  await expect(voteRows(page, clubId)).toHaveText([/먼저 마감되는 질문/, /나중에 마감되는 질문/]);
});

test('여러 개 고르기 투표에서는 표가 더해진다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const voteQuestion = '여러 개 고를 질문';
  const bookTitleList = ['함께 고를 첫 책', '함께 고를 둘째 책'];
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: bookTitleList.map((bookTitle) => ({ bookTitle })),
    multipleBallotEnabled: true,
  });

  await openVote(page, clubId, voteId, voteQuestion);
  await expect(visibleText(mainOf(page), TEXT.MULTIPLE_BALLOT_GUIDE)).toBeVisible();
  for (const bookTitle of bookTitleList) await updateBallotThroughScreen(page, bookTitle);
  for (const bookTitle of bookTitleList) {
    await expect(votedButton(candidateRow(page, bookTitle))).toBeVisible();
    await expectBallotCount(candidateRow(page, bookTitle), 1, 100);
  }
  await expect(mainOf(page)).toContainText(TEXT.VOTER_COUNT(1, 1));
});

test('마감 뒤에는 모두가 표 수를 본다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [topVoter, otherVoter, nonVoter] = await joinMembersByApi(club, testInfo, [HANEUL, BADA, GUREUM]);
  const voteQuestion = '마감 뒤에 볼 질문';
  const [topBook, otherBook, emptyBook] = ['두 표를 받은 책', '한 표를 받은 책', '표를 못 받은 책'];
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, {
    voteQuestion,
    candidateList: [emptyBook, otherBook, topBook].map((bookTitle) => ({ bookTitle })),
  });
  for (const [voter, bookTitle] of [
    [leader, topBook],
    [topVoter, topBook],
    [otherVoter, otherBook],
  ] as const) {
    await updateMyBallotByApi(apiPage, voter, clubId, voteId, bookTitle);
  }
  const nonVoterPage = await openOtherPage();
  await loginAs(nonVoterPage, nonVoter);
  await openVote(nonVoterPage, clubId, voteId, voteQuestion);
  await expect(ballotUpdateButton(candidateRow(nonVoterPage, topBook))).toBeVisible();
  await expectBallotCountHidden(candidateRow(nonVoterPage, topBook));

  await closeVoteByApi(apiPage, leader, clubId, voteId);
  await loginAs(page, otherVoter);
  for (const memberPage of [nonVoterPage, page]) {
    await openVote(memberPage, clubId, voteId, voteQuestion);
    await expect(visibleText(mainOf(memberPage), TEXT.CLOSED)).toBeVisible();
    const [topRow, otherRow, emptyRow] = [topBook, otherBook, emptyBook].map((bookTitle) =>
      candidateRow(memberPage, bookTitle)
    );
    await expectBallotCount(topRow, 2, 67);
    await expectBallotCount(otherRow, 1, 33);
    await expectBallotCount(emptyRow, 0, 0);
    const [topColor, otherColor, emptyColor] = [
      await readRowColor(topRow),
      await readRowColor(otherRow),
      await readRowColor(emptyRow),
    ];
    expect(topColor, '가장 많이 받은 줄만 바탕이 다르다').not.toBe(otherColor);
    expect(otherColor, '내가 투표한 줄은 강조하지 않는다').toBe(emptyColor);
    await expect(candidateRows(memberPage).getByRole('button')).toHaveCount(0);
  }

  await expect(visibleText(candidateRow(page, otherBook), TEXT.VOTED)).toBeVisible();
  await expect(visibleText(candidateRows(page), TEXT.VOTED)).toHaveCount(1);
  await expect(visibleText(candidateRows(nonVoterPage), TEXT.VOTED)).toHaveCount(0);
});

test('응답이 끊겨도 투표가 두 번 열리지 않는다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo);
  const voteQuestion = '한 번만 열릴 질문';
  await openVoteRegisterDialog(page, clubId);
  await voteDialog.question(page).fill(voteQuestion);

  // 응답을 잃는 상황은 실서버로 만들 수 없다. 서버에는 실제로 보내 투표를 열게 하고 브라우저에는 첫 응답을 주지 않는다
  const requestBodyList: unknown[] = [];
  let firstStatus: number | null = null;
  await page.route(
    (url) => url.pathname === VOTE_API_PATH.VOTES(clubId),
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      requestBodyList.push(route.request().postDataJSON());
      if (requestBodyList.length > 1) return route.fallback();
      firstStatus = (await route.fetch()).status();
      await route.abort('failed');
    }
  );
  await voteDialog.submit(page).click();
  await expect.poll(() => firstStatus, { message: '첫 요청은 서버가 실제로 처리했다' }).toBe(200);
  await expect(visibleText(page, TEXT.UNKNOWN_RESULT)).toBeVisible();
  await expect(voteDialog.question(page)).toHaveValue(voteQuestion);
  await expect(voteDialog.question(page)).toBeDisabled();

  const retried = page.waitForResponse((response) => isPost(response, VOTE_API_PATH.VOTES(clubId)));
  await page.getByRole('button', { name: TEXT.RETRY, exact: true }).click();
  expect((await retried).status(), '다시 보낸 투표 열기 응답').toBe(200);
  await expect(visibleText(page, TEXT.VOTE_REGISTERED)).toBeVisible();
  await expect(voteHeading(page, voteQuestion)).toBeVisible();
  expect(requestBodyList).toHaveLength(2);
  expect(requestBodyList[0]).toMatchObject({ voteQuestion, voteRegisterReqId: expect.any(String) });
  expect(requestBodyList[1], '같은 요청 번호와 같은 본문으로 다시 보낸다').toEqual(requestBodyList[0]);
  await openVotes(page, clubId);
  await expect(chip(page, TEXT.OPEN_CHIP(1))).toBeVisible();
  await expect(voteRows(page, clubId)).toHaveCount(1);
});

test('끝난 모임의 투표는 읽기만 한다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const voteQuestion = '끝난 모임에 남은 질문';
  const bookTitle = '끝난 모임에 남은 책';
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, { voteQuestion, candidateList: [{ bookTitle }] });
  await updateMyBallotByApi(apiPage, leader, clubId, voteId, bookTitle);
  const writeButtonList = [TEXT.VOTE_CLOSE, TEXT.CANDIDATE_REGISTER].map((name) => buttonOf(mainOf(page), name));

  await openVotes(page, clubId);
  await expect(buttonOf(mainOf(page), TEXT.VOTE_REGISTER)).toBeVisible();
  await openVote(page, clubId, voteId, voteQuestion);
  for (const button of writeButtonList) await expect(button).toBeVisible();

  await closeClubByApi(apiPage, leader, clubId);
  await openVotes(page, clubId);
  await chip(page, TEXT.CLOSED_CHIP(1)).click();
  await expect(voteRow(page, clubId, voteQuestion)).toBeVisible();
  await expect(buttonOf(mainOf(page), TEXT.VOTE_REGISTER)).toHaveCount(0);
  await openVote(page, clubId, voteId, voteQuestion);
  await expect(resultText(page, TEXT.TOP_BOOK)).toContainText(
    `${TEXT.BALLOT_COUNT(1)} · ${TEXT.RECOMMENDED(LEADER_NICKNAME)}`,
    { useInnerText: true }
  );
  await expect(mainOf(page).getByText(TEXT.MEETING_REGISTER_GUIDE)).toHaveCount(0);
  await expect(meetingRegisterWithBook(page)).toHaveCount(0);
  for (const button of writeButtonList) await expect(button).toHaveCount(0);
});

test('준비 중 회차가 있으면 그 회차에 책을 넣는다', async ({ page, openOtherPage }) => {
  test.skip(!isClubServiceConfigured(), CLUB_SERVICE_SKIP_REASON);
  const { leader, clubId, meetingId: startedMeetingId, startDtm } = startedClub;
  test.setTimeout(TEST_TIMEOUT_MS + getRemainingMs(startDtm));
  const apiPage = await openOtherPage();
  await waitForMeetingStat(apiPage, leader, clubId, startedMeetingId, { meetingStat: 'RECORD_OPEN', dtm: startDtm });
  await prepareMeetingsByApi();
  const { list } = await requestByApi<{ list: { meetingId: number; meetingStat: string }[] }>(
    apiPage,
    leader,
    'GET',
    `${API_PATH.MEETINGS(clubId)}?meetingPeriod=UPCOMING&page=1`
  );
  expect(list, '준비 중 회차 하나만 예정돼 있다').toMatchObject([{ meetingStat: 'PREPARING' }]);
  const [{ meetingId }] = list;

  const voteQuestion = '준비 중 회차에 넣을 책은?';
  const topBook = { bookTitle: '준비 중 회차에 넣을 책', bookAuthor: '뽑힌 저자' };
  const { voteId } = await registerVoteByApi(apiPage, leader, clubId, { voteQuestion, candidateList: [topBook] });
  await updateMyBallotByApi(apiPage, leader, clubId, voteId, topBook.bookTitle);
  await closeVoteByApi(apiPage, leader, clubId, voteId);

  await loginAs(page, leader);
  await openVote(page, clubId, voteId, voteQuestion);
  await meetingRegisterWithBook(page).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING_UPDATE(clubId, meetingId));
  await expect(
    mainOf(page).getByRole('heading', { name: TEXT.MEETING_OPEN_RSVP_TITLE(2), exact: true })
  ).toBeVisible();
  await expectVotedBook(page, voteQuestion, topBook);

  await submitAndExpectOk(
    page,
    buttonOf(mainOf(page), TEXT.MEETING_RSVP_OPEN),
    'POST',
    (path) => path === API_PATH.MEETING_RSVP_OPEN(clubId, meetingId)
  );
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETING(clubId, meetingId));
  await expect(mainOf(page).getByRole('heading', { name: topBook.bookTitle, level: 2, exact: true })).toBeVisible();
});
