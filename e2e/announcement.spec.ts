import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';

import { expectLoggedIn, submitLogin, waitForAccessExpired } from './helpers/account';
import { BACKEND_SKIP_REASON, buildHeaders, isBackendLive, isPost, replaceGetData } from './helpers/backend';
import {
  loginAs,
  loginByApi,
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
import { getKstNow, toDtText } from './helpers/meeting';

const API_PATH = {
  ANNOUNCEMENTS: (clubId: number) => `/v1/clubs/${clubId}/announcements`,
  ANNOUNCEMENT: (clubId: number, announcementId: number) => `/v1/clubs/${clubId}/announcements/${announcementId}`,
  CLUB_HOME: (clubId: number) => `/v1/clubs/${clubId}/home`,
} as const;

const ROUTE = {
  CLUB_HOME: (clubId: number) => `/clubs/${clubId}`,
  MEETINGS: (clubId: number) => `/clubs/${clubId}/meetings`,
  ANNOUNCEMENTS: (clubId: number) => `/clubs/${clubId}/announcements`,
  BOOKSHELF: (clubId: number) => `/clubs/${clubId}/bookshelf`,
} as const;

const TEXT = {
  TITLE: '공지',
  EMPTY: '아직 공지가 없어요',
  PINNED: '고정',
  MORE: '더 보기',

  REGISTER: '공지 쓰기',
  ANNOUNCEMENT_TITLE_LABEL: '제목',
  ANNOUNCEMENT_TEXT_LABEL: '내용',
  PINNED_LABEL: '맨 위에 고정',
  REGISTER_SUBMIT: '올리기',
  UPDATE: '수정',
  UPDATE_SUBMIT: '저장',
  DELETE: '삭제',
  CANCEL: '취소',

  REGISTERED: '공지를 올렸어요',
  UPDATED: '공지를 고쳤어요',
  DELETED: '공지를 지웠어요',
  REQ_FAILED: '잠시 문제가 생겼어요. 다시 시도해 주세요',
  UNKNOWN_RESULT: '처리됐는지 확인하지 못했어요',
  RETRY: '다시 확인',

  DELETE_ALERT_TITLE: '이 공지를 지울까요?',
  BACK: '돌아가기',
  DELETE_CONFIRM: '지우기',
  CANCEL_ALERT_TITLE: '작성 중인 내용이 저장되지 않아요.',
  CANCEL_ALERT_DESCRIPTION: '나갈까요?',
  CONTINUE: '계속 쓰기',
  LEAVE: '나가기',

  CLUB_TABS: '모임 탭',
  MEETINGS_TAB: '회차',
  ANNOUNCEMENTS_TAB: '공지',
  CLOSED_CLUB: '끝난 모임',
  NOTIFICATIONS: '알림',
  UNREAD_NOTIFICATIONS: (unreadCount: number) => `알림, 안 읽은 알림 ${unreadCount}개`,
  ANNOUNCEMENT_PINNED_NOTIFICATION: (announcementTitle: string) => `새 공지가 올라왔어요: ${announcementTitle}`,
  READ_BOOK_COUNT: (count: number) => `함께 읽은 책 ${count}권`,
} as const;

// signupClubTestAccountThroughScreen 이 모임장에게 주는 닉네임이다
const LEADER_NICKNAME = '이투이';
const PAGE_SIZE = 20;
const TEST_TIMEOUT_MS = 240_000;

test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);

test.beforeEach(() => {
  test.setTimeout(TEST_TIMEOUT_MS);
});

interface AnnouncementInput {
  announcementTitle: string;
  announcementText: string;
  pinned?: boolean;
}

interface AnnouncementListData {
  pinnedAnnouncement: { announcementTitle: string; announcementDtm: string } | null;
  announcementList: { announcementTitle: string; announcementDtm: string }[];
}

interface LeaderClub {
  leader: ClubTestAccount;
  apiPage: Page;
  clubId: number;
}

// 끝나면 page 는 모임장으로 로그인한 화면이다
async function prepareClub(
  page: Page,
  openOtherPage: () => Promise<Page>,
  testInfo: TestInfo
): Promise<LeaderClub> {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  return { leader, apiPage, clubId };
}

async function joinMembersByApi(
  { leader, apiPage, clubId }: LeaderClub,
  testInfo: TestInfo,
  nicknameList: readonly string[]
): Promise<ClubTestAccount[]> {
  const memberList = await signupClubTestAccountsByApi(apiPage, testInfo, leader.apiOrigin, nicknameList);
  await joinClubByInviteLinkByApi(apiPage, leader, clubId, memberList);
  return memberList;
}

async function registerAnnouncementsByApi(
  { leader, apiPage, clubId }: LeaderClub,
  announcementList: readonly AnnouncementInput[]
): Promise<void> {
  const accessToken = await loginByApi(apiPage, leader);
  for (const { announcementTitle, announcementText, pinned = false } of announcementList) {
    const response = await apiPage.request.post(`${leader.apiOrigin}${API_PATH.ANNOUNCEMENTS(clubId)}`, {
      data: { announcementRegisterReqId: randomUUID(), announcementTitle, announcementText, pinned },
      headers: buildHeaders(accessToken),
    });
    expect(response.status(), `'${announcementTitle}' 올리기 응답 ${await response.text()}`).toBe(200);
  }
}

const mainOf = (page: Page): Locator => page.getByRole('main');

const announcementHeading = (page: Page): Locator =>
  mainOf(page).getByRole('heading', { name: TEXT.TITLE, level: 2, exact: true });

const announcementRows = (page: Page): Locator => mainOf(page).getByRole('listitem');

const announcementRow = (page: Page, announcementTitle: string): Locator =>
  announcementRows(page).filter({ hasText: announcementTitle });

const toggleButton = (row: Locator): Locator => row.locator('button[aria-expanded]');

const mainButton = (page: Page, name: string): Locator => mainOf(page).getByRole('button', { name, exact: true });

const rowButton = (row: Locator, name: string): Locator => row.getByRole('button', { name, exact: true });

const alertOf = (page: Page, title: string): Locator => page.getByRole('alertdialog', { name: title, exact: true });

const clubTab = (page: Page, name: string): Locator =>
  page.getByRole('navigation', { name: TEXT.CLUB_TABS }).getByRole('link', { name, exact: true });

const form = {
  title: (page: Page) => mainOf(page).getByRole('textbox', { name: TEXT.ANNOUNCEMENT_TITLE_LABEL, exact: true }),
  text: (page: Page) => mainOf(page).getByRole('textbox', { name: TEXT.ANNOUNCEMENT_TEXT_LABEL, exact: true }),
  pinned: (page: Page) => mainOf(page).getByRole('checkbox', { name: TEXT.PINNED_LABEL, exact: true }),
} as const;

async function openAnnouncements(page: Page, clubId: number): Promise<void> {
  await page.goto(ROUTE.ANNOUNCEMENTS(clubId));
  await waitForHydration(page);
  await expect(announcementHeading(page)).toBeVisible();
}

async function expandRow(row: Locator): Promise<void> {
  await expect(toggleButton(row)).toHaveAttribute('aria-expanded', 'false');
  await toggleButton(row).click();
  await expect(toggleButton(row)).toHaveAttribute('aria-expanded', 'true');
}

async function fillForm(page: Page, { announcementTitle, announcementText, pinned = false }: AnnouncementInput): Promise<void> {
  await form.title(page).fill(announcementTitle);
  await form.text(page).fill(announcementText);
  if (pinned) await form.pinned(page).click();
  await expect(form.pinned(page)).toBeChecked({ checked: pinned });
}

async function expectFormValues(
  page: Page,
  { announcementTitle, announcementText, pinned = false }: AnnouncementInput
): Promise<void> {
  await expect(form.title(page)).toHaveValue(announcementTitle);
  await expect(form.text(page)).toHaveValue(announcementText);
  await expect(form.pinned(page)).toBeChecked({ checked: pinned });
}

async function registerAnnouncementThroughScreen(page: Page, clubId: number, input: AnnouncementInput): Promise<void> {
  await mainButton(page, TEXT.REGISTER).click();
  await fillForm(page, input);
  const registered = page.waitForResponse((response) => isPost(response, API_PATH.ANNOUNCEMENTS(clubId)));
  await mainButton(page, TEXT.REGISTER_SUBMIT).click();
  expect((await registered).status(), '공지 올리기 응답').toBe(200);
  await expect(visibleText(page, TEXT.REGISTERED)).toBeVisible();
  await expect(form.title(page)).toHaveCount(0);
}

async function submitAndReadStatus(page: Page, method: 'PUT' | 'DELETE', button: Locator): Promise<number> {
  const received = page.waitForResponse(
    (response) =>
      response.request().method() === method &&
      /^\/v1\/clubs\/\d+\/announcements\/\d+$/.test(new URL(response.url()).pathname)
  );
  await button.click();
  return (await received).status();
}

test('모임원에게는 공지 쓰기가 없다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  const [subLeader, member] = await joinMembersByApi(club, testInfo, ['삼투이', '사투이']);
  await updateClubMemberRoleByApi(apiPage, leader, clubId, subLeader.account.nickname, 'SUB_LEADER');
  const announcement = { announcementTitle: '모임장이 올린 공지', announcementText: '모두가 읽을 내용' };
  await registerAnnouncementsByApi(club, [announcement]);

  const [subLeaderPage, memberPage] = [await openOtherPage(), await openOtherPage()];
  await loginAs(subLeaderPage, subLeader);
  await loginAs(memberPage, member);
  for (const { rolePage, isManager, isWritable } of [
    { rolePage: page, isManager: true, isWritable: true },
    { rolePage: subLeaderPage, isManager: true, isWritable: false },
    { rolePage: memberPage, isManager: false, isWritable: false },
  ]) {
    await openAnnouncements(rolePage, clubId);
    const row = announcementRow(rolePage, announcement.announcementTitle);
    await expandRow(row);
    await expect(visibleText(row, announcement.announcementText)).toBeVisible();
    await expect(mainButton(rolePage, TEXT.REGISTER)).toHaveCount(isManager ? 1 : 0);
    for (const name of [TEXT.UPDATE, TEXT.DELETE]) await expect(rowButton(row, name)).toHaveCount(isWritable ? 1 : 0);
  }
});

test('고정 공지는 하나만 남는다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  await registerAnnouncementsByApi(club, [
    { announcementTitle: '첫째로 올린 공지', announcementText: '첫째 내용' },
    { announcementTitle: '둘째로 올린 공지', announcementText: '둘째 내용', pinned: true },
    { announcementTitle: '셋째로 올린 공지', announcementText: '셋째 내용' },
  ]);

  await openAnnouncements(page, club.clubId);
  await expect(announcementRows(page)).toHaveText([/둘째로 올린 공지/, /셋째로 올린 공지/, /첫째로 올린 공지/]);
  const previousRow = announcementRow(page, '둘째로 올린 공지');
  await expect(visibleText(previousRow, TEXT.PINNED)).toBeVisible();

  await registerAnnouncementThroughScreen(page, club.clubId, {
    announcementTitle: '넷째로 올린 공지',
    announcementText: '넷째 내용',
    pinned: true,
  });
  await expect(announcementRows(page)).toHaveText([
    /넷째로 올린 공지/,
    /셋째로 올린 공지/,
    /둘째로 올린 공지/,
    /첫째로 올린 공지/,
  ]);
  const pinnedRow = announcementRow(page, '넷째로 올린 공지');
  await expect(visibleText(pinnedRow, TEXT.PINNED)).toBeVisible();
  await expect(toggleButton(pinnedRow), '고정 공지는 펼쳐져 있다').toHaveAttribute('aria-expanded', 'true');
  await expect(visibleText(pinnedRow, '넷째 내용')).toBeVisible();
  await expect(visibleText(mainOf(page), TEXT.PINNED), '고정 표시는 하나다').toHaveCount(1);
});

test('공지를 누르면 본문이 펼쳐진다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  await registerAnnouncementsByApi(club, [
    { announcementTitle: '펼치지 않을 공지', announcementText: '펼치지 않은 내용' },
    { announcementTitle: '펼쳐 볼 공지', announcementText: '첫 줄이에요\n둘째 줄이에요' },
  ]);

  await openAnnouncements(page, club.clubId);
  const row = announcementRow(page, '펼쳐 볼 공지');
  await expect(visibleText(row, `${LEADER_NICKNAME} · ${toDtText(getKstNow())}`)).toBeVisible();
  const text = visibleText(row, /^첫 줄이에요\s+둘째 줄이에요$/);
  await expect(toggleButton(row)).toHaveAttribute('aria-expanded', 'false');
  await expect(text).toHaveCount(0);

  await expandRow(row);
  await expect(text).toBeVisible();
  expect(await text.innerText(), '쓴 줄바꿈을 지킨다').toBe('첫 줄이에요\n둘째 줄이에요');
  await expect(toggleButton(announcementRow(page, '펼치지 않을 공지'))).toHaveAttribute('aria-expanded', 'false');

  await toggleButton(row).click();
  await expect(toggleButton(row)).toHaveAttribute('aria-expanded', 'false');
  await expect(text).toHaveCount(0);
});

test('올리기에 실패하면 입력이 남는다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo);
  const written = { announcementTitle: '올리지 못한 공지', announcementText: '올리지 못한 내용\n둘째 줄', pinned: true };
  await openAnnouncements(page, clubId);
  await mainButton(page, TEXT.REGISTER).click();
  await fillForm(page, written);

  await page.route(
    (url) => url.pathname === API_PATH.ANNOUNCEMENTS(clubId),
    (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 500, json: { code: '900001', message: 'server error', data: null } })
        : route.fallback()
  );
  await mainButton(page, TEXT.REGISTER_SUBMIT).click();
  await expect(visibleText(page, TEXT.REQ_FAILED)).toBeVisible();
  await expectFormValues(page, written);
  await expect(form.title(page)).toBeEditable();
  await expect(mainButton(page, TEXT.REGISTER_SUBMIT)).toBeEnabled();
});

test('공지가 없으면 빈 문구가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo);
  await page.goto(ROUTE.CLUB_HOME(clubId));
  await waitForHydration(page);
  await clubTab(page, TEXT.ANNOUNCEMENTS_TAB).click();
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.ANNOUNCEMENTS(clubId));
  await expect(clubTab(page, TEXT.ANNOUNCEMENTS_TAB)).toHaveAttribute('aria-current', 'page');

  const empty = visibleText(mainOf(page), TEXT.EMPTY);
  await expect(empty).toBeVisible();
  await expect(announcementRows(page)).toHaveCount(0);

  await registerAnnouncementThroughScreen(page, clubId, {
    announcementTitle: '처음 올린 공지',
    announcementText: '처음 올린 내용',
  });
  await expect(announcementRows(page)).toHaveText([/처음 올린 공지/]);
  await expect(empty).toHaveCount(0);
});

test('모임 홈에 고정 공지가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, ['삼투이']);
  await registerAnnouncementsByApi(club, [
    { announcementTitle: '모임 홈에 보일 공지', announcementText: '모임 홈에는 없는 내용', pinned: true },
    { announcementTitle: '고정하지 않은 공지', announcementText: '고정하지 않은 내용' },
  ]);

  const memberPage = await openOtherPage();
  await loginAs(memberPage, member);
  await memberPage.goto(ROUTE.CLUB_HOME(clubId));
  await waitForHydration(memberPage);
  const main = mainOf(memberPage);
  const card = main.getByRole('link').filter({ hasText: '모임 홈에 보일 공지' });
  await expect(card).toHaveAttribute('href', ROUTE.ANNOUNCEMENTS(clubId));
  for (const text of [TEXT.PINNED, TEXT.TITLE, '모임 홈에 보일 공지', `${toDtText(getKstNow())} · ${LEADER_NICKNAME}`]) {
    await expect(visibleText(card, text)).toBeVisible();
  }
  await expect(main.getByText('모임 홈에는 없는 내용')).toHaveCount(0);
  await expect(main.getByText('고정하지 않은 공지')).toHaveCount(0);

  await card.click();
  await expect(memberPage).toHaveURL((url) => url.pathname === ROUTE.ANNOUNCEMENTS(clubId));
  await expect(announcementRows(memberPage)).toHaveText([/모임 홈에 보일 공지/, /고정하지 않은 공지/]);
  await expect(visibleText(main, '모임 홈에는 없는 내용')).toBeVisible();
});

test('만료 뒤 새로고침해도 공지 화면이 열린다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(300_000);
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, clubId } = club;
  await registerAnnouncementsByApi(club, [{ announcementTitle: '만료 뒤 볼 공지', announcementText: '만료 뒤 볼 내용' }]);

  for (const { path, screen } of [
    { path: ROUTE.ANNOUNCEMENTS(clubId), screen: announcementRow(page, '만료 뒤 볼 공지') },
    {
      path: ROUTE.BOOKSHELF(clubId),
      screen: mainOf(page).getByRole('heading', { name: TEXT.READ_BOOK_COUNT(0), level: 2, exact: true }),
    },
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

test('공지가 많으면 더 보기로 이어 본다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { clubId } = club;
  const toAnnouncement = (order: number): AnnouncementInput => ({
    announcementTitle: `이어 볼 공지 ${order}번`,
    announcementText: `${order}번 내용`,
  });
  const toOrderList = (first: number, last: number): RegExp[] =>
    Array.from({ length: first - last + 1 }, (_, index) => new RegExp(`이어 볼 공지 ${first - index}번`));
  await registerAnnouncementsByApi(club, [
    { announcementTitle: '맨 위에 둔 공지', announcementText: '맨 위에 둔 내용', pinned: true },
    ...Array.from({ length: PAGE_SIZE }, (_, index) => toAnnouncement(index + 1)),
  ]);

  await openAnnouncements(page, clubId);
  await expect(announcementRows(page)).toHaveText([/맨 위에 둔 공지/, ...toOrderList(PAGE_SIZE, 1)]);
  await expect(mainButton(page, TEXT.MORE), '고정 공지를 뺀 공지가 20개면 없다').toHaveCount(0);

  await registerAnnouncementsByApi(club, [toAnnouncement(PAGE_SIZE + 1)]);
  await openAnnouncements(page, clubId);
  await expect(announcementRows(page)).toHaveText([/맨 위에 둔 공지/, ...toOrderList(PAGE_SIZE + 1, 2)]);
  const nextPage = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname === API_PATH.ANNOUNCEMENTS(clubId) &&
      new URL(response.url()).searchParams.has('lastAnnouncementId')
  );
  await mainButton(page, TEXT.MORE).click();
  expect((await nextPage).status(), '이어 받은 공지 응답').toBe(200);
  await expect(announcementRows(page)).toHaveText([/맨 위에 둔 공지/, ...toOrderList(PAGE_SIZE + 1, 1)]);
  await expect(mainButton(page, TEXT.MORE)).toHaveCount(0);
});

test('공지를 고치고 지운다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { clubId } = club;
  await registerAnnouncementsByApi(club, [{ announcementTitle: '그대로 둘 공지', announcementText: '그대로 둘 내용' }]);
  const registered = { announcementTitle: '고치기 전 공지', announcementText: '고치기 전 내용' };
  const updated = { announcementTitle: '고친 뒤 공지', announcementText: '고친 뒤 내용' };

  await openAnnouncements(page, clubId);
  await registerAnnouncementThroughScreen(page, clubId, registered);
  await expect(announcementRows(page)).toHaveText([/고치기 전 공지/, /그대로 둘 공지/]);

  const registeredRow = announcementRow(page, registered.announcementTitle);
  await expandRow(registeredRow);
  await rowButton(registeredRow, TEXT.UPDATE).click();
  await expectFormValues(page, registered);
  await fillForm(page, updated);
  expect(await submitAndReadStatus(page, 'PUT', mainButton(page, TEXT.UPDATE_SUBMIT)), '공지 고치기 응답').toBe(200);
  await expect(visibleText(page, TEXT.UPDATED)).toBeVisible();
  await expect(form.title(page)).toHaveCount(0);
  await expect(announcementRows(page)).toHaveText([/고친 뒤 공지/, /그대로 둘 공지/]);
  const updatedRow = announcementRow(page, updated.announcementTitle);
  await expect(visibleText(updatedRow, updated.announcementText)).toBeVisible();

  const alert = alertOf(page, TEXT.DELETE_ALERT_TITLE);
  await rowButton(updatedRow, TEXT.DELETE).click();
  await expect(alert.getByRole('button')).toHaveText([TEXT.BACK, TEXT.DELETE_CONFIRM]);
  await alert.getByRole('button', { name: TEXT.BACK, exact: true }).click();
  await expect(alert).toHaveCount(0);
  await expect(updatedRow).toBeVisible();

  await rowButton(updatedRow, TEXT.DELETE).click();
  const deleteConfirm = alert.getByRole('button', { name: TEXT.DELETE_CONFIRM, exact: true });
  expect(await submitAndReadStatus(page, 'DELETE', deleteConfirm), '공지 지우기 응답').toBe(200);
  await expect(visibleText(page, TEXT.DELETED)).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(announcementRows(page)).toHaveText([/그대로 둘 공지/]);
});

test('쓰던 공지를 취소하면 확인한다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const saved = { announcementTitle: '고치다 말 공지', announcementText: '고치다 말 내용' };
  await registerAnnouncementsByApi(club, [saved]);
  const methodList: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith(API_PATH.ANNOUNCEMENTS(club.clubId))) methodList.push(request.method());
  });
  await openAnnouncements(page, club.clubId);
  const alert = alertOf(page, TEXT.CANCEL_ALERT_TITLE);
  const row = announcementRow(page, saved.announcementTitle);
  await expandRow(row);

  await mainButton(page, TEXT.REGISTER).click();
  await form.pinned(page).click();
  await expect(form.pinned(page)).toBeChecked();
  await mainButton(page, TEXT.CANCEL).click();
  await expect(form.title(page), '쓴 글이 없으면 고정을 체크했어도 바로 닫힌다').toHaveCount(0);
  await expect(alert).toHaveCount(0);

  for (const { opener, initial, written } of [
    {
      opener: mainButton(page, TEXT.REGISTER),
      initial: { announcementTitle: '', announcementText: '' },
      written: { announcementTitle: '쓰다 만 공지', announcementText: '쓰다 만 내용' },
    },
    { opener: rowButton(row, TEXT.UPDATE), initial: saved, written: { ...saved, announcementText: '바꾸다 만 내용' } },
  ]) {
    await opener.click();
    await expectFormValues(page, initial);
    await mainButton(page, TEXT.CANCEL).click();
    await expect(form.title(page), '쓰거나 바꾼 것이 없으면 바로 닫힌다').toHaveCount(0);
    await expect(alert).toHaveCount(0);

    await opener.click();
    await fillForm(page, written);
    await mainButton(page, TEXT.CANCEL).click();
    await expect(alert).toBeVisible();
    await expect(alert).toHaveAccessibleDescription(TEXT.CANCEL_ALERT_DESCRIPTION);
    await expect(alert.getByRole('button')).toHaveText([TEXT.CONTINUE, TEXT.LEAVE]);
    await alert.getByRole('button', { name: TEXT.CONTINUE, exact: true }).click();
    await expect(alert).toHaveCount(0);
    await expectFormValues(page, written);

    await mainButton(page, TEXT.CANCEL).click();
    await alert.getByRole('button', { name: TEXT.LEAVE, exact: true }).click();
    await expect(form.title(page)).toHaveCount(0);
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.ANNOUNCEMENTS(club.clubId));
    await expect(announcementRows(page)).toHaveText([/고치다 말 공지/]);
    await expect(visibleText(row, saved.announcementText)).toBeVisible();
    expect(new Set(methodList), '올리거나 저장하는 요청을 보내지 않았다').toEqual(new Set(['GET']));
  }

  await openAnnouncements(page, club.clubId);
  await expect(announcementRows(page), '서버에도 처음 공지만 있다').toHaveText([/고치다 말 공지/]);
  await expandRow(row);
  await expect(visibleText(row, saved.announcementText)).toBeVisible();
});

test('끝난 모임의 공지는 읽기만 한다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { leader, apiPage, clubId } = club;
  await registerAnnouncementsByApi(club, [
    { announcementTitle: '끝난 뒤 펼칠 공지', announcementText: '끝난 뒤 펼친 내용' },
    { announcementTitle: '끝난 뒤에도 고정된 공지', announcementText: '끝난 뒤에도 고정된 내용', pinned: true },
  ]);
  const row = announcementRow(page, '끝난 뒤 펼칠 공지');
  const pinnedRow = announcementRow(page, '끝난 뒤에도 고정된 공지');
  const expectAnnouncements = async (writeButtonCount: 0 | 1) => {
    await openAnnouncements(page, clubId);
    await expandRow(row);
    await expect(visibleText(row, '끝난 뒤 펼친 내용')).toBeVisible();
    await expect(visibleText(pinnedRow, '끝난 뒤에도 고정된 내용')).toBeVisible();
    await expect(mainButton(page, TEXT.REGISTER)).toHaveCount(writeButtonCount);
    for (const announcement of [row, pinnedRow]) {
      for (const name of [TEXT.UPDATE, TEXT.DELETE]) {
        await expect(rowButton(announcement, name)).toHaveCount(writeButtonCount);
      }
    }
  };

  await expectAnnouncements(1);
  await closeClubByApi(apiPage, leader, clubId);
  await expectAnnouncements(0);
  await expect(visibleText(mainOf(page), TEXT.CLOSED_CLUB)).toBeVisible();
});

test('지난해 공지에는 연도가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(page, openOtherPage, testInfo);
  const { clubId } = club;
  const [pinnedTitle, lastYearTitle, thisYearTitle] = ['지난해에 고정한 공지', '지난해에 올린 공지', '올해 올린 공지'];
  await registerAnnouncementsByApi(club, [
    { announcementTitle: pinnedTitle, announcementText: '고정한 내용', pinned: true },
    { announcementTitle: lastYearTitle, announcementText: '지난해 내용' },
    { announcementTitle: thisYearTitle, announcementText: '올해 내용' },
  ]);
  const lastYear = Number(getKstNow().slice(0, 4)) - 1;
  const announcementDtm = `${lastYear}-12-16T10:00:00`;
  const lastYearDtText = `${lastYear}년 12월 16일`;

  await replaceGetData<AnnouncementListData>(page, API_PATH.ANNOUNCEMENTS(clubId), (data) => ({
    ...data,
    pinnedAnnouncement: data.pinnedAnnouncement && { ...data.pinnedAnnouncement, announcementDtm },
    announcementList: data.announcementList.map((announcement) =>
      announcement.announcementTitle === lastYearTitle ? { ...announcement, announcementDtm } : announcement
    ),
  }));
  await openAnnouncements(page, clubId);
  for (const [announcementTitle, dtText] of [
    [pinnedTitle, lastYearDtText],
    [lastYearTitle, lastYearDtText],
    [thisYearTitle, toDtText(getKstNow())],
  ]) {
    await expect(
      visibleText(announcementRow(page, announcementTitle), `${LEADER_NICKNAME} · ${dtText}`)
    ).toBeVisible();
  }

  await replaceGetData<Pick<AnnouncementListData, 'pinnedAnnouncement'>>(page, API_PATH.CLUB_HOME(clubId), (data) => ({
    ...data,
    pinnedAnnouncement: data.pinnedAnnouncement && { ...data.pinnedAnnouncement, announcementDtm },
  }));
  await page.goto(ROUTE.CLUB_HOME(clubId));
  await waitForHydration(page);
  const card = mainOf(page).getByRole('link').filter({ hasText: pinnedTitle });
  await expect(visibleText(card, `${lastYearDtText} · ${LEADER_NICKNAME}`)).toBeVisible();
});

test('응답이 끊겨도 공지가 두 번 올라가지 않는다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo);
  const written = { announcementTitle: '한 번만 올라갈 공지', announcementText: '한 번만 올라갈 내용' };
  await openAnnouncements(page, clubId);
  await mainButton(page, TEXT.REGISTER).click();
  await fillForm(page, written);

  // 응답을 잃는 상황은 실서버로 만들 수 없다. 서버에는 실제로 보내 공지를 올리게 하고 브라우저에는 첫 응답을 주지 않는다
  const requestBodyList: unknown[] = [];
  let firstStatus: number | null = null;
  await page.route(
    (url) => url.pathname === API_PATH.ANNOUNCEMENTS(clubId),
    async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      requestBodyList.push(route.request().postDataJSON());
      if (requestBodyList.length > 1) return route.fallback();
      firstStatus = (await route.fetch()).status();
      await route.abort('failed');
    }
  );
  await mainButton(page, TEXT.REGISTER_SUBMIT).click();
  await expect.poll(() => firstStatus, { message: '첫 요청은 서버가 실제로 처리했다' }).toBe(200);
  await expect(visibleText(page, TEXT.UNKNOWN_RESULT)).toBeVisible();
  await expectFormValues(page, written);
  for (const field of [form.title(page), form.text(page), form.pinned(page)]) await expect(field).toBeDisabled();

  const retried = page.waitForResponse((response) => isPost(response, API_PATH.ANNOUNCEMENTS(clubId)));
  await page.getByRole('button', { name: TEXT.RETRY, exact: true }).click();
  expect((await retried).status(), '다시 보낸 올리기 응답').toBe(200);
  await expect(visibleText(page, TEXT.REGISTERED)).toBeVisible();
  await expect(form.title(page)).toHaveCount(0);
  await expect(announcementRows(page)).toHaveText([/한 번만 올라갈 공지/]);
  expect(requestBodyList).toHaveLength(2);
  expect(requestBodyList[0]).toMatchObject({ ...written, announcementRegisterReqId: expect.any(String) });
  expect(requestBodyList[1], '같은 요청 번호와 같은 본문으로 다시 보낸다').toEqual(requestBodyList[0]);
});

test('저장하지 않은 공지가 있을 때만 이탈 경고가 뜬다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo);
  const written = { announcementTitle: '떠나기 전에 쓴 공지', announcementText: '떠나기 전에 쓴 내용' };
  const dialogTypeList: string[] = [];
  let isLeaving = false;
  page.on('dialog', (dialog) => {
    dialogTypeList.push(dialog.type());
    void (isLeaving ? dialog.accept() : dialog.dismiss());
  });
  const leaveToMeetings = async () => {
    await clubTab(page, TEXT.MEETINGS_TAB).click();
    await expect(page).toHaveURL((url) => url.pathname === ROUTE.MEETINGS(clubId));
    await expect(clubTab(page, TEXT.MEETINGS_TAB)).toHaveAttribute('aria-current', 'page');
    await expectLoggedIn(page);
  };

  await openAnnouncements(page, clubId);
  await mainButton(page, TEXT.REGISTER).click();
  await expect(form.title(page)).toBeVisible();
  await leaveToMeetings();
  expect(dialogTypeList, '쓴 내용이 없다').toEqual([]);

  await openAnnouncements(page, clubId);
  await mainButton(page, TEXT.REGISTER).click();
  await fillForm(page, written);
  await clubTab(page, TEXT.MEETINGS_TAB).click();
  await expect.poll(() => dialogTypeList, { message: '쓴 내용이 있다' }).toEqual(['beforeunload']);
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.ANNOUNCEMENTS(clubId));
  await expectFormValues(page, written);

  isLeaving = true;
  await leaveToMeetings();
  expect(dialogTypeList).toEqual(['beforeunload', 'beforeunload']);
});

// 빈 공지 화면을 본 뒤에 고정하고, 문서를 새로 열지 않고 종으로 간다. 새로 열면 캐시가 비어 낡은 화면을 잡지 못한다
test('고정 공지 알림을 누르면 공지 화면이 열린다', async ({ page, openOtherPage }, testInfo) => {
  const club = await prepareClub(await openOtherPage(), openOtherPage, testInfo);
  const { clubId } = club;
  const [member] = await joinMembersByApi(club, testInfo, ['삼투이']);
  await loginAs(page, member);
  await openAnnouncements(page, clubId);
  await expect(visibleText(mainOf(page), TEXT.EMPTY)).toBeVisible();
  await page.evaluate(() => {
    Object.assign(window, { e2eSameDocument: true });
  });

  const announcement = { announcementTitle: '알림으로 알릴 공지', announcementText: '알림을 눌러 볼 내용', pinned: true };
  await registerAnnouncementsByApi(club, [announcement]);
  await page.getByRole('banner').getByRole('link', { name: /^알림/ }).click();
  await expect(page.getByRole('heading', { name: TEXT.NOTIFICATIONS, level: 1 })).toBeVisible();
  await mainOf(page)
    .getByRole('listitem')
    .filter({ hasText: TEXT.ANNOUNCEMENT_PINNED_NOTIFICATION(announcement.announcementTitle) })
    .getByRole('link')
    .click();

  await expect(page).toHaveURL((url) => url.pathname === ROUTE.ANNOUNCEMENTS(clubId));
  await expect(
    visibleText(announcementRow(page, announcement.announcementTitle), announcement.announcementText)
  ).toBeVisible();
  expect(await page.evaluate(() => 'e2eSameDocument' in window), '처음 연 문서 그대로다').toBe(true);
});

test('고정해 올리면 내 종에도 점이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const { clubId } = await prepareClub(page, openOtherPage, testInfo);
  await openAnnouncements(page, clubId);
  const bell = page.getByRole('banner').getByRole('link', { name: /^알림/ });
  await expect(bell).toHaveAccessibleName(TEXT.NOTIFICATIONS);

  // 고정하지 않은 공지는 알림을 만들지 않으므로, 점이 고정 때문에 생긴 것인지 가를 수 있다
  await registerAnnouncementThroughScreen(page, clubId, {
    announcementTitle: '고정하지 않은 공지',
    announcementText: '알림이 없는 내용',
  });
  await expect(bell).toHaveAccessibleName(TEXT.NOTIFICATIONS);

  await registerAnnouncementThroughScreen(page, clubId, {
    announcementTitle: '고정한 공지',
    announcementText: '나에게도 알릴 내용',
    pinned: true,
  });
  await expect(bell).toHaveAccessibleName(TEXT.UNREAD_NOTIFICATIONS(1));
  await expect(page).toHaveURL((url) => url.pathname === ROUTE.ANNOUNCEMENTS(clubId));
});
