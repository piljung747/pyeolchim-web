import { expect, type Locator, type Page } from '@playwright/test';

import {
  expectLoggedIn,
  loginThroughScreen,
  openLoginThroughHeader,
  submitLogin,
  readAccessExpiryWaitMs,
} from './helpers/account';
import { markPartUnjudged } from './helpers/annotation';
import { recordApiPaths } from './helpers/api-request';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import { signupClubTestAccountThroughScreen } from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import { test } from './helpers/invite';
import { visibleText } from './helpers/locator';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { getKstNow, toDtText } from './helpers/meeting';
import { SEED_SKIP_REASON, readSeedAccount } from './helpers/seed-account';
import {
  expandRow,
  expandableRow,
  expandableRows,
  mainOf,
  sideMenu,
  toDtTextWithYear,
  toRowTextPattern,
} from './helpers/service-page';

const API_PATH = {
  INQUIRIES: '/v1/inquiries',
  REFRESH: '/v1/auth/refresh',
} as const;

const ROUTE = {
  LOGIN: '/login',
  SEARCH: '/search',
  INQUIRIES: '/inquiries',
} as const;

const TEXT = {
  TITLE: '문의하기',
  FOOTER_LINK: '문의',
  SEARCH: '찾기',

  INQUIRY_REGISTER: '새 문의',
  INQUIRY_TYPE: '유형',
  INQUIRY_TYPE_LIST: ['이용 방법', '오류', '계정', '제안', '기타'],
  INQUIRY_TYPE_EMPTY: '유형을 골라 주세요',
  REPLY_EMAIL: '답변 받을 이메일',
  REPLY_EMAIL_INVALID: '이메일 주소를 확인해 주세요',
  INQUIRY_TEXT_PLACEHOLDER: '어떤 화면에서 무엇이 불편했는지 적어 주세요',
  INQUIRY_TEXT_TOO_SHORT: '10자 이상 적어 주세요',
  INQUIRY_TEXT_BLANK: '내용을 입력해 주세요',
  SEND: '보내기',

  RECEIVED: '접수',
  ANSWERED: '답변 완료',
  OPERATOR: '펼침 운영자',
  EMPTY: '아직 문의한 내역이 없어요',

  GUEST_GUIDE: '로그인하지 않아도 메일로 문의할 수 있어요',
  INQUIRY_EMAIL: 'help@pyeolchim.kr',
  COPY: '복사',
  RETRY: '다시 확인',
} as const;

const TOAST = {
  SENT: '문의를 보냈어요. 답변이 오면 알려 드릴게요',
  EMAIL_COPIED: '메일 주소를 복사했어요',
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
} as const;

// club-service 의 local 시드(db/data.sql)다. auth-service 시드 회원이 보낸 문의다
const SEED_ANSWERED_INQUIRY = {
  TYPE: '이용 방법',
  FIRST_LINE: '모임 초대 링크를 다시 만들고 싶어요.',
  SECOND_LINE: '전에 보낸 링크를 다른 사람이 쓸까 봐 걱정돼요.',
  INQUIRY_DT: '2026-12-01',
  ANSWER_FIRST_LINE: '모임 관리자가 초대 링크를 다시 만들 수 있어요.',
  ANSWER_SECOND_LINE: '다시 만들면 전에 보낸 링크는 쓸 수 없으니 새 링크를 보내 주세요.',
  ANSWER_DT: '2026-12-02',
} as const;

const TEN_CHARACTERS = '열글자를꼭맞춘내용임';
const TEST_TIMEOUT_MS = 180_000;
const EXPIRY_TEST_TIMEOUT_MS = 300_000;

interface InquiryInput {
  inquiryType: (typeof TEXT.INQUIRY_TYPE_LIST)[number];
  firstLine: string;
  secondLine: string;
}

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

const mainButton = (page: Page, name: string): Locator => mainOf(page).getByRole('button', { name, exact: true });

const form = {
  open: (page: Page) => mainButton(page, TEXT.INQUIRY_REGISTER),
  inquiryType: (page: Page) => mainOf(page).getByRole('combobox', { name: TEXT.INQUIRY_TYPE }),
  replyEmail: (page: Page) => mainOf(page).getByRole('textbox', { name: TEXT.REPLY_EMAIL }),
  inquiryText: (page: Page) => mainOf(page).getByRole('textbox', { name: /^내용/ }),
  send: (page: Page) => mainButton(page, TEXT.SEND),
} as const;

const toInquiryText = ({ firstLine, secondLine }: InquiryInput): string => `${firstLine}\n${secondLine}`;

const toRowTitle = (inquiryType: string, firstLine: string): string => `[${inquiryType}] ${firstLine}`;

function skipWithoutAccount(): void {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(TEST_TIMEOUT_MS);
}

async function openInquiries(page: Page): Promise<void> {
  await page.goto(ROUTE.INQUIRIES);
  await waitForHydration(page);
  await expect(mainOf(page).getByRole('heading', { name: TEXT.TITLE, level: 1, exact: true })).toBeVisible();
  await expect(form.open(page)).toBeVisible();
}

async function openForm(page: Page, email: string): Promise<void> {
  await expect(form.open(page)).toHaveAttribute('aria-expanded', 'false');
  await form.open(page).click();
  await expect(form.open(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(form.replyEmail(page), '가입 이메일이 채워진다').toHaveValue(email);
}

async function chooseInquiryType(page: Page, inquiryType: string): Promise<void> {
  await form.inquiryType(page).click();
  await page.getByRole('option', { name: inquiryType, exact: true }).click();
  await expect(form.inquiryType(page)).toHaveText(inquiryType);
}

async function fillForm(page: Page, email: string, input: InquiryInput): Promise<void> {
  await openForm(page, email);
  await chooseInquiryType(page, input.inquiryType);
  await form.inquiryText(page).fill(toInquiryText(input));
  await expect(form.send(page)).toBeEnabled();
}

async function expectFormValues(page: Page, email: string, input: InquiryInput): Promise<void> {
  await expect(form.inquiryType(page)).toHaveText(input.inquiryType);
  await expect(form.replyEmail(page)).toHaveValue(email);
  await expect(form.inquiryText(page)).toHaveValue(toInquiryText(input));
}

async function sendInquiry(page: Page): Promise<void> {
  const registered = page.waitForResponse((response) => isPost(response, API_PATH.INQUIRIES));
  await form.send(page).click();
  expect((await registered).status(), '문의 보내기 응답').toBe(200);
}

async function expectSent(page: Page): Promise<void> {
  await expect(visibleText(page, TOAST.SENT)).toBeVisible();
  await expect(form.open(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(form.inquiryText(page)).toHaveCount(0);
}

function toReceivedRowPattern({ inquiryType, firstLine }: InquiryInput): RegExp {
  return toRowTextPattern([TEXT.RECEIVED, toRowTitle(inquiryType, firstLine), toDtText(getKstNow())]);
}

async function expectMultilineText(content: Locator, firstLine: string, secondLine: string): Promise<Locator> {
  const text = content.getByText(firstLine);
  await expect(text).toBeVisible();
  expect((await text.innerText()).trim(), '쓴 줄바꿈을 지킨다').toBe(`${firstLine}\n${secondLine}`);
  return text;
}

test('새 문의는 10자 이상이어야 보낼 수 있다', async ({ page }, testInfo) => {
  skipWithoutAccount();
  const { account } = await signupClubTestAccountThroughScreen(page, testInfo);
  await openInquiries(page);
  await expect(form.inquiryText(page), '처음에는 접혀 있다').toHaveCount(0);
  await openForm(page, account.email);

  await expect(form.inquiryType(page)).toHaveText(TEXT.INQUIRY_TYPE_EMPTY);
  await expect(form.inquiryText(page)).toHaveAttribute('placeholder', TEXT.INQUIRY_TEXT_PLACEHOLDER);
  await expect(form.send(page)).toBeDisabled();
  await form.inquiryText(page).fill(TEN_CHARACTERS);
  await expect(form.send(page), '유형을 고르기 전이다').toBeDisabled();
  await form.inquiryType(page).click();
  await expect(page.getByRole('option')).toHaveText([...TEXT.INQUIRY_TYPE_LIST]);
  await page.getByRole('option', { name: '오류', exact: true }).click();
  await expect(form.inquiryType(page)).toHaveText('오류');
  await expect(form.send(page), '열 글자면 보낼 수 있다').toBeEnabled();

  const tooShort = visibleText(mainOf(page), TEXT.INQUIRY_TEXT_TOO_SHORT);
  const blank = visibleText(mainOf(page), TEXT.INQUIRY_TEXT_BLANK);
  const emailInvalid = visibleText(mainOf(page), TEXT.REPLY_EMAIL_INVALID);
  await form.inquiryText(page).fill(TEN_CHARACTERS.slice(1));
  await expect(tooShort).toBeVisible();
  await expect(form.send(page)).toBeDisabled();
  await form.inquiryText(page).fill(' '.repeat(TEN_CHARACTERS.length));
  await expect(blank).toBeVisible();
  await expect(tooShort).toHaveCount(0);
  await expect(form.send(page)).toBeDisabled();
  await form.inquiryText(page).fill(TEN_CHARACTERS);
  await expect(blank).toHaveCount(0);
  await expect(form.send(page)).toBeEnabled();

  await form.replyEmail(page).fill('메일이 아닌 글');
  await form.replyEmail(page).blur();
  await expect(emailInvalid).toBeVisible();
  await expect(form.send(page)).toBeDisabled();
  // 소셜로 가입한 회원의 이메일은 가입 화면의 검사보다 넓은 서버 규칙만 거친다
  for (const email of ['minsu&co@example.com', 'a..b@example.com', account.email]) {
    await form.replyEmail(page).fill(email);
    await expect(emailInvalid).toHaveCount(0);
    await expect(form.send(page), email).toBeEnabled();
  }
});

test('보낸 문의가 목록 맨 위에 접수로 보인다', async ({ page, openOtherPage }, testInfo) => {
  skipWithoutAccount();
  const { account } = await signupClubTestAccountThroughScreen(page, testInfo);
  const first: InquiryInput = {
    inquiryType: '제안',
    firstLine: '달력에서 모임별로 색을 나누면 좋겠어요.',
    secondLine: '모임이 셋이라 헷갈려요.',
  };
  const second: InquiryInput = {
    inquiryType: '오류',
    firstLine: '회차 상세에서 참석을 눌러도 바뀌지 않아요.',
    secondLine: '크롬에서만 그래요.',
  };
  await openInquiries(page);
  await fillForm(page, account.email, first);
  await sendInquiry(page);
  await expectSent(page);
  await expect(expandableRows(page)).toHaveText([toReceivedRowPattern(first)]);

  await fillForm(page, account.email, second);
  await sendInquiry(page);
  await expectSent(page);
  await expect(expandableRows(page)).toHaveText([toReceivedRowPattern(second), toReceivedRowPattern(first)]);

  await expect(mainOf(page).getByText(second.secondLine)).toHaveCount(0);
  const content = await expandRow(page, expandableRow(page, second.firstLine));
  await expectMultilineText(content, second.firstLine, second.secondLine);
  await expect(content.getByText(TEXT.OPERATOR), '답변 전이다').toHaveCount(0);

  await test.step('답변이 달린 문의', async () => {
    const seed = readSeedAccount();
    if (seed === null) return markPartUnjudged(testInfo, `${SEED_SKIP_REASON} — 답변 완료 구간 미판정`);
    const seedPage = await openOtherPage();
    expect((await loginThroughScreen(seedPage, seed)).status(), '시드 회원 로그인 응답').toBe(200);
    await expectLoggedIn(seedPage);
    await openInquiries(seedPage);
    const { TYPE, FIRST_LINE, SECOND_LINE, INQUIRY_DT, ANSWER_FIRST_LINE, ANSWER_SECOND_LINE, ANSWER_DT } =
      SEED_ANSWERED_INQUIRY;
    const answeredRow = expandableRow(seedPage, FIRST_LINE);
    await expect(answeredRow).toHaveText(
      toRowTextPattern([TEXT.ANSWERED, toRowTitle(TYPE, FIRST_LINE), toDtTextWithYear(INQUIRY_DT)])
    );
    await expect(mainOf(seedPage).getByText(ANSWER_FIRST_LINE)).toHaveCount(0);

    const answeredContent = await expandRow(seedPage, answeredRow);
    const inquiryText = await expectMultilineText(answeredContent, FIRST_LINE, SECOND_LINE);
    const answerText = await expectMultilineText(answeredContent, ANSWER_FIRST_LINE, ANSWER_SECOND_LINE);
    await expect(
      visibleText(answeredContent, `${TEXT.OPERATOR} · ${toDtTextWithYear(ANSWER_DT)}`)
    ).toBeVisible();
    const [inquiryBox, answerBox] = [await inquiryText.boundingBox(), await answerText.boundingBox()];
    expect(answerBox!.y, '답변이 내 문의 아래에 있다').toBeGreaterThanOrEqual(inquiryBox!.y + inquiryBox!.height);
  });
});

test('비로그인은 문의 메일 주소를 보고 로그인 사용자는 만료 뒤에도 복구된다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(EXPIRY_TEST_TIMEOUT_MS);
  const guide = visibleText(mainOf(page), TEXT.GUEST_GUIDE);
  const apiPathList = recordApiPaths(page);
  const expectGuestScreen = async () => {
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.INQUIRIES);
    await expect(guide).toBeVisible();
    await expect(visibleText(mainOf(page), TEXT.INQUIRY_EMAIL)).toBeVisible();
    await expect(mainButton(page, TEXT.COPY)).toBeVisible();
    await expect(form.open(page)).toHaveCount(0);
    await expect(sideMenu(page)).toHaveCount(0);
  };

  await test.step('비로그인', async () => {
    await page.goto(ROUTE.LOGIN);
    await waitForHydration(page);
    await page.getByRole('contentinfo').getByRole('link', { name: TEXT.FOOTER_LINK, exact: true }).click();
    await expectGuestScreen();

    await page.goto(ROUTE.INQUIRIES);
    await waitForHydration(page);
    await expectGuestScreen();
    await mainButton(page, TEXT.COPY).click();
    await expect(visibleText(page, TOAST.EMAIL_COPIED)).toBeVisible();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(TEXT.INQUIRY_EMAIL);
    await expectGuestScreen();
    expect(apiPathList, '메일 안내는 서버를 부르지 않는다').toEqual([]);

    // 요청이 없다는 단언은 기록이 실제로 요청을 잡을 때만 뜻이 있다
    await page.getByRole('banner').getByRole('link', { name: TEXT.SEARCH, exact: true }).click();
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.SEARCH);
    await expect.poll(() => apiPathList.length, { message: '기록이 찾기의 요청을 잡는다' }).toBeGreaterThan(0);
  });

  if (!isBackendLive()) return markPartUnjudged(testInfo, `${BACKEND_SKIP_REASON} — 로그인 뒤 구간 미판정`);
  if (!isMailpitConfigured()) return markPartUnjudged(testInfo, `${MAILPIT_SKIP_REASON} — 로그인 뒤 구간 미판정`);
  const { account } = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);

  await test.step('만료 뒤 새로고침', async () => {
    await openLoginThroughHeader(page);
    const login = await submitLogin(page, account);
    expect(login.status(), '로그인 응답').toBe(200);
    // 문서를 새로 열면 응답 본문을 읽을 수 없어 이동하기 전에 읽는다
    const expiryWaitMs = await readAccessExpiryWaitMs(testInfo, login);
    await expectLoggedIn(page, account.nickname);
    await openInquiries(page);
    await expect(guide).toHaveCount(0);
    await expect(sideMenu(page)).toBeVisible();
    await page.waitForTimeout(expiryWaitMs);

    const refreshStart = apiPathList.length;
    await page.reload();
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.INQUIRIES);
    await expect(form.open(page)).toBeVisible();
    await expect(visibleText(mainOf(page), TEXT.EMPTY)).toBeVisible();
    await expectLoggedIn(page, account.nickname);
    await expect(guide).toHaveCount(0);
    expect(
      apiPathList.slice(refreshStart).filter((path) => path === API_PATH.REFRESH),
      '갱신은 한 번이다'
    ).toHaveLength(1);
  });
});

test('문의가 없으면 빈 문구, 실패하면 입력이 남는다', async ({ page }, testInfo) => {
  skipWithoutAccount();
  const { account } = await signupClubTestAccountThroughScreen(page, testInfo);
  const input: InquiryInput = {
    inquiryType: '계정',
    firstLine: '보내지 못해도 남아 있어야 할 문의예요.',
    secondLine: '둘째 줄도 남아 있어야 해요.',
  };
  const empty = visibleText(mainOf(page), TEXT.EMPTY);
  await openInquiries(page);
  await expect(empty).toBeVisible();
  await expect(expandableRows(page)).toHaveCount(0);

  await fillForm(page, account.email, input);
  // 실서버로 5xx 를 만들 수단이 없어 첫 보내기 하나만 500 봉투로 바꾼다
  let isFailed = false;
  await page.route(
    (url) => url.pathname === API_PATH.INQUIRIES,
    (route) => {
      if (isFailed || route.request().method() !== 'POST') return route.fallback();
      isFailed = true;
      return route.fulfill({ status: 500, json: { code: '900000', message: 'server error', data: null } });
    }
  );
  await form.send(page).click();
  await expect(visibleText(page, TOAST.REQ_FAILED)).toBeVisible();
  expect(isFailed, '실패를 넣은 요청이 나갔다').toBe(true);
  await expectFormValues(page, account.email, input);
  await expect(form.inquiryText(page)).toBeEditable();
  await expect(form.send(page)).toBeEnabled();
  await expect(empty).toBeVisible();

  await sendInquiry(page);
  await expectSent(page);
  await expect(expandableRows(page)).toHaveText([toReceivedRowPattern(input)]);
  await expect(empty).toHaveCount(0);
});

test('응답이 끊겨도 문의가 두 번 접수되지 않는다', async ({ page }, testInfo) => {
  skipWithoutAccount();
  const { account } = await signupClubTestAccountThroughScreen(page, testInfo);
  const input: InquiryInput = {
    inquiryType: '기타',
    firstLine: '한 번만 접수되어야 할 문의예요.',
    secondLine: '응답이 끊긴 뒤 다시 확인해요.',
  };
  await openInquiries(page);
  await fillForm(page, account.email, input);

  // 응답을 잃는 상황은 실서버로 만들 수 없다. 서버에는 실제로 보내 접수하게 하고 브라우저에는 첫 응답을 주지 않는다
  const requestBodyList: unknown[] = [];
  let firstStatus: number | null = null;
  await page.route(
    (url) => url.pathname === API_PATH.INQUIRIES,
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      requestBodyList.push(route.request().postDataJSON());
      if (requestBodyList.length > 1) return route.fallback();
      firstStatus = (await route.fetch()).status();
      await route.abort('failed');
    }
  );
  await form.send(page).click();
  await expect.poll(() => firstStatus, { message: '첫 요청은 서버가 실제로 처리했다' }).toBe(200);
  await expect(visibleText(page, TOAST.UNKNOWN_RESULT)).toBeVisible();
  await expectFormValues(page, account.email, input);
  for (const field of [form.inquiryType(page), form.replyEmail(page), form.inquiryText(page)]) {
    await expect(field).toBeDisabled();
  }

  const retried = page.waitForResponse((response) => isPost(response, API_PATH.INQUIRIES));
  await page.getByRole('button', { name: TEXT.RETRY, exact: true }).click();
  expect((await retried).status(), '다시 보낸 문의 응답').toBe(200);
  await expectSent(page);
  await expect(expandableRows(page)).toHaveText([toReceivedRowPattern(input)]);
  expect(requestBodyList).toHaveLength(2);
  expect(requestBodyList[0]).toMatchObject({
    inquiryRegisterReqId: expect.any(String),
    inquiryText: toInquiryText(input),
    replyEmail: account.email,
  });
  expect(requestBodyList[1], '같은 요청 번호와 같은 본문으로 다시 보낸다').toEqual(requestBodyList[0]);

  await openInquiries(page);
  await expect(expandableRows(page), '서버에도 하나만 있다').toHaveText([toReceivedRowPattern(input)]);
});
