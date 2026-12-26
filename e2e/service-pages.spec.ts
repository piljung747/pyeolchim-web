import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import {
  expectLoggedIn,
  logoutThroughScreen,
  openLoginThroughHeader,
  submitLogin,
  submitLogout,
  type E2eAccount,
} from './helpers/account';
import { markPartUnjudged } from './helpers/annotation';
import { recordApiPaths } from './helpers/api-request';
import { BACKEND_SKIP_REASON, isBackendLive, replaceGetData, type ApiResponse } from './helpers/backend';
import { loginAs, requestByApi, signupClubTestAccountThroughScreen } from './helpers/club';
import { signupClubTestAccountsByApi } from './helpers/club-member';
import { expectSameDocument, markDocument } from './helpers/document';
import { expectHome, expectServiceIntroduction } from './helpers/first-screen';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { toDtText } from './helpers/meeting';
import {
  expandRow,
  expandableRow,
  expandableRows,
  loadFailedMessage,
  loadRetryButton,
  mainOf,
  readRowContent,
  sideMenu,
  toDtTextWithYear,
  toRowTextPattern,
} from './helpers/service-page';

const API_PATH = {
  SERVICE_NOTICES: '/v1/service-notices',
  IMPORTANT_SERVICE_NOTICE: '/v1/service-notices/important',
  TERMS_VERSIONS: '/v1/terms-versions',
  TERMS_VERSION: (termsVersionId: number) => `/v1/terms-versions/${termsVersionId}`,
  INQUIRIES: '/v1/inquiries',
} as const;

const ROUTE = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  SEARCH: '/search',
  CLUB_REGISTER: '/clubs/new',
  TERMS: '/terms',
  SERVICE_NOTICES: '/service-notices',
  INQUIRIES: '/inquiries',
  TEAM: '/team',
} as const;

const TEXT = {
  LOGO: '펼침',
  SEARCH: '찾기',
  LOGIN: '로그인',

  TITLE: '같이 읽을 사람, 여기서 만나요',
  DESCRIPTION: '정기 독서모임도, 한 번 모임도. 회차마다 발제와 후기가 책장에 쌓여요.',
  CLUB_SEARCH: '모임 찾기',
  CLUB_REGISTER: '모임 만들기',
  EXAMPLE_CLUB: '이번 주 모집 중인 모임',
  MORE: '더 보기',
  USAGE: '이렇게 써요',
  FAQ: '자주 묻는 질문',

  TERMS_TITLE: '약관·정책',
  TERMS_OF_SERVICE: '이용약관',
  PRIVACY_POLICY: '개인정보 처리방침',
  EFFECTIVE_DT: (effectiveDt: string) => `시행일 ${toEffectiveDtText(effectiveDt)}`,
  PAST_VERSIONS: '지난 버전 보기',
  SCHEDULED: (effectiveDt: string) => `${toEffectiveDtText(effectiveDt)}부터 바뀌어요`,
  SCHEDULED_VIEW: '바뀌는 내용 보기',
  CHANGE_SUMMARY: '변경 요약',
  OPEN_SOURCE_LICENSE: '오픈소스 라이선스',
  VIEW_AGREEMENT: '보기',

  SERVICE_NOTICES_TITLE: '서비스 공지',
  SERVICE_NOTICES_EMPTY: '공지가 없어요',
  PAGINATION: '쪽 번호',
  PAGE: (page: number) => `${page}쪽`,
  BANNER_DETAIL: '자세히',
  BANNER_CLOSE: '공지 닫기',

  INQUIRIES: '문의',
  INQUIRY_REGISTER: '새 문의',
  REPLY_EMAIL: '답변 받을 이메일',
  INQUIRIES_EMPTY: '아직 문의한 내역이 없어요',

  TEAM: '팀 소개',
  TEAM_NAME: 'aisk team',
  SLOGAN: 'AI told me to. I just hit Enter.',
  TEAM_DESCRIPTION: '독서모임 운영 서비스 펼침을 만든 팀이에요',
  VERSION: '펼침 v0.3',
} as const;

const EXAMPLE_CLUB_LIST = [
  {
    clubName: '토요 아침 고전 읽기',
    clubTypeText: '정기',
    bookTitle: '데미안',
    scheduleRegionText: '매주 토요일 오전 9:00 · 마포구',
    memberCountText: '6/10명',
    imageName: 'thumbnail-01.png',
  },
  {
    clubName: '한 권 끝장 토론: 소년이 온다',
    clubTypeText: '한 번',
    bookTitle: '소년이 온다',
    scheduleRegionText: '토요일 오후 3:00 · 온라인',
    memberCountText: '4/8명',
    imageName: 'thumbnail-02.png',
  },
  {
    clubName: '퇴근 후 SF 읽기',
    clubTypeText: '정기',
    bookTitle: '프로젝트 헤일메리',
    scheduleRegionText: '격주 목요일 오후 8:00 · 성동구',
    memberCountText: '9/12명',
    imageName: 'thumbnail-06.png',
  },
  {
    clubName: '연말 시집 한 권',
    clubTypeText: '한 번',
    bookTitle: '입 속의 검은 잎',
    scheduleRegionText: '수요일 오후 7:30 · 종로구',
    memberCountText: '3/6명',
    imageName: 'thumbnail-07.png',
  },
] as const;

const USAGE_STEP_LIST = [
  { title: '1. 모임 찾기', description: '지역·요일·읽는 책으로 골라요' },
  { title: '2. 신청하고 참석 응답', description: '승인되면 회차에 응답해요' },
  { title: '3. 발제와 후기', description: '모임이 끝나면 책장에 쌓여요' },
] as const;

const FAQ_LIST = [
  { question: '돈이 드나요?', answer: '펼침은 무료예요. 회비는 모임마다 달라요. 모임장에게 물어보세요.' },
  {
    question: '지인끼리만 쓰고 싶어요',
    answer: '비공개 모임으로 만들면 찾기에 나오지 않고 초대 링크·코드로만 들어와요.',
  },
  {
    question: '단톡방을 없애야 하나요?',
    answer: '아니요. 모임 채팅을 끄면 지금처럼 단톡방에서 이야기하고, 일정과 기록은 여기서 해요.',
  },
  {
    question: '처음 보는 사람과 만나도 괜찮을까요?',
    answer: '장소는 승인된 모임원에게만 보이고, 불편한 모임이나 사람은 신고할 수 있어요.',
  },
] as const;

const SIGNUP_AGREEMENT_LIST = [
  { label: '[필수] 만 14세 이상이에요', termsType: 'TERMS_OF_SERVICE', tabName: TEXT.TERMS_OF_SERVICE },
  { label: '[필수] 이용약관', termsType: 'TERMS_OF_SERVICE', tabName: TEXT.TERMS_OF_SERVICE },
  { label: '[필수] 개인정보 수집·이용', termsType: 'PRIVACY_POLICY', tabName: TEXT.PRIVACY_POLICY },
] as const;

// 아래 값은 club-service 의 local 시드(db/data.sql)다
const SEED_TERMS = {
  CURRENT_EFFECTIVE_DT: '2026-10-01',
  CURRENT_LAST_ARTICLE: '제3조 (약관의 효력과 변경)',
  PRIVACY_FIRST_ARTICLE: '제1조 (수집하는 개인정보)',
  PAST_EFFECTIVE_DT: '2026-07-01',
  PAST_TEXT: '이 글은 지난 버전을 보는 로컬 시험용 약관입니다.',
  SCHEDULED_CHANGE_SUMMARY: '제4조 (문의)를 새로 넣었습니다. (로컬 시험용)',
  SCHEDULED_NEW_ARTICLE: '제4조 (문의)',
} as const;

const SEED_SERVICE_NOTICE_LIST = [
  { typeText: '안내', title: '연말연시 문의 답변 안내', publishDt: '2026-12-21' },
  { typeText: '업데이트', title: '독서 통계가 새로 생겼어요', publishDt: '2026-12-18' },
  { typeText: '안내', title: '모임 소개를 쓸 때 지켜 주세요', publishDt: '2026-12-14', editDt: '2026-12-15' },
  { typeText: '업데이트', title: '모임 채팅을 켤 수 있어요', publishDt: '2026-12-10' },
  { typeText: '약관', title: '이용약관이 바뀔 예정이에요', publishDt: '2026-12-07' },
  { typeText: '안내', title: '독서모임을 처음 여는 분께', publishDt: '2026-12-03' },
  { typeText: '업데이트', title: '사진첩에 사진을 올릴 수 있어요', publishDt: '2026-11-26' },
  { typeText: '안내', title: '알림 메일을 받지 못했다면', publishDt: '2026-11-19' },
  { typeText: '업데이트', title: '투표로 다음 책을 정해 보세요', publishDt: '2026-11-12' },
  { typeText: '점검', title: '11월 정기 점검을 마쳤어요', publishDt: '2026-11-05' },
  { typeText: '점검', title: '11월 5일 새벽 정기 점검 안내', publishDt: '2026-11-02' },
  { typeText: '안내', title: '펼침을 시작합니다', publishDt: '2026-10-05' },
] as const;

const SEED_MARKED_SERVICE_NOTICE = {
  TITLE: '독서 통계가 새로 생겼어요',
  TEXT: '내 기록에서 한 해 동안 읽은 책과 참석한 회차를 볼 수 있어요.\n자세한 내용은 펼침 도움말에서 확인해 주세요.',
  BOLD: '한 해 동안 읽은 책',
  LINK: '펼침 도움말',
  LINK_URI: 'https://example.com/help/reading-statistics',
} as const;

const SEED_IMPORTANT_SERVICE_NOTICE = {
  TYPE: '점검',
  TITLE: '11월 5일 새벽 정기 점검 안내',
  TEXT: '11월 5일 새벽 2시부터 6시까지 서비스를 쓸 수 없어요.',
  PAGE: 2,
  EARLIER_TITLE: '펼침을 시작합니다',
} as const;

const SERVICE_NOTICE_PAGE_SIZE = 10;
const REPRESENTATIVE_IMAGE_SIZE_PX = 56;
const ARTICLE_TITLE_PATTERN = /^제\d+조/;
const TEST_TIMEOUT_MS = 180_000;
const NO_NAVIGATION_WAIT_DURATION_MS = 2_000;
const MAX_REFETCH_FAILED_WAIT_DURATION_MS = 20_000;

interface TermsVersionItem {
  termsVersionId: number;
  effectiveDt: string;
  termsVersionStat: 'SCHEDULED' | 'CURRENT' | 'PAST';
}

interface TermsVersion extends TermsVersionItem {
  changeSummary: string | null;
  termsText: string;
}

interface TermsVersionListData {
  currentTermsVersion: TermsVersion;
  termsVersionList: TermsVersionItem[];
}

interface ServiceNoticeListData {
  list: { serviceNoticeId: number; serviceNoticeTitle: string; serviceNoticeText: string }[];
  pagination: { page: number; perPage: number; total: number; totalPage: number };
}

interface ImportantServiceNoticeData {
  importantServiceNotice: { serviceNoticeId: number; serviceNoticeTitle: string } | null;
}

function toEffectiveDtText(dt: string): string {
  return `${dt.slice(0, 4)}년 ${toDtText(dt)}`;
}

const isAt = (path: string) => (url: URL) => `${url.pathname}${url.search}` === path;

const bannerLink = (page: Page, name: string): Locator =>
  page.getByRole('banner').getByRole('link', { name, exact: true });

const mainLink = (page: Page, name: string): Locator => mainOf(page).getByRole('link', { name, exact: true });

const mainButton = (page: Page, name: string): Locator => mainOf(page).getByRole('button', { name, exact: true });

const mainHeading = (page: Page, name: string, level: number): Locator =>
  mainOf(page).getByRole('heading', { name, level, exact: true });

const exampleCards = (page: Page): Locator => mainOf(page).getByRole('link').filter({ hasText: /\d+\/\d+명/ });

const exampleCard = (page: Page, clubName: string): Locator => exampleCards(page).filter({ hasText: clubName });

const termsTab = (page: Page, name: string): Locator => mainOf(page).getByRole('tab', { name, exact: true });

const versionSelect = (page: Page): Locator => mainOf(page).getByRole('combobox');

const pagination = (page: Page): Locator =>
  mainOf(page).getByRole('navigation', { name: TEXT.PAGINATION, exact: true });

const pageButton = (page: Page, pageNo: number): Locator =>
  pagination(page).getByRole('button', { name: TEXT.PAGE(pageNo), exact: true });

const serviceNoticeBanner = (page: Page): Locator =>
  page.getByRole('region').filter({ has: page.getByRole('button', { name: TEXT.BANNER_CLOSE, exact: true }) });

function getAccountPartSkipReason(): string | null {
  if (!isBackendLive()) return BACKEND_SKIP_REASON;
  if (!isMailpitConfigured()) return MAILPIT_SKIP_REASON;
  return null;
}

function skipWithoutAccount(): void {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(TEST_TIMEOUT_MS);
}

function waitForGet(
  page: Page,
  path: string,
  isMatched: (query: URLSearchParams) => boolean = () => true
): Promise<Response> {
  return page.waitForResponse((response) => {
    const { pathname, searchParams } = new URL(response.url());
    return response.request().method() === 'GET' && pathname === path && isMatched(searchParams);
  });
}

async function readData<T>(received: Promise<Response>): Promise<T> {
  const response = await received;
  expect(response.status(), `${new URL(response.url()).pathname} 응답`).toBe(200);
  return ((await response.json()) as ApiResponse<T>).data;
}

async function openServiceIntroduction(page: Page): Promise<void> {
  await page.goto(ROUTE.HOME);
  await waitForHydration(page);
  await expectServiceIntroduction(page);
}

// 요청이 없다는 단언은 기록이 실제로 요청을 잡을 때만 뜻이 있다. 받아 둔 조회는 30초 안에 다시 나가지 않아 앞에서 열지 않은 화면을 연다
async function expectApiRecordedAtServiceNotices(page: Page, apiPathList: string[]): Promise<void> {
  await page.getByRole('contentinfo').getByRole('link', { name: TEXT.SERVICE_NOTICES_TITLE, exact: true }).click();
  await expect(page).toHaveURL(isAt(ROUTE.SERVICE_NOTICES));
  await expect
    .poll(() => apiPathList, { message: '기록이 서비스 공지의 요청을 잡는다' })
    .toContain(API_PATH.SERVICE_NOTICES);
}

function recordDocumentPaths(page: Page): string[] {
  const documentPathList: string[] = [];
  page.on('request', (request) => {
    if (!request.isNavigationRequest() || request.frame() !== page.mainFrame()) return;
    documentPathList.push(new URL(request.url()).pathname);
  });
  return documentPathList;
}

async function expectDocumentRecordedOnReload(page: Page, documentPathList: string[]): Promise<void> {
  await page.reload();
  expect(documentPathList, '기록이 새로고침의 문서 요청을 잡는다').toEqual([new URL(page.url()).pathname]);
}

async function loginInOtherTab(page: Page, account: E2eAccount): Promise<void> {
  const otherTab = await page.context().newPage();
  await otherTab.goto(ROUTE.LOGIN);
  await waitForHydration(otherTab);
  expect((await submitLogin(otherTab, account)).status(), '다른 탭의 로그인 응답').toBe(200);
  await expectLoggedIn(otherTab, account.nickname);
  await otherTab.close();
}

async function expectSearchScreen(page: Page): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.SEARCH);
  await expect(mainHeading(page, TEXT.SEARCH, 1)).toBeVisible();
}

async function readNaturalWidth(image: Locator): Promise<number> {
  return image.evaluate((element) => (element as HTMLImageElement).naturalWidth);
}

async function expectRepresentativeImage(card: Locator, imageName: string): Promise<void> {
  await card.scrollIntoViewIfNeeded();
  const image = card.locator('img');
  await expect(image).toHaveCount(1);
  expect(decodeURIComponent((await image.getAttribute('src')) ?? ''), '대표 이미지').toContain(imageName);
  await expect.poll(() => readNaturalWidth(image), { message: `${imageName} 이 그려진다` }).toBeGreaterThan(0);
}

// 책의 빈 표지도 같은 회색이라 크기로 대표 이미지 칸을 가른다
function readImageBoxColors(card: Locator): Promise<{ mutedColor: string; boxColorList: string[] }> {
  return card.evaluate((element, sizePx) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--color-bg-muted)';
    element.append(probe);
    const mutedColor = window.getComputedStyle(probe).backgroundColor;
    probe.remove();
    const boxColorList = [...element.querySelectorAll('div')]
      .filter((box) => box.offsetWidth === sizePx && box.offsetHeight === sizePx && box.childElementCount === 0)
      .map((box) => window.getComputedStyle(box).backgroundColor);
    return { mutedColor, boxColorList };
  }, REPRESENTATIVE_IMAGE_SIZE_PX);
}

async function expectExampleCardText(card: Locator, exampleClub: (typeof EXAMPLE_CLUB_LIST)[number]): Promise<void> {
  const { clubName, clubTypeText, bookTitle, scheduleRegionText, memberCountText } = exampleClub;
  for (const text of [clubTypeText, '모집 중', clubName, bookTitle, scheduleRegionText, memberCountText]) {
    await expect(visibleText(card, text), `${clubName} 카드의 '${text}'`).toBeVisible();
  }
}

async function openTerms(page: Page): Promise<TermsVersionListData> {
  const received = waitForGet(page, API_PATH.TERMS_VERSIONS);
  await page.goto(ROUTE.TERMS);
  await waitForHydration(page);
  const data = await readData<TermsVersionListData>(received);
  await expect(mainHeading(page, TEXT.TERMS_TITLE, 1)).toBeVisible();
  return data;
}

async function openPrivacyPolicyTab(page: Page): Promise<TermsVersionListData> {
  const received = waitForGet(page, API_PATH.TERMS_VERSIONS, (query) => query.get('termsType') === 'PRIVACY_POLICY');
  await termsTab(page, TEXT.PRIVACY_POLICY).click();
  return readData<TermsVersionListData>(received);
}

async function expectTermsText(page: Page, termsText: string): Promise<void> {
  const lineList = termsText.split(/\r?\n/).filter((line) => line.trim() !== '');
  expect(lineList.filter((line) => ARTICLE_TITLE_PATTERN.test(line)).length, '조가 있는 글이다').toBeGreaterThan(0);
  const termsPanel = mainOf(page).getByRole('tabpanel');
  for (const line of lineList) {
    if (ARTICLE_TITLE_PATTERN.test(line)) await expect(mainHeading(page, line, 2)).toBeVisible();
    else await expect(termsPanel).toContainText(line);
  }
}

async function expectSideMenuAfterLogin(
  openOtherPage: () => Promise<Page>,
  testInfo: TestInfo,
  path: string,
  menuName: string
): Promise<void> {
  const missing = getAccountPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 로그인한 화면의 왼쪽 메뉴 미판정`);
  const memberPage = await openOtherPage();
  await signupClubTestAccountThroughScreen(memberPage, testInfo);
  await memberPage.goto(path);
  await expectLoggedIn(memberPage);
  await expect(sideMenu(memberPage)).toBeVisible();
  await expect(sideMenu(memberPage).getByRole('link', { name: menuName, exact: true })).toHaveAttribute(
    'aria-current',
    'page'
  );
}

async function openServiceNotices(page: Page): Promise<void> {
  await page.goto(ROUTE.SERVICE_NOTICES);
  await waitForHydration(page);
  await expect(mainHeading(page, TEXT.SERVICE_NOTICES_TITLE, 1)).toBeVisible();
}

function toServiceNoticeRowPattern(serviceNotice: {
  typeText: string;
  title: string;
  publishDt: string;
  editDt?: string;
}): RegExp {
  const { typeText, title, publishDt, editDt } = serviceNotice;
  const editText = editDt === undefined ? [] : ['·', `수정됨 ${toDtTextWithYear(editDt)}`];
  return toRowTextPattern([typeText, title, toDtTextWithYear(publishDt), ...editText]);
}

async function waitForNextFrame(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(resolve)), 0);
      })
  );
}

async function openHomeAndReadImportantServiceNotice(
  page: Page
): Promise<ImportantServiceNoticeData['importantServiceNotice']> {
  // 떠나는 홈이 막 보낸 조회를 잡으면 본문이 버려진 뒤다. 새 문서로 바뀐 뒤부터 기다린다
  await page.goto(ROUTE.HOME, { waitUntil: 'commit' });
  const { importantServiceNotice } = await readData<ImportantServiceNoticeData>(
    waitForGet(page, API_PATH.IMPORTANT_SERVICE_NOTICE)
  );
  await expectHome(page);
  await waitForHydration(page);
  // 응답이 오고 한 프레임이 더 지나야 띠가 없다는 단언이 '아직 그리지 않았다' 와 갈린다
  await waitForNextFrame(page);
  return importantServiceNotice;
}

// 연결이 돌아오면 화면이 조회를 모두 다시 받아, 4분인 다시 받기 주기를 기다리지 않는다
async function refetchByReconnect(page: Page): Promise<void> {
  await page.context().setOffline(true);
  await page.context().setOffline(false);
}

test('서비스 소개 첫 화면에 문구와 두 버튼이 보인다', async ({ page }) => {
  await openServiceIntroduction(page);
  for (const element of [
    mainHeading(page, TEXT.TITLE, 1),
    visibleText(mainOf(page), TEXT.DESCRIPTION),
    mainLink(page, TEXT.CLUB_SEARCH),
    mainLink(page, TEXT.CLUB_REGISTER),
  ]) {
    await expect(element).toBeInViewport({ ratio: 1 });
  }

  for (const name of [TEXT.LOGO, TEXT.SEARCH, TEXT.LOGIN]) await expect(bannerLink(page, name)).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link')).toHaveCount(3);
  await expect(page.getByRole('banner').getByRole('button').filter({ visible: true })).toHaveCount(0);
});

test('예시 카드 4장은 서버를 부르지 않고 늘 같다', async ({ page }) => {
  const apiPathList = recordApiPaths(page);
  const readCards = async (): Promise<string[]> => {
    await openServiceIntroduction(page);
    await expect(mainHeading(page, TEXT.EXAMPLE_CLUB, 2)).toBeVisible();
    await expect(exampleCards(page)).toHaveCount(EXAMPLE_CLUB_LIST.length);
    for (const [index, exampleClub] of EXAMPLE_CLUB_LIST.entries()) {
      const card = exampleCards(page).nth(index);
      await expectExampleCardText(card, exampleClub);
      await expect(card, '날짜를 적지 않는다').not.toContainText(/\d+월 ?\d+일/);
      await expectRepresentativeImage(card, exampleClub.imageName);
    }
    await page.waitForLoadState('networkidle');
    return exampleCards(page).allInnerTexts();
  };

  const firstCardTextList = await readCards();
  expect(await readCards(), '다시 열어도 같다').toEqual(firstCardTextList);
  expect(apiPathList, '서비스 소개는 서버를 부르지 않는다').toEqual([]);
  await expectApiRecordedAtServiceNotices(page, apiPathList);
});

test('서비스 소개에서 찾기로 간다', async ({ page }) => {
  await openServiceIntroduction(page);
  await expect(exampleCards(page)).toHaveCount(EXAMPLE_CLUB_LIST.length);
  for (const card of await exampleCards(page).all()) await expect(card).toHaveAttribute('href', ROUTE.SEARCH);

  for (const link of [
    mainLink(page, TEXT.CLUB_SEARCH),
    mainLink(page, TEXT.MORE),
    exampleCard(page, EXAMPLE_CLUB_LIST[0].clubName),
  ]) {
    await openServiceIntroduction(page);
    await link.click();
    await expectSearchScreen(page);
  }
});

test('비로그인 모임 만들기는 로그인 뒤 이어진다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  // 주소를 바로 열면 로그인으로 보낸 결과가 라우터 캐시에 남지 않아, 버튼을 눌러야 로그인 뒤에 멈추는 결함이 드러난다
  await openServiceIntroduction(page);
  await markDocument(page);
  await mainLink(page, TEXT.CLUB_REGISTER).click();
  await expect(page).toHaveURL(
    (url) => url.pathname === ROUTE.LOGIN && url.searchParams.get('returnTo') === ROUTE.CLUB_REGISTER
  );
  await expect(mainHeading(page, TEXT.LOGIN, 1)).toBeVisible();

  const missing = getAccountPartSkipReason();
  if (missing !== null) return markPartUnjudged(testInfo, `${missing} — 로그인 뒤 구간 미판정`);
  const { account } = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);
  expect((await submitLogin(page, account)).status(), '로그인 응답').toBe(200);
  await expect(page).toHaveURL(isAt(ROUTE.CLUB_REGISTER));
  await expect(mainHeading(page, TEXT.CLUB_REGISTER, 1)).toBeVisible();
  await expectLoggedIn(page, account.nickname);
  await expectSameDocument(page);
});

test('자주 묻는 질문을 펼쳐 본다', async ({ page }) => {
  await openServiceIntroduction(page);
  const usageSteps = mainOf(page).locator('ol').getByRole('listitem');
  await expect(usageSteps).toHaveText(
    USAGE_STEP_LIST.map(({ title, description }) => toRowTextPattern([title, description]))
  );

  const faqSection = page.getByRole('region', { name: TEXT.FAQ, exact: true });
  await expect(faqSection.getByRole('button')).toHaveText(FAQ_LIST.map(({ question }) => question));
  for (const [index, { question, answer }] of FAQ_LIST.entries()) {
    const button = faqSection.getByRole('button', { name: question, exact: true });
    if (index > 0) {
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(faqSection.getByText(answer, { exact: true })).toHaveCount(0);
      await button.click();
    }
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(faqSection.getByText(answer, { exact: true })).toBeVisible();
  }
  const [firstFaq] = FAQ_LIST;
  await faqSection.getByRole('button', { name: firstFaq.question, exact: true }).click();
  await expect(faqSection.getByText(firstFaq.answer, { exact: true })).toHaveCount(0);
});

test('로그인 상태면 서비스 소개 대신 홈이 열린다', async ({ page }, testInfo) => {
  skipWithoutAccount();
  const { account } = await signupClubTestAccountThroughScreen(page, testInfo);

  await page.goto(ROUTE.HOME);
  await expectHome(page);
  await expectLoggedIn(page, account.nickname);
  await expect(mainHeading(page, TEXT.TITLE, 1)).toBeVisible();
  await expect(mainHeading(page, TEXT.USAGE, 2)).toHaveCount(0);
  await expect(exampleCard(page, EXAMPLE_CLUB_LIST[0].clubName)).toHaveCount(0);
});

test('다른 탭에서 로그인한 뒤 헤더의 로그인을 누르면 홈이 열린다', async ({ page, openOtherPage }, testInfo) => {
  skipWithoutAccount();
  const { account } = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);
  await openServiceIntroduction(page);
  await loginInOtherTab(page, account);

  const documentPathList = recordDocumentPaths(page);
  await bannerLink(page, TEXT.LOGIN).click();
  await expectHome(page);
  await expectLoggedIn(page, account.nickname);
  await page.waitForTimeout(NO_NAVIGATION_WAIT_DURATION_MS);
  expect(documentPathList, '되돌려졌을 때 문서를 한 번만 연다').toEqual([ROUTE.LOGIN, ROUTE.HOME]);
});

test('로그인한 채 헤더의 로그인을 누른 뒤에도 로그아웃하면 로그인 화면이 열린다', async ({ page }, testInfo) => {
  skipWithoutAccount();
  const { account } = await signupClubTestAccountThroughScreen(page, testInfo);
  // 찾기를 새로 열면 세션을 조회하지 않아 로그인한 사람에게도 '로그인' 이 보인다
  await page.goto(ROUTE.SEARCH);
  await waitForHydration(page);
  await bannerLink(page, TEXT.LOGIN).click();
  await expectHome(page);
  await expectLoggedIn(page, account.nickname);

  const documentPathList = recordDocumentPaths(page);
  await logoutThroughScreen(page);
  await openLoginThroughHeader(page);
  expect((await submitLogin(page, account)).status(), '로그인 응답').toBe(200);
  await expectHome(page);
  await expectLoggedIn(page, account.nickname);
  expect(documentPathList, '문서를 새로 열지 않는다').toEqual([]);
  await expectDocumentRecordedOnReload(page, documentPathList);
});

test('헤더의 로그인을 누르고 바로 뒤로 가면 서비스 소개에 머문다', async ({ page }) => {
  await openServiceIntroduction(page);
  await mainLink(page, TEXT.CLUB_SEARCH).click();
  await expectSearchScreen(page);

  let releaseLogin = () => {};
  const loginReleased = new Promise<void>((resolve) => {
    releaseLogin = resolve;
  });
  await page.route(
    (url) => url.pathname === ROUTE.LOGIN,
    async (route) => {
      await loginReleased;
      // 뒤로 가며 끊긴 요청은 이을 수 없다
      await route.continue().catch(() => undefined);
    }
  );
  const documentPathList = recordDocumentPaths(page);
  const loginRequested = page.waitForRequest((request) => new URL(request.url()).pathname === ROUTE.LOGIN);
  await bannerLink(page, TEXT.LOGIN).click();
  await loginRequested;
  await page.goBack();
  await expectServiceIntroduction(page);
  releaseLogin();
  await page.waitForTimeout(NO_NAVIGATION_WAIT_DURATION_MS);
  await expectServiceIntroduction(page);
  expect(documentPathList, '문서를 새로 열지 않는다').toEqual([]);
  await expectDocumentRecordedOnReload(page, documentPathList);
});

test('공개 화면에서 로그아웃하고 뒤로 가면 서비스 소개가 보인다', async ({ page }, testInfo) => {
  skipWithoutAccount();
  await signupClubTestAccountThroughScreen(page, testInfo);
  await page.goto(ROUTE.HOME);
  await expectHome(page);
  await expectLoggedIn(page);
  await bannerLink(page, TEXT.SEARCH).click();
  await expectSearchScreen(page);
  await submitLogout(page);
  await expect(bannerLink(page, TEXT.LOGIN)).toBeVisible();

  await page.waitForLoadState('networkidle');
  const apiPathList = recordApiPaths(page);
  await page.goBack();
  await expectServiceIntroduction(page);
  await page.waitForTimeout(NO_NAVIGATION_WAIT_DURATION_MS);
  await expectServiceIntroduction(page);
  expect(apiPathList, '서비스 소개는 서버를 부르지 않는다').toEqual([]);
  await expectApiRecordedAtServiceNotices(page, apiPathList);
});

test('로그아웃한 탭이 다른 탭의 새 계정으로 이어져도 앞 계정의 문의와 이메일이 보이지 않는다', async ({
  page,
  openOtherPage,
}, testInfo) => {
  skipWithoutAccount();
  const apiPage = await openOtherPage();
  const previous = await signupClubTestAccountThroughScreen(page, testInfo);
  const [{ account }] = await signupClubTestAccountsByApi(apiPage, testInfo, previous.apiOrigin, ['새이투이']);
  const inquiryText = '앞 계정이 보낸 문의입니다';
  await requestByApi(apiPage, previous, 'POST', API_PATH.INQUIRIES, {
    inquiryRegisterReqId: randomUUID(),
    inquiryType: 'ETC',
    inquiryText,
    replyEmail: previous.account.email,
  });
  const openInquiryForm = async () => {
    await page.getByRole('contentinfo').getByRole('link', { name: TEXT.INQUIRIES, exact: true }).click();
    await expect(page).toHaveURL(isAt(ROUTE.INQUIRIES));
    await mainButton(page, TEXT.INQUIRY_REGISTER).click();
  };
  const replyEmail = mainOf(page).getByRole('textbox', { name: TEXT.REPLY_EMAIL });

  await page.goto(ROUTE.HOME);
  await expectHome(page);
  await expectLoggedIn(page);
  await openInquiryForm();
  await expect(replyEmail).toHaveValue(previous.account.email);
  await expect(expandableRow(page, inquiryText)).toBeVisible();

  await submitLogout(page);
  await expect(bannerLink(page, TEXT.LOGIN)).toBeVisible();
  await loginInOtherTab(page, account);
  await page.goBack();
  await expectHome(page);
  await expectLoggedIn(page, account.nickname);
  await openInquiryForm();
  await expect(replyEmail).toHaveValue(account.email);
  await expect(visibleText(mainOf(page), TEXT.INQUIRIES_EMPTY)).toBeVisible();
  await expect(expandableRow(page, inquiryText)).toHaveCount(0);
});

test('카드 이미지가 실패하면 회색 칸이 된다', async ({ page }) => {
  const [failedClub, ...otherClubList] = EXAMPLE_CLUB_LIST;
  let abortedCount = 0;
  await page.route(
    (url) => decodeURIComponent(url.href).includes(failedClub.imageName),
    (route) => {
      abortedCount += 1;
      return route.abort('failed');
    }
  );

  await openServiceIntroduction(page);
  const failedCard = exampleCard(page, failedClub.clubName);
  await failedCard.scrollIntoViewIfNeeded();
  await expect.poll(() => abortedCount, { message: '대표 이미지 요청이 끊겼다' }).toBeGreaterThan(0);
  await expect(failedCard.locator('img')).toHaveCount(0);
  const { mutedColor, boxColorList } = await readImageBoxColors(failedCard);
  expect(boxColorList, '대표 이미지 자리가 회색 빈 칸이다').toEqual([mutedColor]);
  expect(mutedColor, '회색 토큰을 읽었다').not.toBe('rgba(0, 0, 0, 0)');
  await expectExampleCardText(failedCard, failedClub);

  for (const exampleClub of otherClubList) {
    const card = exampleCard(page, exampleClub.clubName);
    await expectRepresentativeImage(card, exampleClub.imageName);
    await expectExampleCardText(card, exampleClub);
  }
});

test('약관을 탭으로 바꿔 본다', async ({ page, openOtherPage }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.setTimeout(TEST_TIMEOUT_MS);
  const currentEffectiveDtText = TEXT.EFFECTIVE_DT(SEED_TERMS.CURRENT_EFFECTIVE_DT);
  const termsOfService = await openTerms(page);
  await expect(termsTab(page, TEXT.TERMS_OF_SERVICE)).toHaveAttribute('aria-selected', 'true');
  await expect(termsTab(page, TEXT.PRIVACY_POLICY)).toHaveAttribute('aria-selected', 'false');
  await expect(versionSelect(page)).toHaveText(currentEffectiveDtText);
  await expectTermsText(page, termsOfService.currentTermsVersion.termsText);
  const lastArticle = mainHeading(page, SEED_TERMS.CURRENT_LAST_ARTICLE, 2);
  await expect(lastArticle).toBeVisible();
  await expect(sideMenu(page), '비로그인은 왼쪽 메뉴가 없다').toHaveCount(0);
  await expect(bannerLink(page, TEXT.LOGIN)).toBeVisible();

  const privacyPolicy = await openPrivacyPolicyTab(page);
  await expect(page).toHaveURL(isAt(`${ROUTE.TERMS}?termsType=PRIVACY_POLICY`));
  await expect(termsTab(page, TEXT.PRIVACY_POLICY)).toHaveAttribute('aria-selected', 'true');
  await expect(versionSelect(page)).toHaveText(currentEffectiveDtText);
  await expect(mainHeading(page, SEED_TERMS.PRIVACY_FIRST_ARTICLE, 2)).toBeVisible();
  await expectTermsText(page, privacyPolicy.currentTermsVersion.termsText);
  await expect(lastArticle).toHaveCount(0);

  await termsTab(page, TEXT.TERMS_OF_SERVICE).click();
  await expect(lastArticle).toBeVisible();

  await expectSideMenuAfterLogin(openOtherPage, testInfo, ROUTE.TERMS, TEXT.TERMS_TITLE);
});

test('지난 버전 약관을 본다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const { termsVersionList, currentTermsVersion } = await openTerms(page);
  const pastTermsVersion = termsVersionList.find(({ termsVersionStat }) => termsVersionStat === 'PAST');
  expect(pastTermsVersion?.effectiveDt, '시드의 지난 버전').toBe(SEED_TERMS.PAST_EFFECTIVE_DT);
  const currentLastArticle = mainHeading(page, SEED_TERMS.CURRENT_LAST_ARTICLE, 2);
  await expect(currentLastArticle).toBeVisible();

  await mainButton(page, TEXT.PAST_VERSIONS).click();
  await expect(page.getByRole('option')).toHaveText(
    termsVersionList.map(({ effectiveDt }) => TEXT.EFFECTIVE_DT(effectiveDt))
  );
  const received = waitForGet(page, API_PATH.TERMS_VERSION(pastTermsVersion!.termsVersionId));
  await page.getByRole('option', { name: TEXT.EFFECTIVE_DT(SEED_TERMS.PAST_EFFECTIVE_DT), exact: true }).click();
  const { termsText } = await readData<TermsVersion>(received);
  expect(termsText).toContain(SEED_TERMS.PAST_TEXT);
  await expect(versionSelect(page)).toHaveText(TEXT.EFFECTIVE_DT(SEED_TERMS.PAST_EFFECTIVE_DT));
  await expect(mainOf(page).getByRole('tabpanel')).toContainText(SEED_TERMS.PAST_TEXT);
  await expectTermsText(page, termsText);
  await expect(currentLastArticle).toHaveCount(0);

  await versionSelect(page).click();
  await page.getByRole('option', { name: TEXT.EFFECTIVE_DT(currentTermsVersion.effectiveDt), exact: true }).click();
  await expect(currentLastArticle).toBeVisible();
  await expect(mainOf(page).getByText(SEED_TERMS.PAST_TEXT)).toHaveCount(0);
});

test('시행 예정 약관이 있으면 띠가 보인다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const { termsVersionList } = await openTerms(page);
  const scheduledTermsVersion = termsVersionList.find(({ termsVersionStat }) => termsVersionStat === 'SCHEDULED');
  expect(scheduledTermsVersion, '시드에 시행 예정 버전이 있다').toBeDefined();
  const { termsVersionId, effectiveDt } = scheduledTermsVersion!;
  const scheduledText = visibleText(mainOf(page), TEXT.SCHEDULED(effectiveDt));
  const scheduledView = mainButton(page, TEXT.SCHEDULED_VIEW);
  await expect(scheduledText).toBeVisible();
  await expect(scheduledView).toBeVisible();
  const [tabBox, scheduledBox, versionBox] = await Promise.all(
    [termsTab(page, TEXT.TERMS_OF_SERVICE), scheduledText, versionSelect(page)].map((element) => element.boundingBox())
  );
  expect(scheduledBox!.y, '띠가 탭 아래에 있다').toBeGreaterThanOrEqual(tabBox!.y + tabBox!.height);
  expect(scheduledBox!.y, '띠가 버전 줄 위에 있다').toBeLessThan(versionBox!.y);
  await expect(mainHeading(page, SEED_TERMS.SCHEDULED_NEW_ARTICLE, 2), '누르기 전에는 새 전문이 없다').toHaveCount(0);

  const received = waitForGet(page, API_PATH.TERMS_VERSION(termsVersionId));
  await scheduledView.click();
  const { changeSummary, termsText } = await readData<TermsVersion>(received);
  expect(changeSummary).toBe(SEED_TERMS.SCHEDULED_CHANGE_SUMMARY);
  await expect(mainHeading(page, TEXT.CHANGE_SUMMARY, 2)).toBeVisible();
  await expect(visibleText(mainOf(page), SEED_TERMS.SCHEDULED_CHANGE_SUMMARY)).toBeVisible();
  await expect(mainHeading(page, SEED_TERMS.SCHEDULED_NEW_ARTICLE, 2)).toBeVisible();
  await expectTermsText(page, termsText);
  await expect(versionSelect(page)).toHaveText(TEXT.EFFECTIVE_DT(effectiveDt));

  const privacyPolicy = await openPrivacyPolicyTab(page);
  expect(privacyPolicy.termsVersionList.map(({ termsVersionStat }) => termsVersionStat)).not.toContain('SCHEDULED');
  await expect(mainHeading(page, SEED_TERMS.PRIVACY_FIRST_ARTICLE, 2)).toBeVisible();
  await expect(scheduledView).toHaveCount(0);
  await expect(mainOf(page).getByText(/부터 바뀌어요$/)).toHaveCount(0);
});

test('가입 화면의 보기는 해당 약관 탭을 새 창으로 연다', async ({ page }) => {
  await page.goto(ROUTE.SIGNUP);
  await waitForHydration(page);
  for (const { label, termsType, tabName } of SIGNUP_AGREEMENT_LIST) {
    const agreementRow = mainOf(page).getByRole('checkbox', { name: label, exact: true }).locator('xpath=..');
    const opened = page.waitForEvent('popup');
    await agreementRow.getByRole('link', { name: TEXT.VIEW_AGREEMENT, exact: true }).click();
    const termsPage = await opened;
    await expect(termsPage, label).toHaveURL(isAt(`${ROUTE.TERMS}?termsType=${termsType}`));
    await expect(mainHeading(termsPage, TEXT.TERMS_TITLE, 1)).toBeVisible();
    await expect(termsTab(termsPage, tabName), label).toHaveAttribute('aria-selected', 'true');
    await termsPage.close();
    await expect(page, '가입 화면은 그대로다').toHaveURL(isAt(ROUTE.SIGNUP));
  }
});

test('약관 불러오기가 실패하면 다시 시도할 수 있다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  // 실서버로 5xx 를 만들 수단이 없어 첫 요청 하나만 500 봉투로 바꾼다
  await page.route(
    (url) => url.pathname === API_PATH.TERMS_VERSIONS,
    (route) => route.fulfill({ status: 500, json: { code: '900000', message: 'server error', data: null } }),
    { times: 1 }
  );
  await page.goto(ROUTE.TERMS);
  await waitForHydration(page);
  await expect(loadFailedMessage(page)).toBeVisible();
  await expect(versionSelect(page)).toHaveCount(0);

  const received = waitForGet(page, API_PATH.TERMS_VERSIONS);
  await loadRetryButton(page).click();
  const { currentTermsVersion } = await readData<TermsVersionListData>(received);
  await expect(versionSelect(page)).toHaveText(TEXT.EFFECTIVE_DT(SEED_TERMS.CURRENT_EFFECTIVE_DT));
  await expectTermsText(page, currentTermsVersion.termsText);
  await expect(loadFailedMessage(page)).toHaveCount(0);
  await expect(loadRetryButton(page)).toHaveCount(0);
});

test('팀 소개에 팀 이름과 슬로건이 그대로 보인다', async ({ page }) => {
  const apiPathList = recordApiPaths(page);
  await openServiceIntroduction(page);
  await page.getByRole('contentinfo').getByRole('link', { name: TEXT.TEAM, exact: true }).click();
  await expect(page).toHaveURL(isAt(ROUTE.TEAM));
  await expect(mainHeading(page, TEXT.TEAM_NAME, 1)).toBeVisible();
  for (const text of [TEXT.SLOGAN, TEXT.TEAM_DESCRIPTION, TEXT.VERSION]) {
    await expect(visibleText(mainOf(page), text)).toBeVisible();
  }
  for (const role of ['link', 'button'] as const) {
    await expect(mainOf(page).getByRole(role), `누를 ${role} 이 없다`).toHaveCount(0);
  }

  await page.reload();
  await waitForHydration(page);
  await expect(mainHeading(page, TEXT.TEAM_NAME, 1)).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(apiPathList, '팀 소개는 서버를 부르지 않는다').toEqual([]);
  await expectApiRecordedAtServiceNotices(page, apiPathList);
});

test('서비스 공지를 펼쳐 읽는다', async ({ page, openOtherPage }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.setTimeout(TEST_TIMEOUT_MS);
  const rowPatternList = SEED_SERVICE_NOTICE_LIST.map(toServiceNoticeRowPattern);
  await openServiceNotices(page);
  await expect(expandableRows(page)).toHaveText(rowPatternList.slice(0, SERVICE_NOTICE_PAGE_SIZE));
  await expect(sideMenu(page), '비로그인은 왼쪽 메뉴가 없다').toHaveCount(0);
  await expect(bannerLink(page, TEXT.LOGIN)).toBeVisible();

  const markedRow = expandableRow(page, SEED_MARKED_SERVICE_NOTICE.TITLE);
  await expect(mainOf(page).getByText(SEED_MARKED_SERVICE_NOTICE.BOLD)).toHaveCount(0);
  const content = await expandRow(page, markedRow);
  await expect(content).toBeVisible();
  expect((await content.innerText()).trim(), '표시 글자 없이 줄바꿈을 지킨다').toBe(SEED_MARKED_SERVICE_NOTICE.TEXT);
  const bold = content.locator('strong');
  await expect(bold).toHaveText([SEED_MARKED_SERVICE_NOTICE.BOLD]);
  await expect(bold).toHaveCSS('font-weight', '600');
  const link = content.getByRole('link');
  await expect(link).toHaveText([SEED_MARKED_SERVICE_NOTICE.LINK]);
  await expect(link).toHaveAttribute('href', SEED_MARKED_SERVICE_NOTICE.LINK_URI);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
  await markedRow.click();
  await expect(markedRow).toHaveAttribute('aria-expanded', 'false');
  await expect(mainOf(page).getByText(SEED_MARKED_SERVICE_NOTICE.BOLD)).toHaveCount(0);

  await expect(pageButton(page, 1)).toHaveAttribute('aria-current', 'page');
  await pageButton(page, 2).click();
  await expect(page).toHaveURL(isAt(`${ROUTE.SERVICE_NOTICES}?page=2`));
  await expect(pageButton(page, 2)).toHaveAttribute('aria-current', 'page');
  await expect(expandableRows(page)).toHaveText(rowPatternList.slice(SERVICE_NOTICE_PAGE_SIZE));

  await test.step('표시가 섞인 본문은 맞지 않는 표시를 글자로 보인다', async () => {
    const plainTextList = [
      '<b>태그</b>',
      '[위험한 링크](javascript:alert%281%29)',
      '[평문 링크](http://example.com/plain)',
      '**닫히지 않은 굵게',
    ];
    await replaceGetData<ServiceNoticeListData>(page, API_PATH.SERVICE_NOTICES, (data) => ({
      ...data,
      list: data.list.map((serviceNotice) =>
        serviceNotice.serviceNoticeTitle === SEED_MARKED_SERVICE_NOTICE.TITLE
          ? {
              ...serviceNotice,
              serviceNoticeText: `**굵은 글**과 [안전한 링크](https://example.com/safe)\n${plainTextList.join('\n')}`,
            }
          : serviceNotice
      ),
    }));
    await openServiceNotices(page);
    const mixedContent = await expandRow(page, expandableRow(page, SEED_MARKED_SERVICE_NOTICE.TITLE));
    await expect(mixedContent.locator('strong')).toHaveText(['굵은 글']);
    await expect(mixedContent.getByRole('link')).toHaveText(['안전한 링크']);
    await expect(mixedContent.getByRole('link')).toHaveAttribute('href', 'https://example.com/safe');
    for (const plainText of plainTextList) await expect(mixedContent).toContainText(plainText);
    await expect(mixedContent.locator('b')).toHaveCount(0);
  });

  await expectSideMenuAfterLogin(openOtherPage, testInfo, ROUTE.SERVICE_NOTICES, TEXT.SERVICE_NOTICES_TITLE);
});

test('공지가 늦게 와도 사람이 옮긴 초점을 빼앗지 않는다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const received = waitForGet(page, API_PATH.SERVICE_NOTICES);
  await openServiceNotices(page);
  const { serviceNoticeId, serviceNoticeTitle } = (await readData<ServiceNoticeListData>(received)).list.at(-1)!;
  const row = expandableRow(page, serviceNoticeTitle);

  const openBeforeListArrives = async (): Promise<() => void> => {
    let releaseList = () => {};
    const listReleased = new Promise<void>((resolve) => {
      releaseList = resolve;
    });
    await page.route(
      (url) => url.pathname === API_PATH.SERVICE_NOTICES,
      async (route) => {
        await listReleased;
        await route.continue();
      },
      { times: 1 }
    );
    const listRequested = page.waitForRequest((request) => new URL(request.url()).pathname === API_PATH.SERVICE_NOTICES);
    await page.goto(`${ROUTE.SERVICE_NOTICES}?serviceNoticeId=${serviceNoticeId}`);
    await waitForHydration(page);
    await listRequested;
    await expect(expandableRows(page), '아직 목록이 오지 않았다').toHaveCount(0);
    return releaseList;
  };

  await test.step('초점을 옮기지 않았으면 그 공지로 간다', async () => {
    const releaseList = await openBeforeListArrives();
    releaseList();
    await expect(row).toBeFocused();
  });

  await test.step('초점을 옮겼으면 그 자리에 둔다', async () => {
    const releaseList = await openBeforeListArrives();
    const searchLink = bannerLink(page, TEXT.SEARCH);
    await searchLink.focus();
    await expect(searchLink).toBeFocused();
    releaseList();
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await waitForNextFrame(page);
    await expect(searchLink).toBeFocused();
  });
});

test('공지가 없으면 빈 문구가 보인다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const empty = visibleText(mainOf(page), TEXT.SERVICE_NOTICES_EMPTY);
  await openServiceNotices(page);
  await expect(expandableRows(page)).toHaveCount(SERVICE_NOTICE_PAGE_SIZE);
  await expect(pagination(page)).toBeVisible();
  await expect(empty).toHaveCount(0);

  // 시드에 게시 중인 공지가 늘 있어 공지가 없는 목록은 실서버로 만들 수 없다
  await replaceGetData<ServiceNoticeListData>(page, API_PATH.SERVICE_NOTICES, (data) => ({
    list: [],
    pagination: { ...data.pagination, page: 1, total: 0, totalPage: 0 },
  }));
  await openServiceNotices(page);
  await expect(empty).toBeVisible();
  await expect(expandableRows(page)).toHaveCount(0);
  await expect(pagination(page)).toHaveCount(0);
});

test('중요 공지는 홈 띠로 보이고 닫으면 다시 안 보인다', async ({ page, openOtherPage }, testInfo) => {
  skipWithoutAccount();
  const testAccount = await signupClubTestAccountThroughScreen(page, testInfo);
  const banner = serviceNoticeBanner(page);

  const importantServiceNotice = await openHomeAndReadImportantServiceNotice(page);
  expect(importantServiceNotice?.serviceNoticeTitle).toBe(SEED_IMPORTANT_SERVICE_NOTICE.TITLE);
  await expect(banner, '중요 공지가 둘이어도 띠는 하나다').toHaveCount(1);
  await expect(visibleText(banner, SEED_IMPORTANT_SERVICE_NOTICE.TYPE)).toBeVisible();
  await expect(visibleText(banner, SEED_IMPORTANT_SERVICE_NOTICE.TITLE)).toBeVisible();
  await expect(banner.getByRole('button', { name: TEXT.BANNER_CLOSE, exact: true })).toBeVisible();
  await expect(page.getByText(SEED_IMPORTANT_SERVICE_NOTICE.EARLIER_TITLE, { exact: true })).toHaveCount(0);
  const [headerBox, bannerBox, titleBox] = await Promise.all(
    [page.getByRole('banner'), banner, mainHeading(page, TEXT.TITLE, 1)].map((element) => element.boundingBox())
  );
  expect(bannerBox!.y, '띠가 헤더 아래에 있다').toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 1);
  expect(bannerBox!.y + bannerBox!.height, '띠가 배너 위에 있다').toBeLessThanOrEqual(titleBox!.y);

  await banner.getByRole('link', { name: TEXT.BANNER_DETAIL }).click();
  await expect(page).toHaveURL(
    isAt(`${ROUTE.SERVICE_NOTICES}?serviceNoticeId=${importantServiceNotice!.serviceNoticeId}`)
  );
  await expect(pageButton(page, SEED_IMPORTANT_SERVICE_NOTICE.PAGE)).toHaveAttribute('aria-current', 'page');
  const row = expandableRow(page, SEED_IMPORTANT_SERVICE_NOTICE.TITLE);
  await expect(await readRowContent(page, row)).toHaveText(SEED_IMPORTANT_SERVICE_NOTICE.TEXT);
  await expect(expandableRow(page, SEED_IMPORTANT_SERVICE_NOTICE.EARLIER_TITLE)).toHaveAttribute('aria-expanded', 'false');

  await openHomeAndReadImportantServiceNotice(page);
  await expect(banner, '읽기만 하면 띠가 남는다').toBeVisible();
  await banner.getByRole('button', { name: TEXT.BANNER_CLOSE, exact: true }).click();
  await expect(banner).toHaveCount(0);
  const reopenedServiceNotice = await openHomeAndReadImportantServiceNotice(page);
  expect(reopenedServiceNotice?.serviceNoticeId, '같은 공지가 그대로 게시 중이다').toBe(
    importantServiceNotice!.serviceNoticeId
  );
  await expect(banner).toHaveCount(0);

  await test.step('중요 공지가 없으면 띠가 없다', async () => {
    const otherPage = await openOtherPage();
    const otherBanner = serviceNoticeBanner(otherPage);
    await loginAs(otherPage, testAccount);
    await openHomeAndReadImportantServiceNotice(otherPage);
    await expect(otherBanner, '닫은 적 없는 브라우저에는 보인다').toBeVisible();

    // 시드에 중요 공지가 늘 있어 없는 응답은 실서버로 만들 수 없다
    await replaceGetData<ImportantServiceNoticeData>(otherPage, API_PATH.IMPORTANT_SERVICE_NOTICE, () => ({
      importantServiceNotice: null,
    }));
    expect(await openHomeAndReadImportantServiceNotice(otherPage)).toBeNull();
    await expect(otherBanner).toHaveCount(0);
  });
});

test('중요 공지를 다시 받지 못하면 받아 둔 띠를 내린다', async ({ page }, testInfo) => {
  skipWithoutAccount();
  await signupClubTestAccountThroughScreen(page, testInfo);
  const banner = serviceNoticeBanner(page);
  await openHomeAndReadImportantServiceNotice(page);
  await expect(banner).toBeVisible();

  // 실서버로 5xx 를 만들 수단이 없다. 조회가 스스로 재시도하므로 풀 때까지 모두 500 봉투로 바꾼다
  const isImportantServiceNotice = (url: URL) => url.pathname === API_PATH.IMPORTANT_SERVICE_NOTICE;
  await page.route(isImportantServiceNotice, (route) =>
    route.fulfill({ status: 500, json: { code: '900000', message: 'server error', data: null } })
  );
  const failed = waitForGet(page, API_PATH.IMPORTANT_SERVICE_NOTICE);
  await refetchByReconnect(page);
  expect((await failed).status(), '중요 공지 다시 받기 응답').toBe(500);
  await expect(banner, '재시도까지 실패하면 띠가 없다').toHaveCount(0, { timeout: MAX_REFETCH_FAILED_WAIT_DURATION_MS });
  await expectHome(page);

  await page.unroute(isImportantServiceNotice);
  await refetchByReconnect(page);
  await expect(banner, '다시 받으면 돌아온다').toBeVisible();
});

test('약관 화면에서 오픈소스 고지를 본다', async ({ page }) => {
  await page.goto(ROUTE.TERMS);
  await waitForHydration(page);
  await expect(bannerLink(page, TEXT.LOGIN)).toBeVisible();
  const licenseTitle = mainHeading(page, TEXT.OPEN_SOURCE_LICENSE, 2);
  await expect(licenseTitle).toBeVisible();
  const license = page
    .getByRole('region', { name: TEXT.OPEN_SOURCE_LICENSE, exact: true })
    .getByRole('listitem')
    .filter({ hasText: 'heic-to' })
    .first();
  await expect(license).toBeVisible();
  await expect(license).toContainText('LGPL-3.0');
  const [licenseTextPage] = await Promise.all([
    page.waitForEvent('popup'),
    license.getByRole('link', { name: 'heic-to 라이선스 원문 보기', exact: true }).click(),
  ]);
  await expect(licenseTextPage.locator('body')).toContainText('GNU LESSER GENERAL PUBLIC LICENSE');
  await licenseTextPage.close();

  // 고지는 약관을 불러오지 못해도 보인다. 자리를 잴 때 높이가 바뀌지 않게 어느 쪽이든 끝나기를 기다린다
  await expect(versionSelect(page).or(loadFailedMessage(page))).toBeVisible();
  const [termsPanelBox, licenseBox, footerBox] = await Promise.all(
    [mainOf(page).getByRole('tabpanel'), licenseTitle, page.getByRole('contentinfo')].map((element) =>
      element.boundingBox()
    )
  );
  expect(licenseBox!.y, '고지가 약관 아래에 있다').toBeGreaterThanOrEqual(termsPanelBox!.y + termsPanelBox!.height);
  expect(licenseBox!.y, '고지가 푸터 위에 있다').toBeLessThan(footerBox!.y);
});
