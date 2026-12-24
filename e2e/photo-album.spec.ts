import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, type Locator, type Page, type Request, type Route, type TestInfo } from '@playwright/test';

import {
  expectLoggedIn,
  loginThroughScreen,
  readAccessExpiryWaitMs,
  submitLogin,
  waitForAccessExpired,
} from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import {
  loginAs,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { joinClubByInviteLinkByApi, signupClubTestAccountsByApi, updateClubMemberRoleByApi } from './helpers/club-member';
import { closeClubByApi } from './helpers/club-setting';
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
import {
  PHOTO_API_PATH,
  PHOTO_COLOR_LIST,
  PHOTO_OVERLAY,
  PHOTO_ROUTE,
  deletePhotoByApi,
  drawPhotoFile,
  expectPhotoColor,
  fillPhotoAlbumByApi,
  hidePhotoByApi,
  registerColorPhotosByApi,
  type PhotoColor,
  type PhotoFile,
} from './helpers/photo';
import { openMeeting } from './helpers/record';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  cancelMeetingByApi,
  getRemainingMs,
  waitForMeetingStat,
} from './helpers/rsvp';

const API_PATH = {
  COVER_IMAGE: (clubId: number) => `/v1/clubs/${clubId}/cover-image`,
} as const;

const ROUTE = {
  CLUB_REGISTER: '/clubs/new',
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  CLUB_SETTING: (clubId: number) => `/clubs/${clubId}/settings`,
} as const;

const TEXT = {
  CLUB_TABS: '모임 탭',
  VOTES_TAB: '투표',
  PHOTOS_TAB: '사진첩',
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',

  PHOTO_COUNT: (photoCount: number) => `사진 ${photoCount.toLocaleString('ko-KR')}장`,
  GROUP_PHOTO_COUNT: (photoCount: number) => `${photoCount}장`,
  OUTSIDE_MEETING: '회차 밖 사진',
  PHOTO_UPLOAD: '사진 올리기',
  MEETING_PHOTO_UPLOAD: '이 회차에 올리기',
  MORE: (photoCount: number) => `${photoCount}장 더 보기`,
  ALBUM_EMPTY: '모임에서 찍은 사진을 함께 모아요',
  PHOTO_COUNT_EXCEEDED: '사진첩이 가득 찼어요. 오래된 사진을 지우면 올릴 수 있어요',
  SECTION_FAILED: '잠시 문제가 생겼어요',
  SECTION_RETRY: '다시 시도',
  CLUB_CLOSED: '끝난 모임이에요',
  HIDDEN_PHOTO: '숨긴 사진',

  PHOTO_SELECT: '사진 고르기',
  SELECTED_COUNT: (photoCount: number) => `${photoCount}/20장`,
  SELECTED_PHOTO_DELETE: (photoNo: number) => `${photoNo}번째 사진 빼기`,
  MEETING_SELECT: '어느 회차 사진인가요?',
  PHOTO_REQUIRED: '사진을 골라 주세요',
  PHOTO_COUNT_LIMITED: '한 번에 20장까지 올릴 수 있어요',
  PHOTO_EXCLUDED: (photoCount: number) =>
    `${photoCount}장은 올릴 수 없는 사진이라 뺐어요(20MB 이하 JPG · PNG · HEIC)`,
  CANCEL: '취소',
  UPLOAD: '올리기',
  UPLOAD_RETRY: '다시 올리기',
  UPLOAD_PROGRESS: (totalCount: number, uploadedCount: number) => `${totalCount}장 중 ${uploadedCount}장 올림`,
  UPLOAD_FAILED: '실패',
  UPLOADED: (photoCount: number) => `사진 ${photoCount}장을 올렸어요`,
  UPLOAD_FAILED_COUNT: (photoCount: number) => `${photoCount}장을 올리지 못했어요. 다시 골라 올려 주세요`,
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
  RETRY: '다시 확인',

  PHOTO_ORDER: (photoNo: number, photoCount: number) => `${photoNo} / ${photoCount}`,
  PREV_PHOTO: '이전 사진',
  NEXT_PHOTO: '다음 사진',
  PHOTO_MENU: '사진 메뉴',
  CLOSE: '닫기',
  SAVE: '저장',
  PHOTO_SAVED: '사진을 저장했어요',
  PHOTO_NOT_FOUND: '지워진 사진이에요',

  DELETE: '지우기',
  HIDE: '숨기기',
  UNHIDE: '다시 보이기',
  DELETE_ALERT_TITLE: '이 사진을 지울까요?',
  DELETE_ALERT_DESCRIPTION: '사진첩에서 바로 사라져요.',
  BACK: '돌아가기',
  PHOTO_DELETED: '사진을 지웠어요',
  PHOTO_HIDDEN: '사진을 숨겼어요',
  PHOTO_UNHIDDEN: '사진을 다시 보이게 했어요',
  HIDDEN_PHOTO_GUIDE: '숨긴 사진이에요. 모임 관리자와 올린 사람만 볼 수 있어요',

  NEXT_MEETING: '다음 모임',
  RECENT_PHOTO: '최근 사진',
  ALBUM_LINK: '사진첩 보기',
  MEETING_PHOTO_COUNT: (photoCount: number) => `이 회차 사진 ${photoCount}장`,
  MEETING_PHOTO_LINK: '사진 보기',

  COVER_IMAGE: '커버 이미지',
  COVER_IMAGE_CHANGE_IN_HOME: '이미지 바꾸기',
  COVER_IMAGE_CHANGE: '커버 이미지 바꾸기',
  COVER_IMAGE_CHANGED: '커버 이미지를 바꿨어요',
  DEFAULT_IMAGE_TAB: '기본 이미지',
  ALBUM_TAB: '사진첩에서',
  UPLOAD_TAB: '올리기',
  CROP_GUIDE: '끌어서 위치를 맞춰 주세요',
} as const;

const ERROR_CODE = { CLUB_MEMBER_REQUIRED: '200014' } as const;

// signupClubTestAccountThroughScreen 이 모임장에게 주는 닉네임이다
const LEADER_NICKNAME = '이투이';
const [HANEUL, BADA] = ['하늘이투이', '바다이투이'] as const;
const BOOK_TITLE_LIST = ['첫 회차의 책', '둘째 회차의 책'] as const;
const PHOTO_NAME_PATTERN = /님이 .*\d{1,2}월 \d{1,2}일에 올린 사진$/;
const PHOTO_ORDER_PATTERN = /^\d+ \/ \d+$/;
const PHOTO_GROUP_NAME_PATTERN = /^(\d+회차 · |회차 밖 사진)/;
const PHOTO_COUNT_PATTERN = /^사진 [\d,]+장$/;
const FIRST_SHOWN_PHOTO_COUNT = 12;
const MAX_ALBUM_PHOTO_COUNT = 1000;
const CLUB_IMAGE_MAX_UPLOAD_SIZE_BYTES = 10_485_760;
const PHOTO_MAX_UPLOAD_SIZE_BYTES = 20_971_520;
const TEST_TIMEOUT_MS = 240_000;
const ALBUM_FILL_TIMEOUT_MS = 300_000;
const PREPARATION_TIMEOUT_MS = 300_000;
// HEIC 는 디코더를 내려받아 풀어서 오래 걸린다
const DECODE_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 60_000;
const TOAST_TIMEOUT_MS = 15_000;
const HEIC_FILE: PhotoFile = {
  name: 'club-image-sample.heic',
  mimeType: 'image/heic',
  buffer: readFileSync(path.join(__dirname, 'fixtures', 'club-image-sample.heic')),
};
// 형식 검사는 통과하고 풀 때 실패한다
const BROKEN_HEIC_FILE: PhotoFile = {
  name: 'not-a-photo.heic',
  mimeType: 'image/heic',
  buffer: Buffer.from('확장자만 HEIC 인 글 파일'),
};

const STARTED_CLUB_KEY_LIST = ['grouped', 'uploaded', 'full', 'viewed', 'linked', 'headed'] as const;

interface PhotoClub {
  leader: ClubTestAccount;
  apiPage: Page;
  clubId: number;
}

interface StartedClub {
  clubId: number;
  // 만든 순서가 회차 번호이고 둘 다 같은 때에 시작한다
  meetingList: readonly RegisteredMeeting[];
}

interface Preparation {
  leader: ClubTestAccount;
  member: ClubTestAccount;
  startDtm: string;
  startedClubs: Record<(typeof STARTED_CLUB_KEY_LIST)[number], StartedClub>;
}

let preparation: Preparation;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

// 사진은 시작 시각이 실제로 지난 회차에만 붙는다. 회차를 맨 앞에서 만들고 그 회차를 쓰는 시험을 맨 끝에 두면 다른 시험이 도는 동안 그 시각이 가까워진다
test.beforeAll(async ({ browser }, testInfo) => {
  test.setTimeout(PREPARATION_TIMEOUT_MS);
  const openPage = async () => (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  const [signupPage, apiPage] = [await openPage(), await openPage()];
  const leader = await signupClubTestAccountThroughScreen(signupPage, testInfo);
  const [member] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [HANEUL]);
  const clubIdList = await registerClubsByApi(apiPage, leader, STARTED_CLUB_KEY_LIST.length);
  await joinClubByInviteLinkByApi(apiPage, leader, clubIdList[STARTED_CLUB_KEY_LIST.indexOf('viewed')], [member]);

  // 눈금까지 남은 시간이 준비보다 짧지 않도록 가입과 모임 만들기를 마친 뒤에 일시를 정한다
  const startedDtms = buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm());
  const startedClubs = {} as Preparation['startedClubs'];
  for (const [index, key] of STARTED_CLUB_KEY_LIST.entries()) {
    const clubId = clubIdList[index];
    const meetingList: RegisteredMeeting[] = [];
    for (const bookTitle of BOOK_TITLE_LIST) {
      meetingList.push(await registerMeetingWithDtmsByApi(apiPage, leader, clubId, { bookTitle }, startedDtms));
    }
    startedClubs[key] = { clubId, meetingList };
  }
  preparation = { leader, member, startDtm: startedDtms.startDtm, startedClubs };
  await Promise.all([signupPage, apiPage].map((page) => page.context().close()));
});

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

// 끝나면 page 는 모임장으로 로그인한 화면이다
async function prepareClub(page: Page, openOtherPage: () => Promise<Page>, testInfo: TestInfo): Promise<PhotoClub> {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  return { leader, apiPage, clubId };
}

async function joinMembersByApi(
  { leader, apiPage, clubId }: PhotoClub,
  testInfo: TestInfo,
  nicknameList: readonly string[]
): Promise<ClubTestAccount[]> {
  const memberList = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, nicknameList);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, memberList);
  return memberList;
}

async function waitForStarted(apiPage: Page, { clubId, meetingList }: StartedClub): Promise<void> {
  const { leader, startDtm } = preparation;
  test.setTimeout(test.info().timeout + getRemainingMs(startDtm));
  for (const { meetingId } of meetingList) {
    await waitForMeetingStat(apiPage, leader, clubId, meetingId, { meetingStat: 'RECORD_OPEN', dtm: startDtm });
  }
}

const mainOf = (page: Page): Locator => page.getByRole('main');

const buttonOf = (scope: Locator, name: string): Locator => scope.getByRole('button', { name, exact: true });

const photoUpload = (page: Page): Locator => buttonOf(mainOf(page), TEXT.PHOTO_UPLOAD);

const photoCount = (page: Page, name: string | RegExp): Locator =>
  mainOf(page).getByRole('heading', { name, level: 2, exact: true });

const photoGroups = (page: Page): Locator => mainOf(page).getByRole('region', { name: PHOTO_GROUP_NAME_PATTERN });

const photoGroup = (page: Page, title: string): Locator =>
  photoGroups(page).filter({ has: page.getByText(title, { exact: true }) });

const photoGroupLink = (page: Page, title: string): Locator =>
  photoGroup(page, title).getByRole('link', { name: title });

const photoCells = (scope: Locator): Locator => scope.getByRole('button', { name: PHOTO_NAME_PATTERN });

const uploadDialog = {
  root: (page: Page) => page.getByRole('dialog', { name: TEXT.PHOTO_UPLOAD, exact: true }),
  button: (page: Page, name: string) => buttonOf(uploadDialog.root(page), name),
  text: (page: Page, text: string | RegExp) => visibleText(uploadDialog.root(page), text),
  meeting: (page: Page) => uploadDialog.root(page).getByRole('combobox', { name: TEXT.MEETING_SELECT, exact: true }),
  selectedPhotos: (page: Page) => uploadDialog.root(page).getByRole('listitem'),
  selectedPhotoDeletes: (page: Page) => uploadDialog.root(page).getByRole('button', { name: /^\d+번째 사진 빼기$/ }),
} as const;

// 원문이 이 대화상자의 이름을 정하지 않아 '{n} / {전체}' 로 찾는다
const photoViewer = (page: Page): Locator =>
  page.getByRole('dialog').filter({ has: page.getByText(PHOTO_ORDER_PATTERN) });

const viewerImage = (page: Page): Locator => photoViewer(page).locator('img').filter({ visible: true });

const photoMenu = (page: Page): Locator => buttonOf(photoViewer(page), TEXT.PHOTO_MENU);

const menuItem = (page: Page, name: string): Locator => page.getByRole('menuitem', { name, exact: true });

const deleteAlert = (page: Page): Locator => page.getByRole('alertdialog', { name: TEXT.DELETE_ALERT_TITLE });

const toMeetingTitle = (meetingNo: number, { requestBody }: RegisteredMeeting): string =>
  `${meetingNo}회차 · ${toDtText(requestBody.startDtm)} · ${requestBody.bookTitle}`;

const toCaption = (nickname: string, meetingText: string): string =>
  `${nickname} · ${toDtText(getKstNow())} · ${meetingText}`;

async function openAlbum(page: Page, clubId: number, name: string): Promise<void> {
  await page.goto(PHOTO_ROUTE.PHOTOS(clubId));
  await waitForHydration(page);
  await expect(photoCount(page, name)).toBeVisible();
}

async function openEmptyAlbum(page: Page, clubId: number): Promise<void> {
  await page.goto(PHOTO_ROUTE.PHOTOS(clubId));
  await waitForHydration(page);
  await expect(visibleText(mainOf(page), TEXT.ALBUM_EMPTY)).toBeVisible();
}

async function openClubHome(page: Page, clubId: number): Promise<void> {
  await page.goto(ROUTE.CLUB_HOME(clubId));
  await waitForHydration(page);
  await expect(mainOf(page).getByRole('region', { name: TEXT.NEXT_MEETING, exact: true })).toBeVisible();
}

async function expectCells(scope: Locator, colorList: readonly PhotoColor[]): Promise<void> {
  const cells = photoCells(scope);
  await expect(cells).toHaveCount(colorList.length);
  for (const [index, color] of colorList.entries()) await expectPhotoColor(cells.nth(index), color);
}

async function openUploadDialog(page: Page): Promise<void> {
  await photoUpload(page).click();
  await expect(uploadDialog.button(page, TEXT.PHOTO_SELECT)).toBeEnabled();
}

async function selectPhotos(page: Page, photoFileList: readonly PhotoFile[]): Promise<void> {
  const chooserPromise = page.waitForEvent('filechooser');
  await uploadDialog.button(page, TEXT.PHOTO_SELECT).click();
  const chooser = await chooserPromise;
  expect(chooser.isMultiple(), '한 번에 여러 장을 고를 수 있다').toBe(true);
  await chooser.setFiles([...photoFileList]);
}

async function expectSelectedCount(page: Page, count: number): Promise<void> {
  await expect(uploadDialog.selectedPhotoDeletes(page)).toHaveCount(count, { timeout: DECODE_TIMEOUT_MS });
  await expect(uploadDialog.text(page, TEXT.SELECTED_COUNT(count))).toBeVisible();
}

async function expectViewer(
  page: Page,
  { photoNo, count, color, caption }: { photoNo: number; count: number; color: PhotoColor; caption?: string }
): Promise<void> {
  await expect(visibleText(photoViewer(page), TEXT.PHOTO_ORDER(photoNo, count))).toBeVisible();
  await expectPhotoColor(viewerImage(page), color);
  if (caption !== undefined) await expect(visibleText(photoViewer(page), caption)).toBeVisible();
}

async function closeViewer(page: Page): Promise<void> {
  await buttonOf(photoViewer(page), TEXT.CLOSE).click();
  await expect(photoViewer(page)).toHaveCount(0);
}

async function submitAndExpectOk(
  page: Page,
  button: Locator,
  method: 'PUT' | 'DELETE',
  isTarget: (pathname: string) => boolean
): Promise<Request> {
  const received = page.waitForResponse(
    (response) => response.request().method() === method && isTarget(new URL(response.url()).pathname)
  );
  await button.click();
  const response = await received;
  expect(response.status(), `${method} ${new URL(response.url()).pathname} 응답`).toBe(200);
  return response.request();
}

async function chooseMenuItem(page: Page, name: string): Promise<void> {
  await photoMenu(page).click();
  await submitAndExpectOk(page, menuItem(page, name), 'PUT', (pathname) => /\/photos\/\d+\/hidden$/.test(pathname));
}

// 앞 토스트가 남아 있으면 다음 토스트가 뜨지 않아도 통과한다
async function waitForToastGone(page: Page, message: string): Promise<void> {
  await expect(visibleText(page, message)).toHaveCount(0, { timeout: TOAST_TIMEOUT_MS });
}

async function deleteThroughAlert(page: Page): Promise<void> {
  await waitForToastGone(page, TEXT.PHOTO_DELETED);
  await photoMenu(page).click();
  await menuItem(page, TEXT.DELETE).click();
  await submitAndExpectOk(page, buttonOf(deleteAlert(page), TEXT.DELETE), 'DELETE', (pathname) =>
    /\/photos\/\d+$/.test(pathname)
  );
  await expect(visibleText(page, TEXT.PHOTO_DELETED)).toBeVisible();
}

const isTusRequest = (request: Request): boolean =>
  new URL(request.url()).pathname.startsWith(PHOTO_API_PATH.FILE_TUS);

// 업로드를 만드는 POST 만 파일 이름을 싣는다. 사진은 한 장씩 올라가므로 다음 POST 가 올 때까지의 PATCH 는 그 사진의 것이다
function readTusFilename(request: Request): string {
  const encoded = /(?:^|,)\s*filename ([^,\s]+)/.exec(request.headers()['upload-metadata'] ?? '')?.[1] ?? '';
  return Buffer.from(encoded, 'base64').toString('utf8');
}

async function routePhotoPatch(page: Page, photoName: string, handle: (route: Route) => Promise<void>): Promise<void> {
  let isTargetPhoto = false;
  await page.route(
    (url) => url.pathname.startsWith(PHOTO_API_PATH.FILE_TUS),
    async (route) => {
      const request = route.request();
      if (request.method() === 'POST') isTargetPhoto = readTusFilename(request) === photoName;
      if (request.method() === 'PATCH' && isTargetPhoto) return handle(route);
      await route.fallback();
    }
  );
}

// HEIC 를 푸는 디코더는 처음 쓸 때 내려받는다. 그 응답을 붙잡아 두면 HEIC 는 놓아줄 때까지 푸는 중이다. 청크의 이름은 빌드마다 달라 내용으로 가린다
async function holdHeicDecoder(page: Page): Promise<{ isHeld: () => boolean; release: () => void }> {
  let isHeld = false;
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname.startsWith('/_next/static/'),
    async (route) => {
      if (route.request().resourceType() !== 'script') return route.fallback();
      const response = await route.fetch();
      if ((await response.body()).includes('libheif')) {
        isHeld = true;
        await released;
      }
      await route.fulfill({ response });
    }
  );
  return { isHeld: () => isHeld, release };
}

test('모임원이 아니면 사진첩을 볼 수 없다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['red']);
  await openClubHome(page, clubId);
  const tabs = page.getByRole('navigation', { name: TEXT.CLUB_TABS }).getByRole('link');
  const tabNameList = await tabs.allInnerTexts();
  expect(tabNameList.indexOf(TEXT.PHOTOS_TAB), '투표 다음이 사진첩이다').toBe(tabNameList.indexOf(TEXT.VOTES_TAB) + 1);
  const photosTab = tabs.filter({ hasText: TEXT.PHOTOS_TAB });
  await photosTab.click();
  await expect(page).toHaveURL((url) => url.pathname === PHOTO_ROUTE.PHOTOS(clubId));
  await expect(photosTab).toHaveAttribute('aria-current', 'page');
  await expect(photoCount(page, TEXT.PHOTO_COUNT(1))).toBeVisible();
  await expect(photoCells(mainOf(page))).toHaveCount(1);

  const guestPage = await openOtherPage();
  const [guest] = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, [HANEUL]);
  await loginAs(guestPage, guest);
  const received = guestPage.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname === PHOTO_API_PATH.PHOTOS(clubId) &&
      response.status() !== 401
  );
  await guestPage.goto(PHOTO_ROUTE.PHOTOS(clubId));
  const response = await received;
  expect({ status: response.status(), code: ((await response.json()) as { code: string }).code }).toEqual({
    status: 403,
    code: ERROR_CODE.CLUB_MEMBER_REQUIRED,
  });
  await expect(guestPage.getByRole('heading', { name: TEXT.CLUB_MEMBER_REQUIRED, level: 1 })).toBeVisible();
  await expect(guestPage.getByRole('navigation', { name: TEXT.CLUB_TABS })).toHaveCount(0);
  await expect(guestPage.getByRole('link', { name: TEXT.PHOTOS_TAB, exact: true })).toHaveCount(0);
  await expect(photoCells(guestPage.locator('body'))).toHaveCount(0);
});

test('사진이 없으면 처음 화면이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  await openEmptyAlbum(page, clubId);
  await expect(photoUpload(page)).toBeEnabled();
  await expect(photoCount(page, PHOTO_COUNT_PATTERN)).toHaveCount(0);
  await expect(photoGroups(page)).toHaveCount(0);

  await registerColorPhotosByApi(apiPage, leader, clubId, ['red']);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(1));
  await expect(photoGroups(page), '사진이 있으면 같은 선택자로 묶음이 잡힌다').toHaveCount(1);
  await expect(visibleText(mainOf(page), TEXT.ALBUM_EMPTY)).toHaveCount(0);
});

test('한 번에 20장까지 고른다', async ({ page, openOtherPage }, testInfo) => {
  const { apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  await openEmptyAlbum(page, clubId);
  await openUploadDialog(page);
  const upload = uploadDialog.button(page, TEXT.UPLOAD);

  await expect(upload).toBeDisabled();
  await expect(uploadDialog.text(page, TEXT.PHOTO_REQUIRED)).toBeVisible();
  await expect(uploadDialog.text(page, TEXT.SELECTED_COUNT(0))).toBeVisible();
  await expect(uploadDialog.selectedPhotoDeletes(page)).toHaveCount(0);
  await expect(uploadDialog.meeting(page), '지난 회차가 없다').toHaveText(TEXT.OUTSIDE_MEETING);
  await uploadDialog.meeting(page).click();
  await expect(page.getByRole('option')).toHaveText([TEXT.OUTSIDE_MEETING]);
  await page.getByRole('option', { name: TEXT.OUTSIDE_MEETING, exact: true }).click();

  const photoFile = await drawPhotoFile(apiPage, 'red');
  await selectPhotos(
    page,
    Array.from({ length: 21 }, (_, index) => ({ ...photoFile, name: `photo-${index + 1}.jpg` }))
  );
  await expectSelectedCount(page, 20);
  await expect(uploadDialog.text(page, TEXT.PHOTO_COUNT_LIMITED)).toBeVisible();
  await expect(upload).toBeEnabled();
  await expect(uploadDialog.text(page, TEXT.PHOTO_REQUIRED)).toHaveCount(0);

  await uploadDialog.button(page, TEXT.SELECTED_PHOTO_DELETE(20)).click();
  await expectSelectedCount(page, 19);
  await expect(uploadDialog.text(page, TEXT.PHOTO_COUNT_LIMITED), '빼면 안내가 없어진다').toHaveCount(0);
});

test('올릴 수 없는 사진은 빠진다', async ({ page, openOtherPage }, testInfo) => {
  const { apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const [redFile, greenFile] = [
    await drawPhotoFile(apiPage, 'red'),
    await drawPhotoFile(apiPage, 'green', 'green.png'),
  ];
  // JPEG 는 그림이 끝난 뒤의 바이트를 무시하므로 뒤를 채워 크기만 늘린다. 모임 이미지의 상한 10MB 를 넘고 사진의 상한 20MB 아래다
  const overClubImageLimitFile: PhotoFile = {
    ...redFile,
    name: 'over-10mb.jpg',
    buffer: Buffer.concat([redFile.buffer, Buffer.alloc(CLUB_IMAGE_MAX_UPLOAD_SIZE_BYTES)]),
  };
  const excludedFileList: PhotoFile[] = [
    { name: 'photo.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') },
    { ...redFile, name: 'over-20mb.jpg', buffer: Buffer.alloc(PHOTO_MAX_UPLOAD_SIZE_BYTES + 1) },
    BROKEN_HEIC_FILE,
  ];
  await openEmptyAlbum(page, clubId);
  await openUploadDialog(page);

  await selectPhotos(page, [greenFile, excludedFileList[0], overClubImageLimitFile, ...excludedFileList.slice(1), HEIC_FILE]);
  await expect(uploadDialog.text(page, TEXT.PHOTO_EXCLUDED(excludedFileList.length))).toBeVisible({
    timeout: DECODE_TIMEOUT_MS,
  });
  await expectSelectedCount(page, 3);
  const selectedPhotos = uploadDialog.selectedPhotos(page);
  await expect(selectedPhotos).toHaveCount(3);
  await expectPhotoColor(selectedPhotos.nth(0), 'green');
  await expectPhotoColor(selectedPhotos.nth(1), 'red');
  await expect
    .poll(
      () => selectedPhotos.nth(2).locator('img').evaluate((element) => (element as HTMLImageElement).naturalWidth),
      { message: '진짜 HEIC 는 풀어서 보인다', timeout: DECODE_TIMEOUT_MS }
    )
    .toBeGreaterThan(0);
  await expect(uploadDialog.button(page, TEXT.UPLOAD)).toBeEnabled();
});

test('일부가 실패하면 실패만 표시한다', async ({ page, openOtherPage }, testInfo) => {
  const { apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const photoFileList = [
    await drawPhotoFile(apiPage, 'red'),
    await drawPhotoFile(apiPage, 'green'),
    await drawPhotoFile(apiPage, 'blue'),
  ];
  // 올리는 도중에 연결이 끊기는 상황은 실서버로 원할 때 만들 수 없다. 가운데 사진의 내용 전송만 끊는다
  let abortedCount = 0;
  await routePhotoPatch(page, 'green.jpg', async (route) => {
    abortedCount += 1;
    await route.abort('failed');
  });
  await openEmptyAlbum(page, clubId);
  await openUploadDialog(page);
  await selectPhotos(page, photoFileList);
  await expectSelectedCount(page, 3);

  await uploadDialog.button(page, TEXT.UPLOAD).click();
  await expect(visibleText(page, TEXT.UPLOAD_FAILED_COUNT(1))).toBeVisible({ timeout: UPLOAD_TIMEOUT_MS });
  expect(abortedCount, '끊긴 사진을 스스로 다시 올리지 않는다').toBe(1);
  const selectedPhotos = uploadDialog.selectedPhotos(page);
  await expect(selectedPhotos, '올라간 사진은 팝업에서 빠진다').toHaveCount(1);
  await expect(visibleText(selectedPhotos, TEXT.UPLOAD_FAILED)).toBeVisible();
  await expectPhotoColor(selectedPhotos, 'green', PHOTO_OVERLAY.UPLOAD_FAILED);
  await expect(uploadDialog.text(page, TEXT.SELECTED_COUNT(0))).toBeVisible();
  await expect(uploadDialog.button(page, TEXT.UPLOAD)).toBeDisabled();
  await expect(uploadDialog.text(page, TEXT.PHOTO_REQUIRED)).toBeVisible();
  await expect(page.getByRole('button', { name: TEXT.UPLOAD_RETRY })).toHaveCount(0);

  await uploadDialog.button(page, TEXT.CANCEL).click();
  await expect(uploadDialog.root(page)).toHaveCount(0);
  await expect(photoCount(page, TEXT.PHOTO_COUNT(2)), '다 올라간 사진은 다시 열지 않아도 보인다').toBeVisible();
  await expectCells(photoGroup(page, TEXT.OUTSIDE_MEETING), ['blue', 'red']);
});

test('응답이 끊겨도 사진이 두 번 올라가지 않는다', async ({ page, openOtherPage }, testInfo) => {
  const { apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const photoFileList = [
    await drawPhotoFile(apiPage, 'red'),
    await drawPhotoFile(apiPage, 'green'),
    await drawPhotoFile(apiPage, 'blue'),
  ];
  await routePhotoPatch(page, 'red.jpg', (route) => route.abort('failed'));
  // 응답을 잃는 상황은 실서버로 만들 수 없다. 서버에는 실제로 보내 사진을 등록하게 하고 브라우저에는 첫 응답을 주지 않는다
  const requestBodyList: unknown[] = [];
  let lostStatus: number | null = null;
  await page.route(
    (url) => url.pathname === PHOTO_API_PATH.PHOTOS(clubId),
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      requestBodyList.push(route.request().postDataJSON());
      if (requestBodyList.length > 1) return route.fallback();
      lostStatus = (await route.fetch()).status();
      await route.abort('failed');
    }
  );
  await openEmptyAlbum(page, clubId);
  await openUploadDialog(page);
  await selectPhotos(page, photoFileList);
  await expectSelectedCount(page, 3);

  await uploadDialog.button(page, TEXT.UPLOAD).click();
  await expect(visibleText(page, TEXT.UNKNOWN_RESULT)).toBeVisible({ timeout: UPLOAD_TIMEOUT_MS });
  expect(lostStatus, '응답을 잃은 등록은 서버가 실제로 처리했다').toBe(200);
  expect(requestBodyList, '결과를 몰라도 남은 사진을 이어서 올린다').toHaveLength(2);
  await expect(uploadDialog.button(page, TEXT.PHOTO_SELECT)).toBeDisabled();
  await expect(uploadDialog.button(page, TEXT.UPLOAD)).toBeDisabled();

  const retried = page.waitForResponse((response) => isPost(response, PHOTO_API_PATH.PHOTOS(clubId)));
  await page.getByRole('button', { name: TEXT.RETRY, exact: true }).click();
  expect((await retried).status(), '다시 보낸 사진 등록 응답').toBe(200);
  await expect(visibleText(page, TEXT.UPLOAD_FAILED_COUNT(1))).toBeVisible();
  expect(requestBodyList).toHaveLength(3);
  expect(requestBodyList[0]).toMatchObject({ photoUploadReqId: expect.any(String), originalFileId: expect.any(String) });
  expect(requestBodyList[2], '결과를 모르는 사진만 같은 본문으로 다시 보낸다').toEqual(requestBodyList[0]);
  const selectedPhotos = uploadDialog.selectedPhotos(page);
  await expect(selectedPhotos, '올라간 사진을 빼고 남은 것만 남긴다').toHaveCount(1);
  await expect(visibleText(selectedPhotos, TEXT.UPLOAD_FAILED)).toBeVisible();
  await expectPhotoColor(selectedPhotos, 'red', PHOTO_OVERLAY.UPLOAD_FAILED);

  await uploadDialog.button(page, TEXT.CANCEL).click();
  await expect(uploadDialog.root(page)).toHaveCount(0);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(2));
  await expectCells(photoGroup(page, TEXT.OUTSIDE_MEETING), ['blue', 'green']);
});

test('올리다 풀지 못한 사진은 팝업에서 알린다', async ({ page, openOtherPage }, testInfo) => {
  const { apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const [redFile, blueFile] = [await drawPhotoFile(apiPage, 'red'), await drawPhotoFile(apiPage, 'blue')];
  await openEmptyAlbum(page, clubId);
  await openUploadDialog(page);
  const heicDecoder = await holdHeicDecoder(page);
  await selectPhotos(page, [redFile, BROKEN_HEIC_FILE, blueFile]);
  await expectSelectedCount(page, 3);
  const selectedPhotos = uploadDialog.selectedPhotos(page);
  await expect(selectedPhotos).toHaveCount(3);
  await expect.poll(heicDecoder.isHeld, { message: '둘째 사진을 푸는 중이다', timeout: DECODE_TIMEOUT_MS }).toBe(true);

  await uploadDialog.button(page, TEXT.UPLOAD).click();
  await expect(uploadDialog.root(page).getByText(TEXT.UPLOAD_PROGRESS(3, 1), { exact: true })).toBeAttached({
    timeout: UPLOAD_TIMEOUT_MS,
  });
  const excluded = uploadDialog.text(page, TEXT.PHOTO_EXCLUDED(1));
  await expect(excluded, '첫 사진이 올라갈 때까지 둘째 사진은 빠지지 않았다').toHaveCount(0);
  heicDecoder.release();

  await expect(visibleText(page, TEXT.UPLOADED(2)), '실제로 올린 장수다').toBeVisible({ timeout: UPLOAD_TIMEOUT_MS });
  await waitForToastGone(page, TEXT.UPLOADED(2));
  await expect(excluded, '모두 올라간 뒤에도 팝업이 남아 알린다').toBeVisible();
  await expect(selectedPhotos, '올라간 사진과 풀지 못한 사진은 팝업에서 빠진다').toHaveCount(0);
  await expect(uploadDialog.text(page, TEXT.SELECTED_COUNT(0))).toBeVisible();

  await uploadDialog.button(page, TEXT.CLOSE).click();
  await expect(uploadDialog.root(page)).toHaveCount(0);
  await expect(photoCount(page, TEXT.PHOTO_COUNT(2))).toBeVisible();
  await expectCells(photoGroup(page, TEXT.OUTSIDE_MEETING), ['blue', 'red']);
});

test('올린 뒤 조회가 실패하면 다시 시도한다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['yellow']);
  const photoFileList = [await drawPhotoFile(apiPage, 'red'), await drawPhotoFile(apiPage, 'blue')];
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(1));
  await expectCells(mainOf(page), ['yellow']);
  await openUploadDialog(page);
  await selectPhotos(page, photoFileList);
  await expectSelectedCount(page, 2);

  // 사진은 실서버에 올라가고 그 뒤의 사진첩 조회만 실패하는 상황은 실서버로 만들 수 없다
  let isAlbumFailing = true;
  await page.route(
    (url) => url.pathname === PHOTO_API_PATH.PHOTOS(clubId),
    (route) =>
      isAlbumFailing && route.request().method() === 'GET'
        ? route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } })
        : route.fallback()
  );
  await uploadDialog.button(page, TEXT.UPLOAD).click();
  await expect(visibleText(page, TEXT.UPLOADED(2))).toBeVisible({ timeout: UPLOAD_TIMEOUT_MS });
  await expect(uploadDialog.root(page)).toHaveCount(0);
  await expect(visibleText(mainOf(page), TEXT.SECTION_FAILED)).toBeVisible();
  const retry = buttonOf(mainOf(page), TEXT.SECTION_RETRY);
  await expect(retry).toBeVisible();
  await expect(photoCells(mainOf(page)), '사진첩 자리에 실패 안내가 대신 보인다').toHaveCount(0);

  isAlbumFailing = false;
  await retry.click();
  await expect(photoCount(page, TEXT.PHOTO_COUNT(3))).toBeVisible();
  await expect(retry).toHaveCount(0);
  await expectCells(photoGroup(page, TEXT.OUTSIDE_MEETING), ['blue', 'red', 'yellow']);
});

test('올리는 중에 로그인이 만료돼도 이어서 올린다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const photoFileList = [
    await drawPhotoFile(apiPage, 'red'),
    await drawPhotoFile(apiPage, 'green'),
    await drawPhotoFile(apiPage, 'blue'),
  ];
  const login = await loginThroughScreen(page, leader.account);
  expect(login.status(), '로그인 응답').toBe(200);
  const expiryWaitMs = await readAccessExpiryWaitMs(testInfo, login);
  await expectLoggedIn(page);

  const patchStatusList: number[] = [];
  page.on('response', (response) => {
    if (response.request().method() === 'PATCH' && isTusRequest(response.request())) {
      patchStatusList.push(response.status());
    }
  });
  // 느린 연결을 만들려고 둘째 사진의 첫 전송을 토큰의 수명보다 오래 붙잡는다. 만료를 판정하는 것은 실서버다
  let isHeld = false;
  await routePhotoPatch(page, 'green.jpg', async (route) => {
    if (!isHeld) {
      isHeld = true;
      await page.waitForTimeout(expiryWaitMs);
    }
    await route.fallback();
  });
  await openEmptyAlbum(page, clubId);
  await openUploadDialog(page);
  await selectPhotos(page, photoFileList);
  await expectSelectedCount(page, 3);
  await uploadDialog.button(page, TEXT.UPLOAD).click();

  if (expiryWaitMs > 0) {
    await expect.poll(() => isHeld, { message: '둘째 사진을 올리는 중이다', timeout: UPLOAD_TIMEOUT_MS }).toBe(true);
    await expect(uploadDialog.root(page).getByText(TEXT.UPLOAD_PROGRESS(3, 1), { exact: true })).toBeAttached();
    for (const name of [TEXT.PHOTO_SELECT, TEXT.CANCEL, TEXT.CLOSE]) {
      await expect(uploadDialog.button(page, name), `올리는 동안 막힌다: ${name}`).toBeDisabled();
    }
    await expect(uploadDialog.meeting(page)).toBeDisabled();
  }

  await expect(visibleText(page, TEXT.UPLOADED(3))).toBeVisible({ timeout: UPLOAD_TIMEOUT_MS });
  await expect(uploadDialog.root(page)).toHaveCount(0);
  if (expiryWaitMs > 0) expect(patchStatusList, '올리는 도중에 토큰이 만료됐다').toContain(401);
  expect(
    patchStatusList.filter((status) => status !== 401),
    '사진 세 장의 원본과 보기용이 한 번씩 저장됐다'
  ).toEqual(Array<number>(6).fill(204));
  await expect(photoCount(page, TEXT.PHOTO_COUNT(3))).toBeVisible();
  await expectCells(photoGroup(page, TEXT.OUTSIDE_MEETING), ['blue', 'green', 'red']);
});

test('사진을 저장한다', async ({ page, openOtherPage }, testInfo) => {
  const { apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const originalFile = await drawPhotoFile(apiPage, 'magenta', '모임 사진.png');
  await openEmptyAlbum(page, clubId);
  await openUploadDialog(page);
  await selectPhotos(page, [originalFile]);
  await expectSelectedCount(page, 1);
  await uploadDialog.button(page, TEXT.UPLOAD).click();
  await expect(visibleText(page, TEXT.UPLOADED(1))).toBeVisible({ timeout: UPLOAD_TIMEOUT_MS });

  await photoCells(mainOf(page)).click();
  await expectViewer(page, { photoNo: 1, count: 1, color: 'magenta' });
  const downloadPromise = page.waitForEvent('download');
  await buttonOf(photoViewer(page), TEXT.SAVE).click();
  const download = await downloadPromise;
  await expect(visibleText(page, TEXT.PHOTO_SAVED)).toBeVisible();
  expect(download.suggestedFilename(), '올린 파일의 이름이다').toBe(originalFile.name);
  const savedBuffer = readFileSync(await download.path());
  expect(savedBuffer.length, '올린 파일의 크기다').toBe(originalFile.buffer.length);
  expect(savedBuffer.equals(originalFile.buffer), '보기용이 아니라 원본이다').toBe(true);
});

test('역할마다 사진 메뉴가 다르다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [uploader, viewer] = await joinMembersByApi(club, testInfo, [HANEUL, BADA]);
  await registerColorPhotosByApi(apiPage, uploader, clubId, ['red']);
  const openPhoto = async (accountPage: Page) => {
    await openAlbum(accountPage, clubId, TEXT.PHOTO_COUNT(1));
    await photoCells(mainOf(accountPage)).click();
    await expectViewer(accountPage, { photoNo: 1, count: 1, color: 'red' });
  };
  const expectMenu = async (accountPage: Page, itemNameList: readonly string[]) => {
    await photoMenu(accountPage).click();
    await expect(accountPage.getByRole('menuitem')).toHaveText([...itemNameList]);
  };

  await openPhoto(page);
  await expectMenu(page, [TEXT.HIDE, TEXT.DELETE]);

  const uploaderPage = await openOtherPage();
  await loginAs(uploaderPage, uploader);
  await openPhoto(uploaderPage);
  await expectMenu(uploaderPage, [TEXT.DELETE]);

  const viewerPage = await openOtherPage();
  await loginAs(viewerPage, viewer);
  await openPhoto(viewerPage);
  await expect(buttonOf(photoViewer(viewerPage), TEXT.SAVE)).toBeEnabled();
  await expect(photoMenu(viewerPage)).toHaveCount(0);

  await updateClubMemberRoleByApi(apiPage, leader, clubId, BADA, 'SUB_LEADER');
  await openPhoto(viewerPage);
  await expectMenu(viewerPage, [TEXT.HIDE, TEXT.DELETE]);
});

test('내 사진을 지운다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const { apiPage, clubId } = club;
  const [uploader] = await joinMembersByApi(club, testInfo, [HANEUL]);
  await registerColorPhotosByApi(apiPage, uploader, clubId, ['red', 'green', 'blue']);
  await loginAs(page, uploader);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(3));
  await photoCells(mainOf(page)).first().click();
  await expectViewer(page, { photoNo: 1, count: 3, color: 'blue' });

  await photoMenu(page).click();
  await menuItem(page, TEXT.DELETE).click();
  await expect(deleteAlert(page)).toBeVisible();
  await expect(deleteAlert(page)).toContainText(TEXT.DELETE_ALERT_DESCRIPTION);
  await buttonOf(deleteAlert(page), TEXT.BACK).click();
  await expect(deleteAlert(page)).toHaveCount(0);
  await expectViewer(page, { photoNo: 1, count: 3, color: 'blue' });

  await deleteThroughAlert(page);
  await expectViewer(page, { photoNo: 1, count: 2, color: 'green' });
  await closeViewer(page);
  await expect(photoCount(page, TEXT.PHOTO_COUNT(2))).toBeVisible();
  await expectCells(mainOf(page), ['green', 'red']);

  await photoCells(mainOf(page)).last().click();
  await expectViewer(page, { photoNo: 2, count: 2, color: 'red' });
  await deleteThroughAlert(page);
  await expect(photoViewer(page), '다음 사진이 없으면 사진첩으로 돌아간다').toHaveCount(0);
  await expect(photoCount(page, TEXT.PHOTO_COUNT(1))).toBeVisible();
  await expectCells(mainOf(page), ['green']);
});

test('모임 관리자가 사진을 숨긴다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { apiPage, clubId } = club;
  const [uploader, otherMember] = await joinMembersByApi(club, testInfo, [HANEUL, BADA]);
  await registerColorPhotosByApi(apiPage, uploader, clubId, ['red', 'blue']);
  const [uploaderPage, otherMemberPage] = [await openOtherPage(), await openOtherPage()];
  await loginAs(uploaderPage, uploader);
  await loginAs(otherMemberPage, otherMember);
  await openAlbum(otherMemberPage, clubId, TEXT.PHOTO_COUNT(2));
  await expectCells(mainOf(otherMemberPage), ['blue', 'red']);

  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(2));
  await expectCells(mainOf(page), ['blue', 'red']);
  await photoCells(mainOf(page)).first().click();
  await expectViewer(page, { photoNo: 1, count: 2, color: 'blue' });
  await chooseMenuItem(page, TEXT.HIDE);
  await expect(visibleText(page, TEXT.PHOTO_HIDDEN)).toBeVisible();
  await expect(visibleText(photoViewer(page), TEXT.HIDDEN_PHOTO_GUIDE)).toBeVisible();
  await expectViewer(page, { photoNo: 1, count: 2, color: 'blue' });
  await closeViewer(page);

  await openAlbum(uploaderPage, clubId, TEXT.PHOTO_COUNT(2));
  for (const visiblePage of [page, uploaderPage]) {
    const cells = photoCells(mainOf(visiblePage));
    await expect(cells).toHaveCount(2);
    await expect(cells.first()).toHaveAccessibleName(new RegExp(`^${TEXT.HIDDEN_PHOTO}, `));
    await expect(visibleText(cells.first(), TEXT.HIDDEN_PHOTO)).toBeVisible();
    await expectPhotoColor(cells.first(), 'blue', PHOTO_OVERLAY.HIDDEN);
    await expectPhotoColor(cells.last(), 'red');
    await expect(visibleText(cells.last(), TEXT.HIDDEN_PHOTO)).toHaveCount(0);
  }

  await openAlbum(otherMemberPage, clubId, TEXT.PHOTO_COUNT(1));
  await expectCells(mainOf(otherMemberPage), ['red']);
  await expect(visibleText(mainOf(otherMemberPage), TEXT.HIDDEN_PHOTO)).toHaveCount(0);
});

test('숨긴 사진을 다시 보인다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [otherMember] = await joinMembersByApi(club, testInfo, [HANEUL]);
  const [, hiddenPhotoId] = await registerColorPhotosByApi(apiPage, leader, clubId, ['red', 'blue']);
  await hidePhotoByApi(apiPage, leader, clubId, hiddenPhotoId);
  const otherMemberPage = await openOtherPage();
  await loginAs(otherMemberPage, otherMember);
  await openAlbum(otherMemberPage, clubId, TEXT.PHOTO_COUNT(1));
  await expectCells(mainOf(otherMemberPage), ['red']);

  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(2));
  const cells = photoCells(mainOf(page));
  await expect(visibleText(cells.first(), TEXT.HIDDEN_PHOTO)).toBeVisible();
  await cells.first().click();
  await expect(visibleText(photoViewer(page), TEXT.HIDDEN_PHOTO_GUIDE)).toBeVisible();
  await photoMenu(page).click();
  await expect(page.getByRole('menuitem')).toHaveText([TEXT.UNHIDE, TEXT.DELETE]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menuitem')).toHaveCount(0);
  await chooseMenuItem(page, TEXT.UNHIDE);
  await expect(visibleText(page, TEXT.PHOTO_UNHIDDEN)).toBeVisible();
  await expect(visibleText(photoViewer(page), TEXT.HIDDEN_PHOTO_GUIDE)).toHaveCount(0);
  await expectViewer(page, { photoNo: 1, count: 2, color: 'blue' });
  await closeViewer(page);
  await expectCells(mainOf(page), ['blue', 'red']);
  await expect(visibleText(mainOf(page), TEXT.HIDDEN_PHOTO)).toHaveCount(0);

  await openAlbum(otherMemberPage, clubId, TEXT.PHOTO_COUNT(2));
  await expectCells(mainOf(otherMemberPage), ['blue', 'red']);
});

test('지워진 사진은 건너뛴다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const [redPhotoId, greenPhotoId] = await registerColorPhotosByApi(apiPage, leader, clubId, ['red', 'green', 'blue']);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(3));
  await photoCells(mainOf(page)).first().click();
  await expectViewer(page, { photoNo: 1, count: 3, color: 'blue' });

  await deletePhotoByApi(apiPage, leader, clubId, greenPhotoId);
  await buttonOf(photoViewer(page), TEXT.NEXT_PHOTO).click();
  await expect(visibleText(page, TEXT.PHOTO_NOT_FOUND)).toBeVisible();
  await expectViewer(page, { photoNo: 2, count: 2, color: 'red' });

  await buttonOf(photoViewer(page), TEXT.PREV_PHOTO).click();
  await expectViewer(page, { photoNo: 1, count: 2, color: 'blue' });
  await deletePhotoByApi(apiPage, leader, clubId, redPhotoId);
  await waitForToastGone(page, TEXT.PHOTO_NOT_FOUND);
  await buttonOf(photoViewer(page), TEXT.NEXT_PHOTO).click();
  await expect(visibleText(page, TEXT.PHOTO_NOT_FOUND)).toBeVisible();
  await expect(photoViewer(page), '다음 사진이 없으면 닫는다').toHaveCount(0);
  await expect(photoCount(page, TEXT.PHOTO_COUNT(1))).toBeVisible();
  await expectCells(mainOf(page), ['blue']);
});

test('이전 사진이 지워졌으면 그 앞으로 간다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const [, , bluePhotoId, yellowPhotoId] = await registerColorPhotosByApi(apiPage, leader, clubId, [
    'red',
    'green',
    'blue',
    'yellow',
  ]);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(4));
  await photoCells(mainOf(page)).nth(2).click();
  await expectViewer(page, { photoNo: 3, count: 4, color: 'green' });

  await deletePhotoByApi(apiPage, leader, clubId, bluePhotoId);
  await buttonOf(photoViewer(page), TEXT.PREV_PHOTO).click();
  await expect(visibleText(page, TEXT.PHOTO_NOT_FOUND)).toBeVisible();
  await expectViewer(page, { photoNo: 1, count: 3, color: 'yellow' });

  await buttonOf(photoViewer(page), TEXT.NEXT_PHOTO).click();
  await expectViewer(page, { photoNo: 2, count: 3, color: 'green' });
  await deletePhotoByApi(apiPage, leader, clubId, yellowPhotoId);
  await waitForToastGone(page, TEXT.PHOTO_NOT_FOUND);
  await buttonOf(photoViewer(page), TEXT.PREV_PHOTO).click();
  await expect(visibleText(page, TEXT.PHOTO_NOT_FOUND)).toBeVisible();
  await expectViewer(page, { photoNo: 1, count: 2, color: 'green' });
  await expect(buttonOf(photoViewer(page), TEXT.PREV_PHOTO), '앞에 사진이 없어 보던 사진에 머문다').toBeDisabled();
  await closeViewer(page);
  await expectCells(mainOf(page), ['green', 'red']);
});

test('만료 뒤 새로고침해도 사진첩이 열린다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['red']);
  const photosPath = PHOTO_ROUTE.PHOTOS(clubId);
  // 로그인 뒤 문서를 새로 열면 로그인 응답을 읽을 수 없어, 주소를 먼저 열고 그 자리에서 로그인한다
  await page.goto(photosPath);
  await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('returnTo') === photosPath);
  await waitForHydration(page);
  const login = await submitLogin(page, leader.account);
  expect(login.status(), '로그인 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === photosPath);
  await expect(photoCount(page, TEXT.PHOTO_COUNT(1))).toBeVisible();
  await waitForAccessExpired(page, testInfo, login);
  await page.reload();
  await expect(page).toHaveURL((url) => url.pathname === photosPath);
  await expect(photoCount(page, TEXT.PHOTO_COUNT(1))).toBeVisible();
  await expectCells(mainOf(page), ['red']);
  await expectLoggedIn(page, leader.account.nickname);
});

test('사진첩에서 모임 이미지를 고른다', async ({ page, openOtherPage }, testInfo) => {
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);
  const dialog = page.getByRole('dialog', { name: TEXT.COVER_IMAGE, exact: true });
  const tabs = dialog.getByRole('tab');
  const openImageDialog = async (route: string, buttonName: string) => {
    await page.goto(route);
    await waitForHydration(page);
    await buttonOf(mainOf(page), buttonName).click();
    await expect(dialog).toBeVisible();
  };

  await openImageDialog(ROUTE.CLUB_REGISTER, TEXT.COVER_IMAGE_CHANGE);
  await expect(tabs, '모임 만들기').toHaveText([TEXT.DEFAULT_IMAGE_TAB, TEXT.UPLOAD_TAB]);
  await openImageDialog(ROUTE.CLUB_HOME(clubId), TEXT.COVER_IMAGE_CHANGE_IN_HOME);
  await expect(tabs, '사진이 없는 모임').toHaveText([TEXT.DEFAULT_IMAGE_TAB, TEXT.UPLOAD_TAB]);

  const [hiddenPhotoId] = await registerColorPhotosByApi(apiPage, leader, clubId, ['green']);
  await hidePhotoByApi(apiPage, leader, clubId, hiddenPhotoId);
  await openImageDialog(ROUTE.CLUB_HOME(clubId), TEXT.COVER_IMAGE_CHANGE_IN_HOME);
  await expect(tabs, '숨긴 사진만 있는 모임').toHaveText([TEXT.DEFAULT_IMAGE_TAB, TEXT.UPLOAD_TAB]);

  await registerColorPhotosByApi(apiPage, leader, clubId, ['red', 'blue']);
  await openImageDialog(ROUTE.CLUB_SETTING(clubId), TEXT.COVER_IMAGE_CHANGE);
  await expect(tabs, '모임 설정').toHaveText([TEXT.DEFAULT_IMAGE_TAB, TEXT.ALBUM_TAB, TEXT.UPLOAD_TAB]);
  await openImageDialog(ROUTE.CLUB_HOME(clubId), TEXT.COVER_IMAGE_CHANGE_IN_HOME);
  await expect(tabs, '모임 홈').toHaveText([TEXT.DEFAULT_IMAGE_TAB, TEXT.ALBUM_TAB, TEXT.UPLOAD_TAB]);

  await dialog.getByRole('tab', { name: TEXT.ALBUM_TAB, exact: true }).click();
  const photoOptions = dialog.getByRole('radio', { name: PHOTO_NAME_PATTERN });
  await expect(photoOptions, '숨긴 사진은 없다').toHaveCount(2);
  await expectPhotoColor(photoOptions.nth(0), 'blue');
  await expectPhotoColor(photoOptions.nth(1), 'red');
  const save = buttonOf(dialog, TEXT.SAVE);
  await expect(save).toBeDisabled();
  await photoOptions.nth(1).click();
  await expect(visibleText(dialog, TEXT.CROP_GUIDE)).toBeVisible();
  await expect(save).toBeEnabled();
  const updated = await submitAndExpectOk(page, save, 'PUT', (pathname) => pathname === API_PATH.COVER_IMAGE(clubId));
  expect(updated.postDataJSON()).toEqual({ clubImage: { defaultImageId: null, fileId: expect.any(String) } });
  await expect(dialog).toHaveCount(0);
  await expect(visibleText(page, TEXT.COVER_IMAGE_CHANGED)).toBeVisible();
  await expectPhotoColor(mainOf(page).getByRole('img', { name: TEXT.COVER_IMAGE, exact: true }), 'red');
});

test('올릴 수 없는 사진첩은 이유를 보인다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(TEST_TIMEOUT_MS + ALBUM_FILL_TIMEOUT_MS);
  const { leader, apiPage, clubId } = await prepareClub(page, openOtherPage, testInfo);

  await test.step('끝난 모임', async () => {
    await registerColorPhotosByApi(apiPage, leader, clubId, ['red']);
    await openAlbum(page, clubId, TEXT.PHOTO_COUNT(1));
    await expect(photoUpload(page)).toBeEnabled();
    await expect(visibleText(mainOf(page), TEXT.CLUB_CLOSED)).toHaveCount(0);
    await closeClubByApi(apiPage, leader, clubId);
    await openAlbum(page, clubId, TEXT.PHOTO_COUNT(1));
    await expect(photoUpload(page)).toBeDisabled();
    await expect(visibleText(mainOf(page), TEXT.CLUB_CLOSED)).toBeVisible();

    await photoCells(mainOf(page)).click();
    await expectViewer(page, { photoNo: 1, count: 1, color: 'red' });
    await expect(buttonOf(photoViewer(page), TEXT.SAVE)).toBeEnabled();
    await photoMenu(page).click();
    await expect(page.getByRole('menuitem')).toHaveText([TEXT.HIDE, TEXT.DELETE]);
  });

  await test.step('가득 찬 사진첩', async () => {
    const fullClub = preparation.startedClubs.full;
    const [firstMeeting] = fullClub.meetingList;
    // 서버가 줄 수 있는 상태라 응답을 바꾸지 않고 실제로 채운다
    await fillPhotoAlbumByApi(apiPage, preparation.leader, fullClub.clubId, MAX_ALBUM_PHOTO_COUNT - 1);
    await waitForStarted(apiPage, fullClub);
    const leaderPage = await openOtherPage();
    await loginAs(leaderPage, preparation.leader);
    await openAlbum(leaderPage, fullClub.clubId, TEXT.PHOTO_COUNT(MAX_ALBUM_PHOTO_COUNT - 1));
    await expect(photoUpload(leaderPage), '한 장이 남으면 올릴 수 있다').toBeEnabled();
    await expect(visibleText(mainOf(leaderPage), TEXT.PHOTO_COUNT_EXCEEDED)).toHaveCount(0);

    await registerColorPhotosByApi(apiPage, preparation.leader, fullClub.clubId, ['blue'], firstMeeting.meetingId);
    await openAlbum(leaderPage, fullClub.clubId, TEXT.PHOTO_COUNT(MAX_ALBUM_PHOTO_COUNT));
    await expect(photoUpload(leaderPage)).toBeDisabled();
    await expect(visibleText(mainOf(leaderPage), TEXT.PHOTO_COUNT_EXCEEDED)).toBeVisible();
    const meetingPhotoUpload = buttonOf(
      photoGroup(leaderPage, toMeetingTitle(1, firstMeeting)),
      TEXT.MEETING_PHOTO_UPLOAD
    );
    await expect(meetingPhotoUpload).toBeVisible();
    await expect(meetingPhotoUpload).toBeDisabled();
  });
});

test('사진이 회차별로 묶여 보인다', async ({ page, openOtherPage }) => {
  const { leader, startedClubs } = preparation;
  const { clubId, meetingList } = startedClubs.grouped;
  const [firstMeeting, secondMeeting] = meetingList;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage, startedClubs.grouped);
  const secondMeetingColorList = Array.from(
    { length: FIRST_SHOWN_PHOTO_COUNT + 1 },
    (_, index) => PHOTO_COLOR_LIST[index % PHOTO_COLOR_LIST.length]
  );
  // 사진을 올린 순서가 묶음의 순서와 다르게 둘째 회차의 사진을 먼저 올린다
  await registerColorPhotosByApi(apiPage, leader, clubId, secondMeetingColorList, secondMeeting.meetingId);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['red', 'green'], firstMeeting.meetingId);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['yellow']);
  const shownColorList = secondMeetingColorList.toReversed();

  await loginAs(page, leader);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(16));
  const groupList = [
    { title: toMeetingTitle(2, secondMeeting), count: 13 },
    { title: toMeetingTitle(1, firstMeeting), count: 2 },
    { title: TEXT.OUTSIDE_MEETING, count: 1 },
  ];
  await expect(photoGroups(page)).toHaveCount(groupList.length);
  for (const [index, { title, count }] of groupList.entries()) {
    const group = photoGroups(page).nth(index);
    await expect(visibleText(group, title)).toBeVisible();
    await expect(visibleText(group, TEXT.GROUP_PHOTO_COUNT(count))).toBeVisible();
  }
  const [secondMeetingGroup, firstMeetingGroup, outsideMeetingGroup] = groupList.map(({ title }) => photoGroup(page, title));
  await expectCells(secondMeetingGroup, shownColorList.slice(0, FIRST_SHOWN_PHOTO_COUNT));
  await expectCells(firstMeetingGroup, ['green', 'red']);
  await expectCells(outsideMeetingGroup, ['yellow']);

  const more = buttonOf(secondMeetingGroup, TEXT.MORE(1));
  await expect(more).toBeVisible();
  for (const group of [firstMeetingGroup, outsideMeetingGroup]) {
    await expect(group.getByRole('button', { name: /더 보기$/ })).toHaveCount(0);
  }
  await more.click();
  await expect(photoCells(secondMeetingGroup)).toHaveCount(FIRST_SHOWN_PHOTO_COUNT + 1);
  await expectPhotoColor(photoCells(secondMeetingGroup).last(), shownColorList[FIRST_SHOWN_PHOTO_COUNT]);
  await expect(more).toHaveCount(0);

  await expect(outsideMeetingGroup.getByRole('link')).toHaveCount(0);
  await photoGroupLink(page, groupList[0].title).click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/meetings/${secondMeeting.meetingId}`);
});

test('사진을 골라 회차에 올린다', async ({ page, openOtherPage }) => {
  const { leader, startedClubs } = preparation;
  const { clubId, meetingList } = startedClubs.uploaded;
  const [firstMeeting, secondMeeting] = meetingList;
  const apiPage = await openOtherPage();
  await registerMeetingByApi(apiPage, leader, clubId, { daysFromNow: 5, bookTitle: '아직 시작하지 않은 회차의 책' });
  const cancelledMeeting = await registerMeetingByApi(apiPage, leader, clubId, {
    daysFromNow: 6,
    bookTitle: '취소된 회차의 책',
  });
  await cancelMeetingByApi(apiPage, leader, clubId, cancelledMeeting.meetingId);
  await waitForStarted(apiPage, startedClubs.uploaded);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['yellow'], firstMeeting.meetingId);
  const firstMeetingTitle = toMeetingTitle(1, firstMeeting);

  await loginAs(page, leader);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(1));
  await openUploadDialog(page);
  await expect(uploadDialog.meeting(page), '가장 최근 지난 회차다').toHaveText(toMeetingTitle(2, secondMeeting));
  await selectPhotos(page, [
    HEIC_FILE,
    await drawPhotoFile(apiPage, 'green', 'green.png'),
    await drawPhotoFile(apiPage, 'red'),
  ]);
  await expectSelectedCount(page, 3);
  await uploadDialog.meeting(page).click();
  await expect(page.getByRole('option')).toHaveText([
    toMeetingTitle(2, secondMeeting),
    firstMeetingTitle,
    TEXT.OUTSIDE_MEETING,
  ]);
  await page.getByRole('option', { name: firstMeetingTitle, exact: true }).click();
  await expect(uploadDialog.meeting(page)).toHaveText(firstMeetingTitle);

  await uploadDialog.button(page, TEXT.UPLOAD).click();
  await expect(visibleText(page, TEXT.UPLOADED(3))).toBeVisible({ timeout: UPLOAD_TIMEOUT_MS });
  await expect(uploadDialog.root(page)).toHaveCount(0);
  await expect(photoCount(page, TEXT.PHOTO_COUNT(4))).toBeVisible();
  await expect(photoGroups(page)).toHaveCount(1);
  const group = photoGroup(page, firstMeetingTitle);
  await expect(visibleText(group, TEXT.GROUP_PHOTO_COUNT(4))).toBeVisible();
  const cells = photoCells(group);
  await expect(cells).toHaveCount(4);
  await expect(cells.first()).toBeFocused();
  // 뒤에 고른 사진이 앞에 온다
  await expectPhotoColor(cells.nth(0), 'red');
  await expectPhotoColor(cells.nth(1), 'green');
  await expectPhotoColor(cells.nth(3), 'yellow');
  const readNaturalWidth = (image: Locator) =>
    image.evaluate((element) => (element as HTMLImageElement).naturalWidth);
  await expect
    .poll(() => readNaturalWidth(cells.nth(2).locator('img')), { message: 'HEIC 로 올린 사진도 격자에 보인다' })
    .toBeGreaterThan(0);
  await cells.nth(2).click();
  await expect(visibleText(photoViewer(page), TEXT.PHOTO_ORDER(3, 4))).toBeVisible();
  await expect
    .poll(() => readNaturalWidth(viewerImage(page)), { message: 'HEIC 로 올린 사진도 큰 보기에 보인다' })
    .toBeGreaterThan(0);
});

test('사진을 크게 보고 넘긴다', async ({ page, openOtherPage }) => {
  const { leader, member, startedClubs } = preparation;
  const { clubId, meetingList } = startedClubs.viewed;
  const [, secondMeeting] = meetingList;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage, startedClubs.viewed);
  await registerColorPhotosByApi(apiPage, member, clubId, ['red', 'green'], secondMeeting.meetingId);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['blue'], secondMeeting.meetingId);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['yellow']);
  const [leaderCaption, memberCaption] = [LEADER_NICKNAME, HANEUL].map((nickname) => toCaption(nickname, '2회차'));

  await loginAs(page, member);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(4));
  await photoCells(photoGroup(page, toMeetingTitle(2, secondMeeting))).first().click();
  const [prevPhoto, nextPhoto] = [TEXT.PREV_PHOTO, TEXT.NEXT_PHOTO].map((name) => buttonOf(photoViewer(page), name));
  await expectViewer(page, { photoNo: 1, count: 3, color: 'blue', caption: leaderCaption });
  await expect(prevPhoto, '첫 사진이다').toBeDisabled();
  await nextPhoto.click();
  await expectViewer(page, { photoNo: 2, count: 3, color: 'green', caption: memberCaption });
  await page.keyboard.press('ArrowRight');
  await expectViewer(page, { photoNo: 3, count: 3, color: 'red', caption: memberCaption });
  await expect(nextPhoto, '같은 묶음의 마지막 사진이다').toBeDisabled();
  await page.keyboard.press('ArrowRight');
  await expectViewer(page, { photoNo: 3, count: 3, color: 'red' });
  await page.keyboard.press('ArrowLeft');
  await expectViewer(page, { photoNo: 2, count: 3, color: 'green' });
  await prevPhoto.click();
  await expectViewer(page, { photoNo: 1, count: 3, color: 'blue' });
  await closeViewer(page);

  await photoCells(photoGroup(page, TEXT.OUTSIDE_MEETING)).click();
  await expectViewer(page, {
    photoNo: 1,
    count: 1,
    color: 'yellow',
    caption: toCaption(LEADER_NICKNAME, TEXT.OUTSIDE_MEETING),
  });
});

test('모임 홈과 회차 상세에서 사진첩으로 간다', async ({ page, openOtherPage }) => {
  const { leader, startedClubs } = preparation;
  const { clubId, meetingList } = startedClubs.linked;
  const [firstMeeting, secondMeeting] = meetingList;
  const firstMeetingTitle = toMeetingTitle(1, firstMeeting);
  const apiPage = await openOtherPage();
  const recentPhoto = mainOf(page).getByRole('region', { name: TEXT.RECENT_PHOTO, exact: true });
  const meetingPhotoLink = mainOf(page).getByRole('link', { name: TEXT.MEETING_PHOTO_LINK, exact: true });
  await waitForStarted(apiPage, startedClubs.linked);

  await loginAs(page, leader);
  await openClubHome(page, clubId);
  await expect(recentPhoto).toHaveCount(0);
  await openMeeting(page, clubId, firstMeeting.meetingId, firstMeeting.requestBody.bookTitle);
  await expect(meetingPhotoLink).toHaveCount(0);

  // 첫 회차의 묶음이 첫 화면 밖에 놓이게 둘째 회차에 두 줄을 채운다
  await registerColorPhotosByApi(apiPage, leader, clubId, PHOTO_COLOR_LIST, secondMeeting.meetingId);
  const photoIdList = await registerColorPhotosByApi(
    apiPage,
    leader,
    clubId,
    ['red', 'green', 'blue', 'yellow', 'magenta', 'cyan'],
    firstMeeting.meetingId
  );
  await hidePhotoByApi(apiPage, leader, clubId, photoIdList[5]);

  await openClubHome(page, clubId);
  const recentPhotoImages = recentPhoto.getByRole('img', { name: PHOTO_NAME_PATTERN });
  await expect(recentPhotoImages).toHaveCount(4);
  for (const [index, color] of (['magenta', 'yellow', 'blue', 'green'] as const).entries()) {
    await expectPhotoColor(recentPhotoImages.nth(index), color);
  }
  await recentPhoto.getByRole('link', { name: TEXT.ALBUM_LINK, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === PHOTO_ROUTE.PHOTOS(clubId));
  await expect(photoCount(page, TEXT.PHOTO_COUNT(13))).toBeVisible();
  const firstMeetingLink = photoGroupLink(page, firstMeetingTitle);
  await expect(firstMeetingLink).toBeVisible();
  await expect(firstMeetingLink, '그냥 열면 첫 회차의 묶음은 화면 밖이다').not.toBeInViewport();

  await openMeeting(page, clubId, firstMeeting.meetingId, firstMeeting.requestBody.bookTitle);
  await expect(visibleText(mainOf(page), TEXT.MEETING_PHOTO_COUNT(6))).toBeVisible();
  await meetingPhotoLink.click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === PHOTO_ROUTE.PHOTOS(clubId) &&
      url.searchParams.get('meetingId') === String(firstMeeting.meetingId)
  );
  await expect(firstMeetingLink).toBeInViewport();
  await expect(firstMeetingLink).toBeFocused();
  await expect(photoCells(photoGroup(page, firstMeetingTitle))).toHaveCount(6);
});

test('회차 머리에서 그 회차에 올린다', async ({ page, openOtherPage }) => {
  const { leader, startedClubs } = preparation;
  const { clubId, meetingList } = startedClubs.headed;
  const apiPage = await openOtherPage();
  await waitForStarted(apiPage, startedClubs.headed);
  await registerColorPhotosByApi(apiPage, leader, clubId, ['red']);
  for (const { meetingId } of meetingList) {
    await registerColorPhotosByApi(apiPage, leader, clubId, ['green'], meetingId);
  }

  await loginAs(page, leader);
  await openAlbum(page, clubId, TEXT.PHOTO_COUNT(3));
  // 처음 값과 같은 둘째 회차만 보면 값을 넘기지 않아도 통과한다
  for (const [index, meeting] of meetingList.entries()) {
    const title = toMeetingTitle(index + 1, meeting);
    await buttonOf(photoGroup(page, title), TEXT.MEETING_PHOTO_UPLOAD).click();
    await expect(uploadDialog.meeting(page)).toHaveText(title);
    await uploadDialog.button(page, TEXT.CANCEL).click();
    await expect(uploadDialog.root(page)).toHaveCount(0);
  }
  const outsideMeetingGroup = photoGroup(page, TEXT.OUTSIDE_MEETING);
  await expect(photoCells(outsideMeetingGroup)).toHaveCount(1);
  await expect(buttonOf(outsideMeetingGroup, TEXT.MEETING_PHOTO_UPLOAD)).toHaveCount(0);
});
