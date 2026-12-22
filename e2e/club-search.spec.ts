import { expect, type Locator, type Page } from '@playwright/test';

import { loginThroughScreen } from './helpers/account';
import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import { signupClubTestAccountThroughScreen } from './helpers/club';
import { waitForHydration } from './helpers/hydration';
import { signupOtherUserThroughScreen, test } from './helpers/invite';
import {
  buildSearchToken,
  joinClubByInviteCodeByApi,
  readRegionPairByApi,
  registerPublicClubByApi,
  toClubTestAccount,
  type E2eRegion,
  type E2eRegularSchedule,
} from './helpers/join-request';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import { registerMeetingByApi, toMeetingDtmText } from './helpers/meeting';

const TEXT = {
  TITLE: '찾기',
  SEARCH_BOX: '모임 검색어',
  ALL_TAB: '전체',
  REGULAR_TAB: '정기 모임',
  ONE_TIME_TAB: '한 번 모임',
  RECRUIT_OPEN_ONLY: '모집 중만 보기',
  REGION_VALUE: (valueText: string) => `지역: ${valueText}`,
  REGION_SIGUNGU: ({ sidoName, sigunguName }: E2eRegion) => `지역: ${sidoName} ${sigunguName}`,
  DAY_OF_WEEK_VALUE: (valueText: string) => `요일: ${valueText}`,
  ALL: '전체',
  WEDNESDAY: '수요일',
  MONDAY: '월요일',
  RESULT_COUNT: (count: number) => `모임 ${count}개`,
  EMPTY_TITLE: '조건에 맞는 모임이 없어요',
  FILTER_CLEAR: '필터 지우기',
  CLUB_REGISTER_GUIDE: '직접 모임을 열어 보세요',
  CLUB_REGISTER: '모임 만들기',
  REGULAR_BADGE: '정기',
  ONE_TIME_BADGE: '한 번',
  RECRUIT_OPEN_BADGE: '모집 중',
  NEXT_MEETING_BOOK: (bookTitle: string) => `다음 모임 책 · ${bookTitle}`,
  ONLINE: '온라인',
} as const;

const WEDNESDAY_SCHEDULE: E2eRegularSchedule = { dayOfWeek: 'WEDNESDAY', startTm: '19:30', endTm: '21:30' };
const FRIDAY_SCHEDULE: E2eRegularSchedule = { dayOfWeek: 'FRIDAY', startTm: '19:30', endTm: '21:30' };
const WEDNESDAY_SCHEDULE_TEXT = '매주 수요일 오후 7:30';
const DEFAULT_MAX_MEMBER_COUNT = 20;

async function openSearch(page: Page, path = '/search'): Promise<void> {
  await page.goto(path);
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: TEXT.TITLE, level: 1 })).toBeVisible();
}

function searchBox(page: Page): Locator {
  return page.getByRole('searchbox', { name: TEXT.SEARCH_BOX });
}

function resultCount(page: Page): Locator {
  return page.getByRole('main').getByRole('status').filter({ hasText: /^모임 \d+개$/ });
}

function cardList(page: Page): Locator {
  return page.getByRole('main').getByRole('listitem').getByRole('link');
}

function card(page: Page, clubName: string): Locator {
  return page.getByRole('main').getByRole('link', { name: new RegExp(clubName) });
}

function recruitOpenOnly(page: Page): Locator {
  return page.getByRole('checkbox', { name: TEXT.RECRUIT_OPEN_ONLY });
}

async function chooseRegion(page: Page, region: E2eRegion): Promise<void> {
  await page.getByRole('combobox', { name: /^지역:/ }).click();
  // 구 · 군 이름은 시 · 도마다 겹칠 수 있어 시 · 도 묶음 안에서 고른다
  await page
    .getByRole('group', { name: region.sidoName, exact: true })
    .getByRole('option', { name: region.sigunguName, exact: true })
    .click();
  await expect(page.getByRole('combobox', { name: TEXT.REGION_SIGUNGU(region) })).toBeVisible();
}

async function chooseDayOfWeek(page: Page, dayOfWeekText: string): Promise<void> {
  await page.getByRole('combobox', { name: /^요일:/ }).click();
  await page.getByRole('option', { name: dayOfWeekText, exact: true }).click();
  await expect(page.getByRole('combobox', { name: TEXT.DAY_OF_WEEK_VALUE(dayOfWeekText) })).toBeVisible();
}

// 검색어로 이 시험의 모임만 남긴 결과라서 수와 목록을 정확히 비교한다
async function expectResult(page: Page, clubNameList: readonly string[]): Promise<void> {
  await expect(resultCount(page)).toHaveText(TEXT.RESULT_COUNT(clubNameList.length));
  await expect(cardList(page)).toHaveCount(clubNameList.length);
  for (const clubName of clubNameList) {
    await expect(card(page, clubName)).toBeVisible();
  }
}

test('필터를 바꾸면 결과와 주소가 바뀐다', async ({ page, openOtherPage }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(240_000);
  const leader = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);
  const member = toClubTestAccount(
    await signupOtherUserThroughScreen(await openOtherPage(), testInfo, '삼투이'),
    leader.apiOrigin
  );
  const apiPage = await openOtherPage();
  const [firstRegion, secondRegion] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const token = buildSearchToken();
  // 조건을 하나 더할 때마다 결과가 하나 이상 빠지도록 종류 · 지역 · 요일 · 정원을 엇갈려 둔다
  const clubName = {
    firstWednesday: `${token} 수요 정기`,
    oneTime: `${token} 한 번`,
    closedFriday: `${token} 금요 마감`,
    secondWednesday: `${token} 수요 둘째`,
  };
  await registerPublicClubByApi(apiPage, leader, {
    clubName: clubName.firstWednesday,
    region: firstRegion,
    regularSchedule: WEDNESDAY_SCHEDULE,
  });
  const oneTimeClubId = await registerPublicClubByApi(apiPage, leader, {
    clubName: clubName.oneTime,
    clubType: 'ONE_TIME',
    region: firstRegion,
  });
  await registerMeetingByApi(apiPage, leader, oneTimeClubId, { daysFromNow: 3, bookTitle: '한 번 모임의 책' });
  const closedClubId = await registerPublicClubByApi(apiPage, leader, {
    clubName: clubName.closedFriday,
    region: secondRegion,
    regularSchedule: FRIDAY_SCHEDULE,
    maxMemberCount: 2,
  });
  await joinClubByInviteCodeByApi(apiPage, leader, member, closedClubId);
  await registerPublicClubByApi(apiPage, leader, {
    clubName: clubName.secondWednesday,
    region: secondRegion,
    regularSchedule: WEDNESDAY_SCHEDULE,
  });

  await openSearch(page);
  await expect(cardList(page).first()).toBeVisible();

  await searchBox(page).fill(token);
  await searchBox(page).press('Enter');
  await expect(page).toHaveURL((url) => url.searchParams.get('query') === token);
  await expectResult(page, [clubName.firstWednesday, clubName.oneTime, clubName.secondWednesday]);

  await recruitOpenOnly(page).click();
  await expect(recruitOpenOnly(page)).not.toBeChecked();
  await expect(page).toHaveURL((url) => url.searchParams.get('recruitOpenOnly') === 'false');
  await expectResult(page, [clubName.firstWednesday, clubName.oneTime, clubName.closedFriday, clubName.secondWednesday]);

  await page.getByRole('tab', { name: TEXT.REGULAR_TAB, exact: true }).click();
  await expect(page.getByRole('tab', { name: TEXT.REGULAR_TAB, exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL((url) => url.searchParams.get('clubType') === 'REGULAR');
  await expectResult(page, [clubName.firstWednesday, clubName.closedFriday, clubName.secondWednesday]);

  await chooseRegion(page, secondRegion);
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get('sidoName') === secondRegion.sidoName &&
      url.searchParams.get('sigunguName') === secondRegion.sigunguName
  );
  await expectResult(page, [clubName.closedFriday, clubName.secondWednesday]);

  await chooseDayOfWeek(page, TEXT.WEDNESDAY);
  await expect(page).toHaveURL((url) => url.searchParams.get('dayOfWeekList') === 'WEDNESDAY');
  await expectResult(page, [clubName.secondWednesday]);

  const { pathname, search } = new URL(page.url());
  await openSearch(page, `${pathname}${search}`);
  await expect(searchBox(page)).toHaveValue(token);
  await expect(page.getByRole('tab', { name: TEXT.REGULAR_TAB, exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(recruitOpenOnly(page)).not.toBeChecked();
  await expect(page.getByRole('combobox', { name: TEXT.REGION_SIGUNGU(secondRegion) })).toBeVisible();
  await expect(page.getByRole('combobox', { name: TEXT.DAY_OF_WEEK_VALUE(TEXT.WEDNESDAY) })).toBeVisible();
  await expectResult(page, [clubName.secondWednesday]);

  // 비로그인 때 고른 지역도 브라우저에 남고, 로그인한 뒤의 조건 없는 주소가 그 지역을 기본으로 쓴다
  expect((await loginThroughScreen(page, leader.account)).status(), '로그인 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await openSearch(page);
  await expect(page.getByRole('combobox', { name: TEXT.REGION_SIGUNGU(secondRegion) })).toBeVisible();
  await chooseRegion(page, firstRegion);
  await expect(page).toHaveURL((url) => url.searchParams.get('sigunguName') === firstRegion.sigunguName);

  await openSearch(page);
  await expect(page).toHaveURL((url) => url.pathname === '/search' && url.search === '');
  await expect(page.getByRole('combobox', { name: TEXT.REGION_SIGUNGU(firstRegion) })).toBeVisible();
});

test('결과가 없으면 필터 지우기를 보인다', async ({ page }) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  const token = buildSearchToken();
  const condition = new URLSearchParams({
    query: token,
    clubType: 'ONE_TIME',
    dayOfWeekList: 'MONDAY',
    recruitOpenOnly: 'false',
  });

  await openSearch(page, `/search?${condition}`);
  const main = page.getByRole('main');
  await expect(main.getByText(TEXT.EMPTY_TITLE, { exact: true })).toBeVisible();
  await expect(resultCount(page)).toHaveText(TEXT.RESULT_COUNT(0));
  await expect(cardList(page)).toHaveCount(0);
  await expect(main.getByText(TEXT.CLUB_REGISTER_GUIDE, { exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: TEXT.CLUB_REGISTER, exact: true })).toHaveAttribute('href', '/clubs/new');
  await expect(searchBox(page)).toHaveValue(token);
  await expect(page.getByRole('tab', { name: TEXT.ONE_TIME_TAB, exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(recruitOpenOnly(page)).not.toBeChecked();
  await expect(page.getByRole('combobox', { name: TEXT.DAY_OF_WEEK_VALUE(TEXT.MONDAY) })).toBeVisible();

  await main.getByRole('button', { name: TEXT.FILTER_CLEAR, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/search' && url.search === '');
  await expect(searchBox(page)).toHaveValue('');
  await expect(page.getByRole('tab', { name: TEXT.ALL_TAB, exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(recruitOpenOnly(page)).toBeChecked();
  await expect(page.getByRole('combobox', { name: TEXT.REGION_VALUE(TEXT.ALL) })).toBeVisible();
  await expect(page.getByRole('combobox', { name: TEXT.DAY_OF_WEEK_VALUE(TEXT.ALL) })).toBeVisible();
});

// 주소만 보므로 백엔드 없이도 판정한다. Playwright 의 입력은 조합 이벤트를 만들지 않아 조합 중 Enter 를 이벤트로 보낸다
test('한글 조합 중 엔터는 검색하지 않는다', async ({ page }) => {
  const composingQuery = '조합중검색';
  const composedQuery = '조합끝검색';
  await openSearch(page);
  const queryList: (string | null)[] = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) queryList.push(new URL(frame.url()).searchParams.get('query'));
  });

  await searchBox(page).fill(composingQuery);
  await searchBox(page).dispatchEvent('compositionstart', { data: '' });
  await searchBox(page).dispatchEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 229, isComposing: true });

  await searchBox(page).fill(composedQuery);
  await searchBox(page).dispatchEvent('compositionend', { data: composedQuery });
  await searchBox(page).press('Enter');
  await expect(page).toHaveURL((url) => url.searchParams.get('query') === composedQuery);
  expect(queryList, '조합이 끝난 Enter 의 검색어가 주소에 실렸다').toContain(composedQuery);
  expect(queryList, '조합 중 Enter 의 검색어는 주소에 실리지 않았다').not.toContain(composingQuery);
});

test('카드를 누르면 모임 소개가 열린다', async ({ page, openOtherPage }, testInfo) => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(180_000);
  const leader = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const token = buildSearchToken();
  const regularClubName = `${token} 카드 정기`;
  const onlineClubName = `${token} 카드 온라인`;
  const regularClubId = await registerPublicClubByApi(apiPage, leader, {
    clubName: regularClubName,
    region,
    regularSchedule: WEDNESDAY_SCHEDULE,
  });
  const regularMeeting = await registerMeetingByApi(apiPage, leader, regularClubId, {
    daysFromNow: 2,
    bookTitle: '카드에 보일 책',
  });
  const onlineClubId = await registerPublicClubByApi(apiPage, leader, {
    clubName: onlineClubName,
    clubType: 'ONE_TIME',
    region: null,
  });
  const onlineMeeting = await registerMeetingByApi(apiPage, leader, onlineClubId, {
    daysFromNow: 4,
    bookTitle: '온라인 회차의 책',
    meetingMethod: 'ONLINE',
  });

  await openSearch(page, `/search?${new URLSearchParams({ query: token })}`);
  await expectResult(page, [regularClubName, onlineClubName]);

  const regularCard = card(page, regularClubName);
  await expect(regularCard).toHaveAttribute('href', `/introduction/${regularClubId}`);
  const representativeImage = regularCard.locator('img');
  await expect(representativeImage).toBeVisible();
  await expect
    .poll(() => representativeImage.evaluate((element) => (element as HTMLImageElement).naturalWidth), {
      message: '불러온 대표 이미지',
    })
    .toBeGreaterThan(0);
  await expect(regularCard.getByText(TEXT.REGULAR_BADGE, { exact: true })).toBeVisible();
  await expect(regularCard.getByText(TEXT.RECRUIT_OPEN_BADGE, { exact: true })).toBeVisible();
  await expect(
    regularCard.getByText(TEXT.NEXT_MEETING_BOOK(regularMeeting.requestBody.bookTitle), { exact: true })
  ).toBeVisible();
  await expect(regularCard.getByText(`${WEDNESDAY_SCHEDULE_TEXT} · ${region.sigunguName}`, { exact: true })).toBeVisible();
  await expect(regularCard.getByText(`1/${DEFAULT_MAX_MEMBER_COUNT}명`, { exact: true })).toBeVisible();

  const onlineCard = card(page, onlineClubName);
  await expect(onlineCard).toHaveAttribute('href', `/introduction/${onlineClubId}`);
  await expect(onlineCard.getByText(TEXT.ONE_TIME_BADGE, { exact: true })).toBeVisible();
  await expect(
    onlineCard.getByText(TEXT.NEXT_MEETING_BOOK(onlineMeeting.requestBody.bookTitle), { exact: true })
  ).toBeVisible();
  await expect(
    onlineCard.getByText(`${toMeetingDtmText(onlineMeeting.requestBody.startDtm)} · ${TEXT.ONLINE}`, { exact: true })
  ).toBeVisible();
  await expect(onlineCard.getByText(new RegExp(`^\\d+/${DEFAULT_MAX_MEMBER_COUNT}명$`))).toBeVisible();

  await regularCard.click();
  await expect(page).toHaveURL((url) => url.pathname === `/introduction/${regularClubId}`);
  await expect(page.getByRole('heading', { name: regularClubName, level: 1 })).toBeVisible();
});
