import { expect, type Locator, type Page } from '@playwright/test';

import { markPartUnjudged } from './helpers/annotation';
import { BACKEND_SKIP_REASON, isBackendLive, isPost } from './helpers/backend';
import { CLUB_INTRODUCTION, registerClubThroughScreen, signupClubTestAccountThroughScreen } from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import {
  INVITE_CODE_PATTERN,
  buildWrongInviteCode,
  cancelInviteCodeThroughScreen,
  closeInviteShareDialog,
  inviteShareDialog,
  isPostMatching,
  joinClubByInviteCodeThroughScreen,
  joinClubByInviteLinkThroughScreen,
  openInviteCodeConfirmDialog,
  openInviteCodeManageDialog,
  openInvitePage,
  readInviteCodeText,
  readInviteShare,
  signupOtherUserThroughScreen,
  submitInviteCode,
  test,
  waitForClubInviteSettled,
} from './helpers/invite';
import { JOIN_ANSWER, JOIN_QUESTION, joinRequestDialog } from './helpers/join-request';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { registerMeetingByApi, toMeetingDtmText } from './helpers/meeting';

const API_PATH = {
  LOGIN: '/v1/auth/login',
  REFRESH: '/v1/auth/refresh',
  INVITE_CODE_JOIN: '/v1/clubs/invite-codes/join',
  INVITE_LINK_JOIN: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}/join`,
  INVITE_LINK_JOIN_REQUESTS: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}/join-requests`,
  CLUB_INVITE: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}`,
  PUBLIC_CLUB_INVITE: (inviteLinkToken: string) => `/v1/clubs/public/invite-links/${inviteLinkToken}`,
  INVITE_CODES: /^\/v1\/clubs\/\d+\/invite-codes$/,
} as const;

const TEXT = {
  INVITE_LINK_GUIDE: '링크를 받은 사람은 로그인하면 바로 참여해요',
  JOIN_REQUEST_INVITE_LINK_GUIDE: '링크를 받은 사람이 신청하면 모임 관리자가 승인해요',
  SEARCH_LISTED_GUIDE: '찾기에 올라갔어요. 신청이 오면 알려 드릴게요',
  INVITE_LINK_COPIED: '링크를 복사했어요',
  INVITE_CODE_COPIED: '코드를 복사했어요. 한 사람만 쓸 수 있어요',
  INVITE_CODE_REGISTERED: '새 코드를 만들었어요',
  KAKAO_SHARE_FAILED: '카카오톡을 열 수 없어서 링크를 복사했어요',
  EXPIRES_IN_7_DAYS: '7일 남음',
  UNUSED_INVITE_CODE_COUNT_EXCEEDED: '쓰지 않은 코드가 20개예요. 쓰지 않을 코드를 취소해 주세요',
  INVITE_CODE_NOT_FOUND: '코드를 다시 확인해 주세요',
  INVITE_CODE_LOCKED: '10분 뒤에 다시 입력해 주세요',
  INVITE_CODE_CANCELLED: '취소된 코드예요. 모임 관리자에게 새 코드를 받아 주세요',
  INVITE_CODE_USED: '이미 사용된 코드예요. 모임 관리자에게 새 코드를 받아 주세요',
  NEXT_MEETING: '다음 모임',
  NO_NEXT_MEETING: '아직 잡힌 회차가 없어요',
  ONLINE: '온라인',
  CLUB_MEMBER_COUNT_EXCEEDED: '모임 인원이 가득 찼어요. 모임장에게 문의해 주세요',
  LINK_CHANGED: '초대 링크가 바뀌었어요. 모임장에게 새 링크를 받아 주세요',
  JOIN_REQUEST: '참여 신청',
  JOIN_REQUEST_SUBMITTED: '신청했어요. 승인되면 알려 드릴게요',
  JOIN_REQUEST_WAITING_APPROVAL: '승인을 기다리고 있어요. 승인되면 알려 드릴게요.',
  JOIN_REQUEST_DTM_WITH_ANSWER: /^\d{1,2}월 \d{1,2}일 (오전|오후) \d{1,2}:\d{2} 신청 · 신청 질문에 답했어요$/,
  JOIN_REQUEST_CANCEL: '신청 취소',
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
} as const;

const ERROR_CODE = {
  INVITE_CODE_NOT_FOUND: '200005',
  INVITE_CODE_USED: '200006',
  INVITE_CODE_CANCELLED: '200008',
  INVITE_CODE_LOCKED: '200009',
} as const;

const MAX_UNUSED_INVITE_CODE_COUNT = 20;
const INVITE_CODE_LOCK_ATTEMPT_COUNT = 5;
const OPEN_CHAT_URI = 'https://open.kakao.com/o/sE2eInvite';
const KAKAO_SDK_URI_GLOB = '**/kakao_js_sdk/**';
// 초대 페이지에 실리면 안 되는 회차 값이다. 다른 데 나오지 않는 글자라야 없음을 판정할 수 있다
const MEETING_PLACE = '이투이 비밀 책방 지하';
const MEETING_NOTICE = '이투이 안내문 비밀 글자';
const MEETING_ONLINE_URI = 'https://meet.example.com/e2e-invite-secret';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

async function readClipboard(page: Page): Promise<string> {
  return page.evaluate(() => navigator.clipboard.readText());
}

function joinButton(page: Page): Locator {
  return page.getByRole('button', { name: '참여하기', exact: true });
}

function nextMeetingRegion(page: Page): Locator {
  return page.getByRole('main').getByRole('region', { name: TEXT.NEXT_MEETING });
}

test('바뀐 링크는 안내 화면을 보인다', async ({ page }, testInfo) => {
  const linkChanged = page.getByRole('heading', { name: TEXT.LINK_CHANGED, level: 1 });

  const malformed = await page.goto('/invite/not-an-invite-link');
  expect(malformed?.status()).toBe(404);
  await expect(linkChanged).toBeVisible();
  await expect(page.getByRole('link', { name: '홈으로' })).toBeVisible();

  if (!isBackendLive()) return markPartUnjudged(testInfo, `${BACKEND_SKIP_REASON} — 형식은 맞고 없는 토큰 구간 미판정`);
  await page.goto(`/invite/${'0'.repeat(32)}`);
  await expect(linkChanged).toBeVisible();
  await expect(page.getByRole('link', { name: '홈으로' })).toBeVisible();
});

// 바뀐 링크의 형식 검사 구간만 백엔드 없이 판정되므로, 나머지는 이름 없는 묶음에서 건너뛴다. 묶음 이름은 테스트 제목 앞에 붙어 스펙의 수단 제목과 어긋난다
test.describe(() => {
  test.beforeEach(() => {
    test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
    test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
    test.setTimeout(180_000);
  });

  test('모임을 만들면 공유 팝업이 뜬다', async ({ page }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    const dialog = inviteShareDialog(page);

    await registerClubThroughScreen(page, { clubName: '링크 안내 비공개 모임', visibility: '비공개' });
    const privateShare = await readInviteShare(page);
    expect(new URL(privateShare.inviteLinkUri).origin).toBe(new URL(page.url()).origin);
    await expect(dialog.getByText(TEXT.INVITE_LINK_GUIDE, { exact: true })).toBeVisible();
    await expect(dialog.getByText(TEXT.SEARCH_LISTED_GUIDE, { exact: true })).toHaveCount(0);
    await expect(dialog.getByText(TEXT.JOIN_REQUEST_INVITE_LINK_GUIDE, { exact: true })).toHaveCount(0);
    await closeInviteShareDialog(page);

    await registerClubThroughScreen(page, { clubName: '링크 안내 공개 모임', visibility: '공개' });
    await readInviteShare(page);
    await expect(dialog.getByText(TEXT.SEARCH_LISTED_GUIDE, { exact: true })).toBeVisible();
    await expect(dialog.getByText(TEXT.JOIN_REQUEST_INVITE_LINK_GUIDE, { exact: true })).toBeVisible();
    await expect(dialog.getByText(TEXT.INVITE_LINK_GUIDE, { exact: true })).toHaveCount(0);
  });

  test('링크와 코드를 복사한다', async ({ page }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    await registerClubThroughScreen(page, { clubName: '복사 모임', visibility: '비공개' });
    const share = await readInviteShare(page);
    const dialog = inviteShareDialog(page);

    await dialog.getByRole('button', { name: '링크 복사' }).click();
    await expect(page.getByText(TEXT.INVITE_LINK_COPIED, { exact: true })).toBeVisible();
    await expect.poll(() => readClipboard(page)).toBe(share.inviteLinkUri);

    await dialog.getByRole('button', { name: '코드 복사' }).click();
    await expect(page.getByText(TEXT.INVITE_CODE_COPIED, { exact: true })).toBeVisible();
    await expect.poll(() => readClipboard(page)).toBe(share.inviteCode);
  });

  test('코드 하나 더를 누르면 새 코드가 생긴다', async ({ page }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    await registerClubThroughScreen(page, { clubName: '코드 하나 더 모임', visibility: '비공개' });
    const share = await readInviteShare(page);
    const dialog = inviteShareDialog(page);

    const registered = page.waitForResponse((response) => isPostMatching(response, API_PATH.INVITE_CODES));
    await dialog.getByRole('button', { name: '코드 하나 더' }).click();
    expect((await registered).status()).toBe(200);
    await expect(page.getByText(TEXT.INVITE_CODE_REGISTERED, { exact: true })).toBeVisible();
    await expect(dialog.getByText(INVITE_CODE_PATTERN)).not.toHaveText(share.inviteCode);
    const nextInviteCode = await readInviteCodeText(dialog);

    const manageDialog = await openInviteCodeManageDialog(page);
    await expect(manageDialog.getByRole('tab', { name: '쓰지 않음' })).toHaveAttribute('aria-selected', 'true');
    const rowList = manageDialog.getByRole('tabpanel').getByRole('listitem');
    await expect(rowList).toHaveCount(2);
    await expect(rowList.first()).toContainText(nextInviteCode);
    await expect(rowList.filter({ hasText: share.inviteCode })).toBeVisible();
  });

  test('카카오톡 공유가 실패하면 링크를 복사한다', async ({ page }, testInfo) => {
    // 키를 넣은 환경에서는 실제 SDK 가 카카오 공유 창을 열어 실패 갈래가 생기지 않으므로 SDK 스크립트 요청 하나만 끊는다.
    // 키가 없는 기본 환경은 스크립트를 부르지 않아 이 주입이 쓰이지 않고, 키 없음 → 링크 복사의 실물 경로를 본다
    let kakaoSdkAbortCount = 0;
    await page.route(KAKAO_SDK_URI_GLOB, (route) => {
      kakaoSdkAbortCount += 1;
      return route.abort('failed');
    });
    await signupClubTestAccountThroughScreen(page, testInfo);
    await registerClubThroughScreen(page, { clubName: '카카오 공유 모임', visibility: '비공개' });
    const share = await readInviteShare(page);

    await inviteShareDialog(page).getByRole('button', { name: '카카오톡으로 보내기' }).click();
    await expect(page.getByText(TEXT.KAKAO_SHARE_FAILED, { exact: true })).toBeVisible();
    await expect.poll(() => readClipboard(page)).toBe(share.inviteLinkUri);
    testInfo.annotations.push({
      type: 'kakao-sdk',
      description: kakaoSdkAbortCount > 0 ? '키 있음 — SDK 로드 실패를 주입했다' : '키 없음 — 주입 없이 실물 경로',
    });
  });

  test('코드 관리에서 코드를 만들고 취소한다', async ({ page }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    await registerClubThroughScreen(page, { clubName: '코드 관리 모임', visibility: '비공개' });
    const share = await readInviteShare(page);
    const manageDialog = await openInviteCodeManageDialog(page);
    const rowList = manageDialog.getByRole('tabpanel').getByRole('listitem');
    const register = manageDialog.getByRole('button', { name: '코드 만들기' });
    const limitReason = manageDialog.getByText(TEXT.UNUSED_INVITE_CODE_COUNT_EXCEEDED, { exact: true });

    await expect(rowList).toHaveCount(1);
    await expect(rowList.first()).toContainText(share.inviteCode);
    await expect(register).toBeEnabled();
    await expect(limitReason).toHaveCount(0);

    const registered = page.waitForResponse((response) => isPostMatching(response, API_PATH.INVITE_CODES));
    await register.click();
    expect((await registered).status()).toBe(200);
    await expect(page.getByText(TEXT.INVITE_CODE_REGISTERED, { exact: true })).toBeVisible();
    await expect(rowList).toHaveCount(2);
    const newestInviteCode = await readInviteCodeText(rowList.first());
    expect(newestInviteCode).not.toBe(share.inviteCode);
    await expect(rowList.first()).toContainText(TEXT.EXPIRES_IN_7_DAYS);

    await cancelInviteCodeThroughScreen(page, manageDialog, newestInviteCode);
    await expect(rowList).toHaveCount(1);
    await expect(rowList.filter({ hasText: newestInviteCode })).toHaveCount(0);
    await manageDialog.getByRole('tab', { name: '지난 · 취소' }).click();
    const cancelledRow = rowList.filter({ hasText: newestInviteCode });
    await expect(cancelledRow).toBeVisible();
    await expect(cancelledRow.getByText(/^취소함 · \d{1,2}월 \d{1,2}일$/)).toBeVisible();

    await manageDialog.getByRole('tab', { name: '쓰지 않음' }).click();
    for (let unusedCount = 2; unusedCount <= MAX_UNUSED_INVITE_CODE_COUNT; unusedCount += 1) {
      const filled = page.waitForResponse((response) => isPostMatching(response, API_PATH.INVITE_CODES));
      await register.click();
      expect((await filled).status(), `살아 있는 코드 ${unusedCount}번째 만들기 응답`).toBe(200);
      await expect(
        manageDialog.getByText(`쓰지 않은 코드 ${unusedCount}/${MAX_UNUSED_INVITE_CODE_COUNT}`, { exact: true })
      ).toBeVisible();
    }
    await expect(register).toBeDisabled();
    await expect(limitReason).toBeVisible();
  });

  test('쓴 코드에 쓴 사람과 시각이 보인다', async ({ page, openOtherPage }, testInfo) => {
    const leader = await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, { clubName: '쓴 코드 모임', visibility: '비공개' });
    const share = await readInviteShare(page);
    await closeInviteShareDialog(page);

    const otherPage = await openOtherPage();
    const member = await signupOtherUserThroughScreen(otherPage, testInfo, '삼투이');
    await joinClubByInviteCodeThroughScreen(otherPage, share.inviteCode, club.clubName);

    // 앞서 받은 코드 목록이 캐시에 남아 있으므로 다시 불러 쓴 뒤의 목록을 받는다
    await page.reload();
    await waitForHydration(page);
    await page.getByRole('main').getByRole('button', { name: '초대하기' }).click();
    const manageDialog = await openInviteCodeManageDialog(page);
    await manageDialog.getByRole('tab', { name: '쓴 코드' }).click();
    const usedRow = manageDialog.getByRole('tabpanel').getByRole('listitem').filter({ hasText: share.inviteCode });
    await expect(usedRow).toBeVisible();
    const usedInfo = new RegExp(
      `^${member.nickname} · \\d{1,2}월 \\d{1,2}일 (오전|오후) \\d{1,2}:\\d{2} · 만든 사람 ${leader.account.nickname}$`
    );
    await expect(usedRow.getByText(usedInfo)).toBeVisible();
  });

  test('코드로 참여 팝업이 틀린 코드와 막힘을 다르게 알린다', async ({ page, openOtherPage }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    await registerClubThroughScreen(page, { clubName: '취소한 코드 모임', visibility: '비공개' });
    const share = await readInviteShare(page);
    const manageDialog = await openInviteCodeManageDialog(page);
    await cancelInviteCodeThroughScreen(page, manageDialog, share.inviteCode);

    // 막힘이 계정에 10분 남아 다른 테스트를 깨지 않도록 이 테스트만 쓰는 새 계정으로 넣는다
    const otherPage = await openOtherPage();
    await signupOtherUserThroughScreen(otherPage, testInfo, '사투이');
    const dialog = await openInviteCodeConfirmDialog(otherPage);
    const inviteCodeInput = dialog.getByRole('textbox', { name: '초대 코드' });
    const submit = dialog.getByRole('button', { name: '모임 보기' });

    await expect(submit).toBeDisabled();
    await inviteCodeInput.fill(share.inviteCode.slice(0, 5));
    await expect(inviteCodeInput).toHaveValue(share.inviteCode.slice(0, 5));
    await expect(submit).toBeDisabled();
    await inviteCodeInput.fill(share.inviteCode);
    await expect(submit).toBeEnabled();

    expect((await submitInviteCode(otherPage, dialog, share.inviteCode)).code).toBe(ERROR_CODE.INVITE_CODE_CANCELLED);
    await expect(dialog.getByText(TEXT.INVITE_CODE_CANCELLED, { exact: true })).toBeVisible();

    for (let attempt = 1; attempt < INVITE_CODE_LOCK_ATTEMPT_COUNT; attempt += 1) {
      const result = await submitInviteCode(otherPage, dialog, buildWrongInviteCode());
      expect(result.code, `틀린 코드 ${attempt}번째`).toBe(ERROR_CODE.INVITE_CODE_NOT_FOUND);
      await expect(dialog.getByText(TEXT.INVITE_CODE_NOT_FOUND, { exact: true })).toBeVisible();
      await expect(inviteCodeInput).toHaveAttribute('aria-invalid', 'true');
    }
    await expect(dialog.getByText(TEXT.INVITE_CODE_CANCELLED, { exact: true })).toHaveCount(0);

    const locked = await submitInviteCode(otherPage, dialog, buildWrongInviteCode());
    expect(locked.code, `틀린 코드 ${INVITE_CODE_LOCK_ATTEMPT_COUNT}번째`).toBe(ERROR_CODE.INVITE_CODE_LOCKED);
    await expect(dialog.getByText(TEXT.INVITE_CODE_LOCKED, { exact: true })).toBeVisible();
    await expect(dialog.getByText(TEXT.INVITE_CODE_NOT_FOUND, { exact: true })).toHaveCount(0);
    await expect(inviteCodeInput).toBeDisabled();
    await expect(submit).toBeDisabled();
  });

  test('공개 모임도 코드로 바로 들어오고 그 코드는 다시 못 쓴다', async ({ page, openOtherPage }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, { clubName: '코드 공개 모임', visibility: '공개' });
    const share = await readInviteShare(page);

    const memberPage = await openOtherPage();
    await signupOtherUserThroughScreen(memberPage, testInfo, '삼투이');
    await joinClubByInviteCodeThroughScreen(memberPage, share.inviteCode, club.clubName);
    await expect(memberPage).toHaveURL((url) => url.pathname === `/clubs/${club.clubId}`);
    await expect(memberPage.getByRole('heading', { name: club.clubName, level: 1 })).toBeVisible();

    const latePage = await openOtherPage();
    await signupOtherUserThroughScreen(latePage, testInfo, '사투이');
    const dialog = await openInviteCodeConfirmDialog(latePage);
    expect((await submitInviteCode(latePage, dialog, share.inviteCode)).code).toBe(ERROR_CODE.INVITE_CODE_USED);
    await expect(dialog.getByText(TEXT.INVITE_CODE_USED, { exact: true })).toBeVisible();
    await expect(latePage).toHaveURL((url) => url.pathname === '/clubs/me');
  });

  test('비로그인이 링크로 와서 로그인 뒤 같은 초대 페이지로 돌아온다', async ({ page, openOtherPage }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, { clubName: '링크 로그인 모임', visibility: '비공개' });
    const share = await readInviteShare(page);

    const guestPage = await openOtherPage();
    const guest = await signupOtherUserThroughScreen(guestPage, testInfo, '삼투이');
    await guestPage.context().clearCookies();

    await openInvitePage(guestPage, share.inviteLinkPath, club.clubName);
    await joinButton(guestPage).click();
    await expect(guestPage).toHaveURL(
      (url) => url.pathname === '/login' && url.searchParams.get('returnTo') === share.inviteLinkPath
    );
    await waitForHydration(guestPage);
    await guestPage.getByLabel('이메일', { exact: true }).fill(guest.email);
    await guestPage.getByLabel('비밀번호', { exact: true }).fill(guest.password);
    const login = guestPage.waitForResponse((response) => isPost(response, API_PATH.LOGIN));
    const returnedSettled = waitForClubInviteSettled(guestPage, share.inviteLinkToken);
    await guestPage.getByRole('button', { name: '로그인', exact: true }).click();
    expect((await login).status()).toBe(200);
    await expect(guestPage).toHaveURL((url) => url.pathname === share.inviteLinkPath);
    await returnedSettled;

    const redirectedSettled = waitForClubInviteSettled(guestPage, share.inviteLinkToken);
    await guestPage.goto(`/login?${new URLSearchParams({ returnTo: share.inviteLinkPath })}`);
    await expect(guestPage).toHaveURL((url) => url.pathname === share.inviteLinkPath);
    await redirectedSettled;

    await joinClubByInviteLinkThroughScreen(guestPage, share, club.clubName, club.clubId);
  });

  test('초대 페이지가 공개 정보만 보인다', async ({ page, openOtherPage }, testInfo) => {
    const leader = await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, {
      clubName: '공개 정보 모임',
      visibility: '비공개',
      introduction: CLUB_INTRODUCTION,
      region: true,
      regularSchedule: true,
      openChatUri: OPEN_CHAT_URI,
    });
    const { sidoName, sigunguName, openChatUri } = club.requestBody;
    expect(sidoName, '만든 모임에 장소가 있다').toEqual(expect.any(String));
    expect(sigunguName, '만든 모임에 장소가 있다').toEqual(expect.any(String));
    expect(openChatUri).toBe(OPEN_CHAT_URI);
    const share = await readInviteShare(page);

    const guestPage = await openOtherPage();
    await openInvitePage(guestPage, share.inviteLinkPath, club.clubName);
    const main = guestPage.getByRole('main');
    const cover = main.getByRole('img', { name: '커버 이미지' });
    await expect(cover).toBeVisible();
    await expect
      .poll(() => cover.evaluate((element) => (element as HTMLImageElement).naturalWidth), { message: '불러온 커버' })
      .toBeGreaterThan(0);
    await expect(main.getByText(`${leader.account.nickname}님이 초대했어요`, { exact: true })).toBeVisible();
    await expect(main.getByText(CLUB_INTRODUCTION, { exact: true })).toBeVisible();
    await expect(main.getByText('모임원 1명', { exact: true })).toBeVisible();
    await expect(main.getByText('매주 수요일 오후 7:30', { exact: true })).toBeVisible();
    await expect(main.getByRole('heading', { name: '다음 모임', level: 2 })).toBeVisible();
    await expect(main.getByText(TEXT.NO_NEXT_MEETING, { exact: true })).toBeVisible();

    await expect(guestPage.getByText(sidoName!)).toHaveCount(0);
    await expect(guestPage.getByText(sigunguName!)).toHaveCount(0);
    await expect(guestPage.getByText(OPEN_CHAT_URI)).toHaveCount(0);
    await expect(guestPage.getByText(leader.account.nickname, { exact: true })).toHaveCount(0);
  });

  test('초대 페이지에 다음 회차가 보이고 참여 뒤 회차 상세로 간다', async ({ page, openOtherPage }, testInfo) => {
    const leader = await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, { clubName: '다음 회차 모임', visibility: '비공개', region: true });
    const share = await readInviteShare(page);
    const emptyClub = await registerClubThroughScreen(page, { clubName: '회차 없는 모임', visibility: '비공개' });
    const emptyShare = await readInviteShare(page);
    const { sidoName, sigunguName } = club.requestBody;
    expect(sidoName, '만든 모임에 지역이 있다').toEqual(expect.any(String));
    const offline = await registerMeetingByApi(page, leader, club.clubId, {
      daysFromNow: 7,
      bookTitle: '작별하지 않는다',
      bookAuthor: '한강',
      place: MEETING_PLACE,
      notice: MEETING_NOTICE,
    });

    const guestPage = await openOtherPage();
    await openInvitePage(guestPage, share.inviteLinkPath, club.clubName);
    const nextMeeting = nextMeetingRegion(guestPage);
    await expect(nextMeeting.getByText(offline.requestBody.bookTitle, { exact: true })).toBeVisible();
    await expect(nextMeeting.getByText('한강', { exact: true })).toBeVisible();
    await expect(
      nextMeeting.getByText(`${toMeetingDtmText(offline.requestBody.startDtm)} · ${sigunguName ?? sidoName}`, { exact: true })
    ).toBeVisible();
    await expect(nextMeeting.getByText(TEXT.NO_NEXT_MEETING)).toHaveCount(0);
    await expect(guestPage.getByText(MEETING_PLACE)).toHaveCount(0);
    await expect(guestPage.getByText(MEETING_NOTICE)).toHaveCount(0);
    // ISBN 없이 만든 회차라 표지가 없고, 깨진 그림 대신 빈 칸이다
    await expect(nextMeeting.locator('img')).toHaveCount(0);
    markPartUnjudged(testInfo, 'local 책 대역(FakeKakaoBookClient)이 표지 주소를 주지 않아 표지 그림이 보이는 구간 미판정');

    // 더 가까운 온라인 회차가 생기면 다음 회차가 그것으로 바뀌고 지역 자리에 '온라인' 이 온다
    const online = await registerMeetingByApi(page, leader, club.clubId, {
      daysFromNow: 3,
      bookTitle: '온라인 회차의 책',
      meetingMethod: 'ONLINE',
      onlineUri: MEETING_ONLINE_URI,
    });
    await openInvitePage(guestPage, share.inviteLinkPath, club.clubName);
    await expect(nextMeeting.getByText(online.requestBody.bookTitle, { exact: true })).toBeVisible();
    await expect(
      nextMeeting.getByText(`${toMeetingDtmText(online.requestBody.startDtm)} · ${TEXT.ONLINE}`, { exact: true })
    ).toBeVisible();
    await expect(nextMeeting.getByText(offline.requestBody.bookTitle)).toHaveCount(0);
    await expect(guestPage.getByText(MEETING_ONLINE_URI)).toHaveCount(0);

    const memberPage = await openOtherPage();
    await signupOtherUserThroughScreen(memberPage, testInfo, '삼투이');
    await openInvitePage(memberPage, share.inviteLinkPath, club.clubName);
    const joined = memberPage.waitForResponse((response) => isPost(response, API_PATH.INVITE_LINK_JOIN(share.inviteLinkToken)));
    await joinButton(memberPage).click();
    const joinResponse = await joined;
    expect(joinResponse.status(), '링크 참여 응답').toBe(200);
    expect(((await joinResponse.json()) as { data: { nextMeetingId: number | null } }).data.nextMeetingId).toBe(online.meetingId);
    await expect(memberPage).toHaveURL((url) => url.pathname === `/clubs/${club.clubId}/meetings/${online.meetingId}`);

    await openInvitePage(guestPage, emptyShare.inviteLinkPath, emptyClub.clubName);
    await expect(nextMeeting.getByText(TEXT.NO_NEXT_MEETING, { exact: true })).toBeVisible();
    await joinClubByInviteLinkThroughScreen(memberPage, emptyShare, emptyClub.clubName, emptyClub.clubId);
  });

  test('정원이 차면 참여 버튼이 비활성이다', async ({ page, openOtherPage }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, { clubName: '두 사람 모임', visibility: '비공개', maxMemberCount: 2 });
    expect(club.requestBody.maxMemberCount).toBe(2);
    const share = await readInviteShare(page);

    const memberPage = await openOtherPage();
    await signupOtherUserThroughScreen(memberPage, testInfo, '삼투이');
    await joinClubByInviteLinkThroughScreen(memberPage, share, club.clubName, club.clubId);

    const latePage = await openOtherPage();
    await signupOtherUserThroughScreen(latePage, testInfo, '사투이');
    await openInvitePage(latePage, share.inviteLinkPath, club.clubName);
    await expect(joinButton(latePage)).toBeDisabled();
    await expect(joinButton(latePage)).toHaveAccessibleDescription(TEXT.CLUB_MEMBER_COUNT_EXCEEDED);

    await memberPage.goto(share.inviteLinkPath);
    await expect(memberPage).toHaveURL((url) => url.pathname === `/clubs/${club.clubId}`);
    await expect(memberPage.getByRole('heading', { name: club.clubName, level: 1 })).toBeVisible();
    await expect(memberPage.getByRole('main').getByText('모임원 2명', { exact: true })).toBeVisible();
    await expect(joinButton(memberPage)).toHaveCount(0);
  });

  test('초대 페이지는 375 폭에서 가로 스크롤이 없다', async ({ page, openOtherPage }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, {
      clubName: '스무 자 가까운 긴 이름 독서 모임',
      visibility: '비공개',
      introduction: CLUB_INTRODUCTION,
      regularSchedule: true,
    });
    const share = await readInviteShare(page);

    const guestPage = await openOtherPage();
    await guestPage.setViewportSize({ width: 375, height: 812 });
    await openInvitePage(guestPage, share.inviteLinkPath, club.clubName);
    const mobile = await guestPage.evaluate(() => ({
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(mobile.innerWidth, '375 폭으로 그렸다').toBe(375);
    expect(mobile.clientWidth, '문서 폭을 잴 수 있다').toBeGreaterThan(0);
    expect(mobile.scrollWidth, '/invite 의 가로 넘침').toBeLessThanOrEqual(mobile.clientWidth);
    const bottomBar = joinButton(guestPage).locator('..');
    const bottomBarBox = await bottomBar.boundingBox();
    expect(bottomBarBox, '하단 버튼 줄이 그려져야 위치를 잴 수 있다').not.toBeNull();
    expect(Math.abs(bottomBarBox!.y + bottomBarBox!.height - 812), '하단 버튼 줄 아래 끝과 화면 아래 끝의 차이(px)').toBeLessThanOrEqual(1);

    await guestPage.setViewportSize({ width: 1440, height: 900 });
    await openInvitePage(guestPage, share.inviteLinkPath, club.clubName);
    const columnBox = await guestPage.getByRole('banner').locator('..').boundingBox();
    expect(columnBox, '초대 화면 열이 그려져야 위치를 잴 수 있다').not.toBeNull();
    expect(Math.round(columnBox!.width), '1440 에서도 375 폭 열이다').toBe(375);
    expect(Math.abs(columnBox!.x + columnBox!.width / 2 - 720), '열 가운데와 화면 가운데의 차이(px)').toBeLessThanOrEqual(1);
  });

  test('승인이 필요한 모임은 링크로 참여를 신청한다', async ({ page, openOtherPage }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    const publicClub = await registerClubThroughScreen(page, {
      clubName: '승인 공개 모임',
      visibility: '공개',
      joinQuestion: JOIN_QUESTION,
    });
    const publicShare = await readInviteShare(page);
    await closeInviteShareDialog(page);
    const approvalClub = await registerClubThroughScreen(page, {
      clubName: '승인 비공개 모임',
      visibility: '비공개',
      joinApprovalEnabled: true,
      joinQuestion: JOIN_QUESTION,
    });
    expect(approvalClub.requestBody.joinApprovalEnabled).toBe(true);
    const approvalShare = await readInviteShare(page);

    const visitorPage = await openOtherPage();
    await signupOtherUserThroughScreen(visitorPage, testInfo, '삼투이');
    for (const [club, share] of [
      [publicClub, publicShare],
      [approvalClub, approvalShare],
    ] as const) {
      await openInvitePage(visitorPage, share.inviteLinkPath, club.clubName);
      const joinRequest = visitorPage.getByRole('button', { name: TEXT.JOIN_REQUEST, exact: true });
      await expect(joinRequest, `${club.clubName} 링크 신청`).toBeEnabled();
      await expect(joinButton(visitorPage)).toHaveCount(0);
      await joinRequest.click();
      const joinRequestForm = joinRequestDialog(visitorPage);
      await expect(joinRequestForm).toBeVisible();
      await joinRequestForm.getByRole('textbox', { name: JOIN_QUESTION }).fill(JOIN_ANSWER);
      const registered = visitorPage.waitForResponse((response) =>
        isPost(response, API_PATH.INVITE_LINK_JOIN_REQUESTS(share.inviteLinkToken))
      );
      await joinRequestForm.getByRole('button', { name: '신청하기', exact: true }).click();
      expect((await registered).status(), `${club.clubName} 링크 신청 응답`).toBe(200);
      await expect(joinRequestForm).toBeHidden();
      await expect(visitorPage.getByText(TEXT.JOIN_REQUEST_SUBMITTED, { exact: true })).toBeVisible();
      await expect(visitorPage.getByText(TEXT.JOIN_REQUEST_WAITING_APPROVAL, { exact: true })).toBeVisible();
      await expect(visitorPage.getByText(TEXT.JOIN_REQUEST_DTM_WITH_ANSWER)).toBeVisible();
      await expect(visitorPage.getByRole('button', { name: TEXT.JOIN_REQUEST_CANCEL, exact: true })).toBeVisible();
      await expect(joinRequest).toHaveCount(0);

      const dialog = await openInviteCodeConfirmDialog(visitorPage);
      expect((await submitInviteCode(visitorPage, dialog, share.inviteCode)).status).toBe(200);
      await expect(visitorPage).toHaveURL((url) => url.pathname === '/invite/code');
      await expect(visitorPage.getByRole('heading', { name: club.clubName, level: 1 })).toBeVisible();
      await expect(visitorPage.getByRole('button', { name: '바로 참여하기' }), `${club.clubName} 코드 참여`).toBeEnabled();
    }
  });

  test('코드 참여 결과를 모른 채 새로고침해도 모임 홈으로 간다', async ({ page, openOtherPage }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, { clubName: '결과 모름 코드 모임', visibility: '비공개' });
    const share = await readInviteShare(page);

    const memberPage = await openOtherPage();
    await signupOtherUserThroughScreen(memberPage, testInfo, '삼투이');
    const dialog = await openInviteCodeConfirmDialog(memberPage);
    expect((await submitInviteCode(memberPage, dialog, share.inviteCode)).status).toBe(200);
    await expect(memberPage).toHaveURL((url) => url.pathname === '/invite/code');
    await expect(memberPage.getByRole('heading', { name: club.clubName, level: 1 })).toBeVisible();

    // 실서버만으로는 커밋 뒤 응답이 끊기는 상황을 만들 수 없어, 첫 참여 요청만 서버에 보낸 뒤 응답을 버려 결과 모름을 재현한다.
    // 사전 요청(OPTIONS)과 새로고침 뒤의 재확인은 실서버로 그대로 보낸다
    let isResponseDropped = false;
    await memberPage.route(
      (url) => url.pathname === API_PATH.INVITE_CODE_JOIN,
      async (route) => {
        if (route.request().method() !== 'POST' || isResponseDropped) return route.continue();
        isResponseDropped = true;
        await route.fetch();
        await route.abort();
      }
    );
    await memberPage.getByRole('button', { name: '바로 참여하기' }).click();
    await expect(memberPage.getByText(TEXT.UNKNOWN_RESULT, { exact: true })).toBeVisible();

    await memberPage.reload();
    await expect(memberPage).toHaveURL((url) => url.pathname === `/clubs/${club.clubId}`);
    await expect(memberPage.getByRole('heading', { name: club.clubName, level: 1 })).toBeVisible();
    await expect(memberPage.getByText(TEXT.INVITE_CODE_USED, { exact: true })).toHaveCount(0);
  });

  test('죽은 세션 마커로 연 초대 페이지는 창을 다시 봐도 공개 화면을 유지한다', async ({ page, openOtherPage }, testInfo) => {
    await signupClubTestAccountThroughScreen(page, testInfo);
    const club = await registerClubThroughScreen(page, { clubName: '죽은 마커 모임', visibility: '비공개' });
    const share = await readInviteShare(page);

    // 리프레시 토큰 없이 마커 쿠키만 있는 상태가 죽은 세션이다. 응답을 바꾸지 않고 쿠키만 심는다
    const guestPage = await openOtherPage();
    await guestPage.context().addCookies([{ name: 'session_marker', value: '1', url: String(testInfo.project.use.baseURL) }]);
    let sessionRequestCount = 0;
    guestPage.on('request', (request) => {
      const { pathname } = new URL(request.url());
      if (pathname === API_PATH.CLUB_INVITE(share.inviteLinkToken) || pathname === API_PATH.REFRESH) sessionRequestCount += 1;
    });
    await openInvitePage(guestPage, share.inviteLinkPath, club.clubName);
    await expect(joinButton(guestPage)).toBeVisible();
    const settledSessionRequestCount = sessionRequestCount;
    expect(settledSessionRequestCount, '인증 조회나 리프레시를 거쳐 공개 화면이 되었다').toBeGreaterThan(0);

    const publicRefetched = guestPage.waitForResponse(
      (response) => new URL(response.url()).pathname === API_PATH.PUBLIC_CLUB_INVITE(share.inviteLinkToken)
    );
    await guestPage.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
      window.dispatchEvent(new Event('offline'));
      window.dispatchEvent(new Event('online'));
    });
    expect((await publicRefetched).status()).toBe(200);
    await expect(joinButton(guestPage)).toBeVisible();
    expect(sessionRequestCount).toBe(settledSessionRequestCount);
  });
});
