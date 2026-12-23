import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test, type Locator, type Page, type Request } from '@playwright/test';

import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import { registerClubsByApi, signupClubTestAccountThroughScreen } from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';

const API_PATH = {
  CLUBS: '/v1/clubs',
  MY_PARTICIPATION: '/v1/clubs/me/participation',
  FILE_TUS: '/v1/files/tus',
  FILE_PUBLIC: '/v1/files/public/',
  REFRESH: '/v1/auth/refresh',
  LOGIN: '/v1/auth/login',
} as const;

const TEXT = {
  CLUB_NAME_INVALID: '2~20자로 입력해 주세요',
  INTRODUCTION_INVALID: '어떤 모임인지 20자 이상 적어 주세요',
  REGION_REQUIRED: '모임 지역을 골라 주세요',
  MAX_MEMBER_COUNT_INVALID: '2~50명 사이로 정해 주세요',
  REGULAR_SCHEDULE_INVALID: '요일과 시간을 정해 주세요',
  REGULAR_SCHEDULE_LEGEND: '정기 일정 (선택)',
  JOIN_APPROVAL_PUBLIC_HELP: '찾기 · 초대 링크로 온 신청은 승인해요. 초대 코드로 온 사람은 바로 들어와요',
  FILE_INVALID: '10MB 이하 JPG · PNG · HEIC 사진을 골라 주세요',
  FACE_GUIDE: '이 모임을 보는 사람에게 보여요. 얼굴이 나온 사진은 피해 주세요',
  CROP_GUIDE: '끌어서 위치를 맞춰 주세요',
  IMAGE_UPLOAD_FAILED: '사진을 올리지 못했어요. 다시 골라 주세요',
  REGISTER_FAILED: '모임을 만들지 못했어요. 다시 시도해 주세요',
  UNKNOWN_RESULT_MESSAGE: '처리됐는지 확인하지 못했어요',
  PARTICIPATING_CLUB_COUNT_EXCEEDED: '모임은 10개까지 참여할 수 있어요',
  INVITE_SHARE_DIALOG_TITLE: '단톡방에 초대 링크를 올려 주세요',
  INVITE_SHARE_LATER: '나중에 하기',
  CLUB_HEADER_INFO: '모임원 1/20명 · 모임장 이투이',
} as const;

const SUCCESS_CODE = '000000';
const FIXTURE_DIR = path.join(__dirname, 'fixtures');
const MAX_UPLOAD_SIZE_BYTES = 10_485_760;
const DEFAULT_IMAGE_SRC_PATTERN = { representative: /thumbnail-0([1-8])\.png/, cover: /cover-0([1-8])\.png/ } as const;
const CLUB_HOME_PATH_PATTERN = /^\/clubs\/\d+$/;
const INTRODUCTION = '한 달에 네 권, 소설 위주로 읽고 수요일 밤에 만나 이야기해요.';

test.beforeEach(() => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(120_000);
});

const field = {
  main: (page: Page) => page.getByRole('main'),
  clubTypeCard: (page: Page, name: '정기 모임' | '한 번 모임') => field.main(page).getByRole('radio', { name, exact: true }),
  publicCard: (page: Page) => field.main(page).getByRole('radio', { name: /^공개/ }),
  privateCard: (page: Page) => field.main(page).getByRole('radio', { name: /^비공개/ }),
  clubName: (page: Page) => field.main(page).getByRole('textbox', { name: '모임 이름' }),
  introduction: (page: Page) => field.main(page).getByRole('textbox', { name: '소개' }),
  meetingMethod: (page: Page, name: '오프라인' | '온라인' | '둘 다') =>
    field.main(page).getByRole('radio', { name, exact: true }),
  sido: (page: Page) => field.main(page).getByRole('combobox', { name: '시·도' }),
  sigungu: (page: Page) => field.main(page).getByRole('combobox', { name: '구·군' }),
  repeatType: (page: Page, name: '정하지 않음' | '매주' | '격주' | '매월') =>
    field.main(page).getByRole('radio', { name, exact: true }),
  maxMemberCount: (page: Page) => field.main(page).getByRole('textbox', { name: '모임 정원' }),
  joinApproval: (page: Page) => field.main(page).getByRole('switch', { name: '가입 승인' }),
  joinQuestion: (page: Page) => field.main(page).getByRole('textbox', { name: '신청 질문 (선택)' }),
  chat: (page: Page) => field.main(page).getByRole('switch', { name: '모임 채팅' }),
  openChatUri: (page: Page) => field.main(page).getByRole('textbox', { name: '오픈채팅 링크 (선택)' }),
  representativeImage: (page: Page) => field.main(page).getByRole('img', { name: '대표 이미지', exact: true }),
  coverImage: (page: Page) => field.main(page).getByRole('img', { name: '커버 이미지', exact: true }),
  representativeImageChange: (page: Page) => field.main(page).getByRole('button', { name: '대표 이미지 바꾸기' }),
  coverImageChange: (page: Page) => field.main(page).getByRole('button', { name: '커버 이미지 바꾸기' }),
  cancel: (page: Page) => field.main(page).getByRole('link', { name: '취소', exact: true }),
  submit: (page: Page) => field.main(page).getByRole('button', { name: '모임 만들기', exact: true }),
};

async function openClubRegister(page: Page): Promise<void> {
  await page.goto('/clubs/new');
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: '모임 만들기', level: 1 })).toBeVisible();
}

async function chooseOption(page: Page, combobox: Locator, optionName: string): Promise<void> {
  await combobox.click();
  await page.getByRole('option', { name: optionName, exact: true }).click();
  await expect(combobox).toHaveText(optionName);
}

// 지역 목록은 서버가 정한다. 어떤 지역이 있는지 지어내지 않도록 목록의 첫 시·도와 그 첫 구·군을 고른다
async function chooseFirstRegion(page: Page): Promise<void> {
  await field.sido(page).click();
  const sidoName = (await page.getByRole('option').first().textContent())?.trim() ?? '';
  await page.getByRole('option', { name: sidoName, exact: true }).click();
  await expect(field.sido(page)).toHaveText(sidoName);
  await field.sigungu(page).click();
  const sigunguName = (await page.getByRole('option').first().textContent())?.trim() ?? '';
  await page.getByRole('option', { name: sigunguName, exact: true }).click();
  await expect(field.sigungu(page)).toHaveText(sigunguName);
}

// 모임을 만든 직후에는 공유 팝업이 모임 홈을 덮어 본문이 접근성 트리에서 빠지므로, 팝업을 닫은 뒤 본문을 본다
async function closeInviteShareDialog(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: TEXT.INVITE_SHARE_DIALOG_TITLE });
  await dialog.getByRole('button', { name: TEXT.INVITE_SHARE_LATER }).click();
  await expect(dialog).toBeHidden();
}

async function submitAndArriveAtClubHome(page: Page): Promise<void> {
  const registered = page.waitForResponse((response) => isPost(response, API_PATH.CLUBS));
  await field.submit(page).click();
  expect((await registered).status()).toBe(200);
  await expect(page).toHaveURL((url) => CLUB_HOME_PATH_PATTERN.test(url.pathname));
  await closeInviteShareDialog(page);
}

type ExpectedClubImage = { defaultImageId: number } | { fileId: string };

interface ExpectedClubImages {
  representative: ExpectedClubImage;
  cover: ExpectedClubImage;
}

// img 요소는 주소가 깨져도 alt 와 크기를 가진 채 보이므로, 어느 파일을 가리키는지와 실제로 불러왔는지를 따로 본다
async function expectClubImage(image: Locator, pattern: RegExp, expected: ExpectedClubImage): Promise<void> {
  await expect(image).toBeVisible();
  const src = decodeURIComponent((await image.getAttribute('src')) ?? '');
  if ('fileId' in expected) {
    expect(src.endsWith(`${API_PATH.FILE_PUBLIC}${expected.fileId}`), `올린 이미지의 공개 파일 주소: ${src}`).toBe(true);
  } else {
    expect(Number(pattern.exec(src)?.[1]), `기본 이미지 번호: ${src}`).toBe(expected.defaultImageId);
  }
  await expect
    .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth), { message: `불러온 이미지: ${src}` })
    .toBeGreaterThan(0);
}

async function expectClubHome(
  page: Page,
  clubName: string,
  visibilityLabel: '공개' | '비공개',
  images: ExpectedClubImages
): Promise<void> {
  const main = field.main(page);
  await expect(main.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
  await expect(main.getByText(visibilityLabel, { exact: true })).toBeVisible();
  await expect(main.getByText('정기', { exact: true })).toBeVisible();
  await expect(main.getByText(TEXT.CLUB_HEADER_INFO, { exact: true })).toBeVisible();
  await expectClubImage(field.representativeImage(page), DEFAULT_IMAGE_SRC_PATTERN.representative, images.representative);
  await expectClubImage(field.coverImage(page), DEFAULT_IMAGE_SRC_PATTERN.cover, images.cover);
}

function isClubRegisterRequest(request: Request): boolean {
  return request.method() === 'POST' && new URL(request.url()).pathname === API_PATH.CLUBS;
}

function countTusRequests(page: Page): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith(API_PATH.FILE_TUS)) count += 1;
  });
  return () => count;
}

async function readDefaultImageId(image: Locator, pattern: RegExp): Promise<number> {
  const matched = pattern.exec(decodeURIComponent((await image.getAttribute('src')) ?? ''));
  expect(matched, '기본 이미지 주소').not.toBeNull();
  return Number(matched![1]);
}

async function readDefaultImageIds(page: Page): Promise<ExpectedClubImages> {
  return {
    representative: {
      defaultImageId: await readDefaultImageId(field.representativeImage(page), DEFAULT_IMAGE_SRC_PATTERN.representative),
    },
    cover: { defaultImageId: await readDefaultImageId(field.coverImage(page), DEFAULT_IMAGE_SRC_PATTERN.cover) },
  };
}

test('필수 칸이 비면 모임 만들기가 비활성이다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  const submit = field.submit(page);

  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(TEXT.CLUB_NAME_INVALID);
  await field.clubName(page).fill('가');
  await field.clubName(page).blur();
  await expect(field.clubName(page)).toHaveAccessibleDescription(TEXT.CLUB_NAME_INVALID);
  await field.clubName(page).fill('수요일 밤 책수다');
  await expect(field.clubName(page)).toHaveAttribute('aria-invalid', 'false');
  await expect(submit).toBeEnabled();

  await field.publicCard(page).click();
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(TEXT.INTRODUCTION_INVALID);
  await field.introduction(page).fill('짧은 소개');
  await field.introduction(page).blur();
  await expect(field.introduction(page)).toHaveAccessibleDescription(new RegExp(`^${TEXT.INTRODUCTION_INVALID}`));
  await field.introduction(page).fill(INTRODUCTION);
  await expect(submit).toHaveAccessibleDescription(TEXT.REGION_REQUIRED);

  await field.sido(page).click();
  await page.keyboard.press('Escape');
  await expect(field.sido(page)).toHaveAccessibleDescription(TEXT.REGION_REQUIRED);
  await chooseFirstRegion(page);
  await expect(submit).toBeEnabled();

  await field.maxMemberCount(page).fill('1');
  await field.maxMemberCount(page).blur();
  await expect(field.maxMemberCount(page)).toHaveAccessibleDescription(TEXT.MAX_MEMBER_COUNT_INVALID);
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAccessibleDescription(TEXT.MAX_MEMBER_COUNT_INVALID);
  await field.maxMemberCount(page).fill('');
  await expect(submit).toBeDisabled();
  await field.maxMemberCount(page).fill('50');
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveAccessibleDescription('');
});

test('공개 여부에 따라 가입 승인과 채팅 기본값이 바뀐다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);

  await expect(field.privateCard(page)).toBeChecked();
  await expect(field.joinApproval(page)).not.toBeChecked();
  await expect(field.joinApproval(page)).toBeEnabled();
  await expect(field.joinQuestion(page)).toHaveCount(0);
  await expect(field.chat(page)).not.toBeChecked();
  await expect(field.openChatUri(page)).toBeVisible();

  await field.publicCard(page).click();
  await expect(field.joinApproval(page)).toBeChecked();
  await expect(field.joinApproval(page)).toBeDisabled();
  await expect(field.main(page).getByText(TEXT.JOIN_APPROVAL_PUBLIC_HELP, { exact: true })).toBeVisible();
  await expect(field.joinQuestion(page)).toBeVisible();
  await expect(field.chat(page)).toBeChecked();
  await expect(field.openChatUri(page)).toHaveCount(0);
  await field.privateCard(page).click();
  await expect(field.chat(page)).not.toBeChecked();
  await expect(field.openChatUri(page)).toBeVisible();
  await field.publicCard(page).click();
  await expect(field.chat(page)).toBeChecked();

  await field.chat(page).click();
  await expect(field.chat(page)).not.toBeChecked();
  await expect(field.openChatUri(page)).toBeVisible();
  await field.privateCard(page).click();
  await field.publicCard(page).click();
  await expect(field.chat(page)).not.toBeChecked();

  await field.privateCard(page).click();
  await expect(field.main(page).getByText(TEXT.JOIN_APPROVAL_PUBLIC_HELP, { exact: true })).toHaveCount(0);
  await field.joinApproval(page).click();
  await expect(field.joinApproval(page)).toBeChecked();
  await expect(field.joinQuestion(page)).toBeVisible();
  await field.publicCard(page).click();
  await field.privateCard(page).click();
  await expect(field.joinApproval(page)).toBeChecked();
  await field.joinApproval(page).click();
  await expect(field.joinQuestion(page)).toHaveCount(0);
});

test('정기 일정을 고르면 다음 날짜가 미리 보인다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  await field.clubName(page).fill('수요일 밤 책수다');
  const main = field.main(page);
  const nextDtLine = main.getByText(/^다음 날짜 /);

  await field.repeatType(page, '매주').click();
  await expect(field.submit(page)).toBeDisabled();
  await expect(field.submit(page)).toHaveAccessibleDescription(TEXT.REGULAR_SCHEDULE_INVALID);
  await chooseOption(page, main.getByRole('combobox', { name: '요일' }), '수요일');
  await chooseOption(page, main.getByRole('combobox', { name: '시작 시간' }), '오후 7:30');
  await chooseOption(page, main.getByRole('combobox', { name: '끝 시간' }), '오후 9:30');

  const wednesday = String.raw`\d{1,2}월 \d{1,2}일 \(수\)`;
  await expect(nextDtLine).toHaveText(new RegExp(`^다음 날짜 ${wednesday} · ${wednesday} · ${wednesday}$`));
  await expect(field.submit(page)).toBeEnabled();

  await chooseOption(page, main.getByRole('combobox', { name: '끝 시간' }), '오후 7:00');
  await expect(main.getByRole('combobox', { name: '끝 시간' })).toHaveAccessibleDescription(
    TEXT.REGULAR_SCHEDULE_INVALID
  );
  await expect(nextDtLine).toHaveCount(0);
  await expect(field.submit(page)).toBeDisabled();
  await expect(field.submit(page)).toHaveAccessibleDescription(TEXT.REGULAR_SCHEDULE_INVALID);
});

test('비공개는 이름만으로, 공개는 소개와 지역까지 넣어 만든다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  await field.clubName(page).fill('이투이 비공개 모임');
  const privateClubImages = await readDefaultImageIds(page);
  await submitAndArriveAtClubHome(page);
  await expectClubHome(page, '이투이 비공개 모임', '비공개', privateClubImages);

  await openClubRegister(page);
  await field.publicCard(page).click();
  await field.clubName(page).fill('이투이 공개 모임');
  await field.introduction(page).fill(INTRODUCTION);
  await chooseFirstRegion(page);
  const publicClubImages = await readDefaultImageIds(page);
  await submitAndArriveAtClubHome(page);
  await expectClubHome(page, '이투이 공개 모임', '공개', publicClubImages);
});

test('기본 이미지에서 모임 이미지를 고른다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  const representativeId = await readDefaultImageId(
    field.representativeImage(page),
    DEFAULT_IMAGE_SRC_PATTERN.representative
  );
  const coverId = await readDefaultImageId(field.coverImage(page), DEFAULT_IMAGE_SRC_PATTERN.cover);
  expect(coverId, '처음 고른 대표 · 커버는 같은 번호의 짝이다').toBe(representativeId);

  await field.coverImageChange(page).click();
  const dialog = page.getByRole('dialog', { name: '커버 이미지' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('tab', { name: '기본 이미지' })).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.getByRole('tab', { name: '올리기' })).toBeVisible();
  await expect(dialog.getByRole('radio')).toHaveCount(8);

  const nextCoverId = (coverId % 8) + 1;
  await dialog.getByRole('radio', { name: `기본 ${nextCoverId}`, exact: true }).click();
  await dialog.getByRole('button', { name: '저장', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(field.coverImage(page)).toHaveAttribute('src', new RegExp(`cover-0${nextCoverId}\\.png`));
  await expect(field.representativeImage(page)).toHaveAttribute(
    'src',
    new RegExp(`thumbnail-0${representativeId}\\.png`)
  );
});

test('사진을 올려 대표 이미지로 고른다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  await field.clubName(page).fill('사진 올린 모임');

  const tusCount = countTusRequests(page);
  await field.representativeImageChange(page).click();
  const dialog = page.getByRole('dialog', { name: '대표 이미지' });
  await dialog.getByRole('tab', { name: '올리기' }).click();
  await dialog.getByLabel('사진 파일').setInputFiles(path.join(FIXTURE_DIR, 'club-image-sample.png'));
  await expect(dialog.getByText(TEXT.CROP_GUIDE, { exact: true })).toBeVisible();
  await expect(dialog.getByRole('slider', { name: '확대' })).toBeVisible();
  await expect(dialog.getByText('미리보기 · 찾기 카드', { exact: true })).toBeVisible();
  await expect(dialog.getByText(TEXT.FACE_GUIDE, { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '저장', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(field.representativeImage(page)).toHaveAttribute('src', /^blob:/);
  const uploadedTusCount = tusCount();
  expect(uploadedTusCount, '정상 업로드의 요청을 같은 측정기가 센다').toBeGreaterThan(0);

  // HEIC 는 브라우저가 JPEG 로 바꿔 올린다. 커버 칸에서 형식 · 크기 거부 뒤 그 경로를 본다
  await field.coverImageChange(page).click();
  const coverDialog = page.getByRole('dialog', { name: '커버 이미지' });
  await coverDialog.getByRole('tab', { name: '올리기' }).click();
  const coverFileInput = coverDialog.getByLabel('사진 파일');
  const coverSave = coverDialog.getByRole('button', { name: '저장', exact: true });
  await coverFileInput.setInputFiles({ name: 'club.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') });
  await expect(coverDialog.getByText(TEXT.FILE_INVALID, { exact: true })).toBeVisible();
  await expect(coverSave).toBeDisabled();
  await coverFileInput.setInputFiles({
    name: 'too-large.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.alloc(MAX_UPLOAD_SIZE_BYTES + 1),
  });
  await expect(coverDialog.getByText(TEXT.FILE_INVALID, { exact: true })).toBeVisible();
  await expect(coverSave).toBeDisabled();
  expect(tusCount(), '형식 · 크기가 맞지 않으면 올리지 않는다').toBe(uploadedTusCount);

  await coverFileInput.setInputFiles({
    name: 'club-image-sample.heic',
    mimeType: 'image/heic',
    buffer: readFileSync(path.join(FIXTURE_DIR, 'club-image-sample.heic')),
  });
  await expect(coverDialog.getByText(TEXT.CROP_GUIDE, { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(coverDialog.getByText(TEXT.FILE_INVALID, { exact: true })).toHaveCount(0);
  await coverSave.click();
  await expect(coverDialog).toHaveCount(0);
  await expect(field.coverImage(page)).toHaveAttribute('src', /^blob:/);

  const registered = page.waitForRequest(isClubRegisterRequest);
  await submitAndArriveAtClubHome(page);
  const body = (await registered).postDataJSON() as {
    representativeImage: { defaultImageId: number | null; fileId: string | null };
    coverImage: { defaultImageId: number | null; fileId: string | null };
  };
  expect(body.representativeImage.defaultImageId).toBeNull();
  expect(body.representativeImage.fileId).toEqual(expect.any(String));
  expect(body.coverImage.fileId).toEqual(expect.any(String));
  await expectClubHome(page, '사진 올린 모임', '비공개', {
    representative: { fileId: body.representativeImage.fileId! },
    cover: { fileId: body.coverImage.fileId! },
  });
});

test('이미지 올리기가 실패해도 기본 이미지로 만든다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  await field.clubName(page).fill('기본 이미지 모임');
  const representativeId = await readDefaultImageId(
    field.representativeImage(page),
    DEFAULT_IMAGE_SRC_PATTERN.representative
  );

  // 파일 서비스가 업로드 도중 끊기는 상황은 실서버로 원할 때 만들 수 없다. 업로드 생성(POST)은 그대로 보내고 내용 전송(PATCH)만 끊는다
  await page.route(
    (url) => url.pathname.startsWith(API_PATH.FILE_TUS),
    (route) => (route.request().method() === 'PATCH' ? route.abort('failed') : route.continue())
  );
  await field.representativeImageChange(page).click();
  const dialog = page.getByRole('dialog', { name: '대표 이미지' });
  await dialog.getByRole('tab', { name: '올리기' }).click();
  await dialog.getByLabel('사진 파일').setInputFiles(path.join(FIXTURE_DIR, 'club-image-sample.jpg'));
  await expect(dialog.getByText(TEXT.CROP_GUIDE, { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '저장', exact: true }).click();

  await expect(dialog).toHaveCount(0);
  await expect(field.main(page).getByText(TEXT.IMAGE_UPLOAD_FAILED, { exact: true })).toBeVisible();
  await expect(field.representativeImage(page)).toHaveAttribute(
    'src',
    new RegExp(`thumbnail-0${representativeId}\\.png`)
  );
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  const defaultImages = await readDefaultImageIds(page);

  const registered = page.waitForRequest(isClubRegisterRequest);
  await submitAndArriveAtClubHome(page);
  const body = (await registered).postDataJSON() as { representativeImage: { defaultImageId: number | null } };
  expect(body.representativeImage.defaultImageId).toBe(representativeId);
  await expectClubHome(page, '기본 이미지 모임', '비공개', defaultImages);
});

test('저장 실패 시 입력이 남는다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  await field.publicCard(page).click();
  await field.clubName(page).fill('수요일 밤 책수다');
  await field.introduction(page).fill(INTRODUCTION);
  await chooseFirstRegion(page);
  const sidoName = await field.sido(page).textContent();

  // 실서버로 5xx 를 만들 수단이 없어 만들기 요청 하나만 500 봉투로 바꾼다
  await page.route(
    `**${API_PATH.CLUBS}`,
    (route) => route.fulfill({ status: 500, json: { code: '900000', message: 'server error', data: null } }),
    { times: 1 }
  );
  await field.submit(page).click();
  await expect(page.getByText(TEXT.REGISTER_FAILED, { exact: true })).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/new');
  await expect(field.publicCard(page)).toBeChecked();
  await expect(field.clubName(page)).toHaveValue('수요일 밤 책수다');
  await expect(field.introduction(page)).toHaveValue(INTRODUCTION);
  await expect(field.sido(page)).toHaveText(sidoName ?? '');
  await expect(field.submit(page)).toBeEnabled();
  const defaultImages = await readDefaultImageIds(page);

  await submitAndArriveAtClubHome(page);
  await expectClubHome(page, '수요일 밤 책수다', '공개', defaultImages);
});

test('응답이 끊겨도 모임이 두 번 생기지 않는다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  await field.clubName(page).fill('한 번만 생기는 모임');

  // 응답을 잃는 상황은 실서버로 만들 수 없다. 서버에는 실제로 보내 모임을 만들게 하고 브라우저에는 응답을 주지 않는다
  let firstResult: { status: number; code: string } | null = null;
  await page.route(
    `**${API_PATH.CLUBS}`,
    async (route) => {
      const fetched = await route.fetch();
      firstResult = { status: fetched.status(), code: ((await fetched.json()) as { code: string }).code };
      await route.abort('failed');
    },
    { times: 1 }
  );
  await field.submit(page).click();

  await expect
    .poll(() => firstResult, { message: '첫 요청은 서버가 실제로 처리해 모임을 만들었다' })
    .toEqual({ status: 200, code: SUCCESS_CODE });
  const retry = page.getByRole('button', { name: '다시 확인' });
  await expect(page.getByText(TEXT.UNKNOWN_RESULT_MESSAGE, { exact: true })).toBeVisible();
  await expect(retry).toBeVisible();
  await expect(field.clubName(page)).toBeDisabled();

  const participation = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' && new URL(response.url()).pathname === API_PATH.MY_PARTICIPATION
  );
  const retried = page.waitForResponse((response) => isPost(response, API_PATH.CLUBS));
  await retry.click();
  expect((await retried).status()).toBe(200);
  await expect(page).toHaveURL((url) => CLUB_HOME_PATH_PATTERN.test(url.pathname));
  await closeInviteShareDialog(page);
  const participationBody = (await (await participation).json()) as { data: { participatingClubCount: number } };
  expect(participationBody.data.participatingClubCount, '같은 요청 번호로 다시 보내도 모임은 하나다').toBe(1);
});

test('입력 중에 떠나면 경고한다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  await field.clubName(page).click();
  await field.clubName(page).fill('떠나기 전 모임');

  const dialogTypeList: string[] = [];
  page.once('dialog', async (dialog) => {
    dialogTypeList.push(dialog.type());
    await dialog.dismiss();
  });
  await field.cancel(page).click();
  await expect.poll(() => dialogTypeList).toEqual(['beforeunload']);
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/new');
  await expect(field.clubName(page)).toHaveValue('떠나기 전 모임');

  page.once('dialog', async (dialog) => {
    dialogTypeList.push(dialog.type());
    await dialog.accept();
  });
  await field.cancel(page).click();
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  expect(dialogTypeList).toEqual(['beforeunload', 'beforeunload']);
});

test('모임 만들기는 로그인 뒤 열리고 만료 뒤 새로고침으로 복구된다', async ({ page }, testInfo) => {
  const testAccount = await signupClubTestAccountThroughScreen(page, testInfo);
  await page.context().clearCookies();

  await page.goto('/clubs/new');
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === '/clubs/new');
  await waitForHydration(page);
  await page.getByLabel('이메일', { exact: true }).fill(testAccount.account.email);
  await page.getByLabel('비밀번호', { exact: true }).fill(testAccount.account.password);
  const login = page.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  expect((await login).status()).toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/new');
  await expect(page.getByRole('heading', { name: '모임 만들기', level: 1 })).toBeVisible();

  // 액세스 토큰은 메모리에만 있어 새로고침이 곧 액세스 만료 상태다
  let refreshCount = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === API_PATH.REFRESH) refreshCount += 1;
  });
  await page.reload();
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/new');
  await expect(page.getByRole('heading', { name: '모임 만들기', level: 1 })).toBeVisible();
  expect(refreshCount).toBe(1);
});

test('375 폭에서 가로 스크롤이 없다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  // 화면 위에서부터의 칸 순서다
  const orderedFieldList = (target: Page): Locator[] => [
    field.clubTypeCard(target, '정기 모임'),
    field.publicCard(target),
    field.clubName(target),
    field.representativeImageChange(target),
    field.introduction(target),
    field.meetingMethod(target, '오프라인'),
    field.sido(target),
    field.repeatType(target, '정하지 않음'),
    field.maxMemberCount(target),
    field.joinApproval(target),
    field.chat(target),
    field.openChatUri(target),
    field.submit(target),
  ];
  const readTopList = async (target: Page) => {
    const topList: number[] = [];
    for (const locator of orderedFieldList(target)) {
      const box = await locator.boundingBox();
      expect(box, '칸이 그려져야 순서를 잴 수 있다').not.toBeNull();
      topList.push(box!.y);
    }
    return topList;
  };
  const toOrder = (topList: number[]) =>
    topList
      .map((top, index) => ({ top, index }))
      .sort((a, b) => a.top - b.top)
      .map(({ index }) => index);

  await page.setViewportSize({ width: 1440, height: 900 });
  await openClubRegister(page);
  const desktopOrder = toOrder(await readTopList(page));

  await page.setViewportSize({ width: 375, height: 812 });
  await openClubRegister(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow, '/clubs/new 의 가로 넘침(px)').toBe(0);
  const mobileOrder = toOrder(await readTopList(page));

  expect(desktopOrder).toEqual(orderedFieldList(page).map((_, index) => index));
  expect(mobileOrder).toEqual(desktopOrder);
});

test('온라인을 고르면 지역 칸이 사라진다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);

  await expect(field.meetingMethod(page, '오프라인')).toBeChecked();
  await expect(field.sido(page)).toBeVisible();
  await field.meetingMethod(page, '온라인').click();
  await expect(field.sido(page)).toHaveCount(0);
  await expect(field.sigungu(page)).toHaveCount(0);
  await field.meetingMethod(page, '둘 다').click();
  await expect(field.sido(page)).toBeVisible();
  await field.meetingMethod(page, '오프라인').click();

  // 바꾼 값을 처음 값으로 되돌렸으므로 저장하지 않은 입력이 없어 이탈 경고 없이 내 모임으로 간다
  const dialogTypeList: string[] = [];
  page.on('dialog', async (dialog) => {
    dialogTypeList.push(dialog.type());
    await dialog.dismiss();
  });
  await field.cancel(page).click();
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  expect(dialogTypeList).toEqual([]);
});

test('한 번 모임을 고르면 정기 일정 칸이 사라진다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);
  await openClubRegister(page);
  const main = field.main(page);
  const dayOfWeek = main.getByRole('combobox', { name: '요일' });

  await expect(field.clubTypeCard(page, '정기 모임')).toBeChecked();
  await expect(field.clubTypeCard(page, '한 번 모임')).not.toBeChecked();
  await field.clubName(page).fill('한 권 읽는 모임');
  await field.repeatType(page, '매주').click();
  await chooseOption(page, dayOfWeek, '수요일');
  await expect(field.submit(page)).toBeDisabled();
  await expect(field.submit(page)).toHaveAccessibleDescription(TEXT.REGULAR_SCHEDULE_INVALID);

  await field.clubTypeCard(page, '한 번 모임').click();
  await expect(field.clubTypeCard(page, '한 번 모임')).toBeChecked();
  await expect(main.getByText(TEXT.REGULAR_SCHEDULE_LEGEND, { exact: true })).toHaveCount(0);
  await expect(field.repeatType(page, '매주')).toHaveCount(0);
  await expect(dayOfWeek).toHaveCount(0);
  await expect(field.submit(page)).toBeEnabled();

  // 숨긴 정기 일정 값은 화면 상태에 남아 정기 모임으로 돌아오면 다시 보인다
  await field.clubTypeCard(page, '정기 모임').click();
  await expect(main.getByText(TEXT.REGULAR_SCHEDULE_LEGEND, { exact: true })).toBeVisible();
  await expect(field.repeatType(page, '매주')).toBeChecked();
  await expect(dayOfWeek).toHaveText('수요일');
  await expect(field.submit(page)).toBeDisabled();

  await field.clubTypeCard(page, '한 번 모임').click();
  const request = page.waitForRequest(isClubRegisterRequest);
  const registered = page.waitForResponse((response) => isPost(response, API_PATH.CLUBS));
  await field.submit(page).click();
  const response = await registered;
  expect(response.status()).toBe(200);
  const body = (await request).postDataJSON() as { clubType: string; regularSchedule: unknown };
  expect(body.clubType).toBe('ONE_TIME');
  expect(body.regularSchedule).toBeNull();
  const { clubId } = ((await response.json()) as { data: { clubId: number } }).data;
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/meetings/new`);
});

test('모임 10개에 참여 중이면 만들기로 들어오지 못한다', async ({ page }, testInfo) => {
  const testAccount = await signupClubTestAccountThroughScreen(page, testInfo);
  await registerClubsByApi(page, testAccount, 10);

  await page.goto('/clubs/new');
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  const toastRegion = page.getByRole('region', { name: /^Notifications/ });
  await expect(toastRegion.getByText(TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED, { exact: true })).toBeVisible();
  await expect(page.getByRole('main').getByText(TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED, { exact: true })).toBeVisible();
});
