import { expect, type Locator, type Page } from '@playwright/test';

import { expectLoggedIn, loginThroughScreen, waitForAccessExpired } from './helpers/account';
import { markPartUnjudged } from './helpers/annotation';
import { BACKEND_SKIP_REASON, isBackendLive } from './helpers/backend';
import {
  registerClubThroughScreen,
  registerClubsByApi,
  signupClubTestAccountThroughScreen,
  type ClubTestAccount,
} from './helpers/club';
import { expectHome } from './helpers/first-screen';
import { waitForHydration } from './helpers/hydration';
import {
  inviteCodeConfirmDialog,
  joinClubByInviteLinkThroughScreen,
  readInviteShare,
  signupOtherUserThroughScreen,
  test,
} from './helpers/invite';
import {
  buildSearchToken,
  readRegionPairByApi,
  registerJoinRequestByApi,
  registerPublicClubByApi,
} from './helpers/join-request';
import { MAILPIT_SKIP_REASON, isMailpitConfigured } from './helpers/mailpit';
import {
  registerMeetingWithDtmsByApi,
  registerRegularClubByApi,
  toDtText,
  toKstDayOfWeek,
  toKstDt,
  toMeetingDtmText,
  type E2eDayOfWeek,
  type MeetingRegisterInput,
  type RegisteredMeeting,
} from './helpers/meeting';
import {
  buildNextRsvpDeadlineDtm,
  buildSoonStartMeetingDtms,
  cancelMeetingByApi,
  updateMyRsvpByApi,
} from './helpers/rsvp';

const API_PATH = {
  REFRESH: '/v1/auth/refresh',
  MY_RSVP: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/rsvps/me`,
  RECOMMENDED_CLUBS: '/v1/clubs/recommended',
} as const;

// 추천 카드에 실리면 안 되는 회차 값이다. 다른 데 나오지 않는 글자라야 없음을 판정할 수 있다
const RECOMMENDED_MEETING_PLACE = '이투이 추천 비밀 책방';

const TEXT = {
  BANNER_TITLE: '같이 읽을 사람, 여기서 만나요',
  BANNER_DESCRIPTION: '정기 독서모임도, 한 번 모임도. 회차마다 발제와 후기가 책장에 쌓여요.',
  CLUB_SEARCH: '모임 찾기',
  CLUB_REGISTER: '모임 만들기',
  RECOMMENDED_CLUB: '이번 주 모집 중인 모임',
  RECOMMENDED_CLUB_MORE: '찾기에서 더 보기',
  RSVP_TARGET: /^응답할 회차/,
  RSVP_TARGET_COUNT: (count: number) => `응답할 회차 ${count}개`,
  UPCOMING_MEETING: '다가오는 회차',
  UPCOMING_MEETING_EMPTY: '예정된 회차가 없어요',
  VIEW_TYPE: '다가오는 회차 보기 방식',
  LIST: '목록',
  CALENDAR: '달력',
  PREV_MONTH: '이전 달',
  NEXT_MONTH: '다음 달',
  TODAY: '오늘',
  SELECTED_DT: '고른 날',
  SELECTED_DT_TITLE: (dt: string, count: number) => `${toDtText(dt)} 모임 ${count}개`,
  SELECTED_DT_EMPTY: '이날은 모임이 없어요',
  MEETING_DETAIL: '회차 상세 보기',
  ATTENDING: '참석',
  ABSENT: '불참',
  WAITING: '대기',
  NO_RSVP: '미응답',
  ATTENDING_UPDATED: '참석으로 응답했어요',
  ABSENT_UPDATED: '불참으로 응답했어요',
  MY_CLUB: '내 모임',
  MY_CLUB_ALL: '내 모임 전체',
  LEADER: '모임장',
  EMPTY: '아직 참여한 모임이 없어요',
  INVITE_CODE_GUIDE: '초대 코드를 받았다면',
  INVITE_CODE_JOIN: '코드로 참여',
  FAQ: '자주 묻는 질문',
} as const;

const FAQ_LIST = [
  { question: '무료로 쓸 수 있나요?', answer: /^네, 모임을 찾고 참여하고 운영하는 기능은 무료예요\./ },
  { question: '정기 모임과 한 번 모임은 뭐가 다른가요?', answer: /^정기 모임은 매주, 매달처럼 정해진 날에/ },
  { question: '신청하면 바로 참여할 수 있나요?', answer: /^모임 관리자가 승인하면 참여할 수 있어요\./ },
  { question: '아는 사람끼리만 모일 수 있나요?', answer: /^네, 비공개 모임으로 만들면 돼요\./ },
] as const;

const DAY_OF_WEEK_TEXT: Readonly<Record<E2eDayOfWeek, string>> = {
  SUNDAY: '일요일',
  MONDAY: '월요일',
  TUESDAY: '화요일',
  WEDNESDAY: '수요일',
  THURSDAY: '목요일',
  FRIDAY: '금요일',
  SATURDAY: '토요일',
};

// 서버가 받는 회차 정원의 최솟값이다
const MIN_MAX_ATTENDEE_COUNT = 2;
const VISIBLE_CLUB_COUNT = 3;
const CALENDAR_MONTH_PATTERN = /^\d{4}년 \d{1,2}월$/;

type CalendarDot = 'filled' | 'outlined';

test.beforeEach(() => {
  test.skip(!isBackendLive(), BACKEND_SKIP_REASON);
  test.skip(!isMailpitConfigured(), MAILPIT_SKIP_REASON);
  test.setTimeout(180_000);
});

// 정한 날짜를 그대로 일시로 준다. 회차를 여럿 만드는 사이에 자정이 지나도 날짜끼리의 간격이 바뀌지 않는다
function registerMeetingOnDt(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  dt: string,
  { startTm = '19:30', endTm = '21:30', ...input }: Omit<MeetingRegisterInput, 'daysFromNow'>
): Promise<RegisteredMeeting> {
  return registerMeetingWithDtmsByApi(apiPage, testAccount, clubId, input, {
    startDtm: `${dt}T${startTm}:00`,
    endDtm: `${dt}T${endTm}:00`,
    rsvpDeadlineDtm: `${dt}T00:00:00`,
  });
}

async function openHome(page: Page): Promise<Locator> {
  await page.goto('/');
  const main = page.getByRole('main');
  await expectHome(page);
  await expect(main.getByRole('heading', { name: TEXT.BANNER_TITLE, level: 1 })).toBeVisible();
  await waitForHydration(page);
  return main;
}

function rsvpTargetSection(page: Page): Locator {
  return page.getByRole('region', { name: TEXT.RSVP_TARGET });
}

function upcomingMeetingSection(page: Page): Locator {
  return page.getByRole('region', { name: TEXT.UPCOMING_MEETING, exact: true });
}

function upcomingMeetingRow(page: Page, { requestBody }: RegisteredMeeting): Locator {
  return upcomingMeetingSection(page)
    .getByRole('listitem')
    .getByRole('link')
    .filter({ has: page.getByText(requestBody.bookTitle, { exact: true }) });
}

function viewTypeRadio(page: Page, name: string): Locator {
  return page.getByRole('radiogroup', { name: TEXT.VIEW_TYPE }).getByRole('radio', { name, exact: true });
}

function toDt({ requestBody }: RegisteredMeeting): string {
  return requestBody.startDtm.slice(0, 10);
}

function toDayOfWeekText(dt: string): string {
  return DAY_OF_WEEK_TEXT[toKstDayOfWeek(dt)];
}

function toRowText(clubName: string, meetingNo: number, meeting: RegisteredMeeting, rsvpStatText: string): string {
  const dt = toDt(meeting);
  const dtText = `${Number(dt.slice(5, 7))}월${dt.slice(8, 10)}`;
  return `${dtText}${clubName} · ${meetingNo}회차 · ${toDayOfWeekText(dt)}${meeting.requestBody.bookTitle}${rsvpStatText}`;
}

// 점 모양만으로 알리지 않으려고 날의 이름이 회차 수와 응답을 함께 읽어 준다
function calendarDay(page: Page, dt: string, meetingLabel = ''): Locator {
  const name = `${toDtText(dt)} ${toDayOfWeekText(dt)}${meetingLabel}`;
  return upcomingMeetingSection(page).getByRole('button', { name, exact: true });
}

// 채운 점은 바탕색으로, 빈 점은 안쪽 테두리로 그린다
function readCalendarDotList(day: Locator): Promise<CalendarDot[]> {
  return day.evaluate((button) => {
    const dotList: ('filled' | 'outlined')[] = [];
    for (const element of button.querySelectorAll('*')) {
      if (element.textContent !== '') continue;
      const { backgroundColor, boxShadow } = window.getComputedStyle(element);
      if (backgroundColor !== 'rgba(0, 0, 0, 0)') dotList.push('filled');
      else if (boxShadow.includes('inset')) dotList.push('outlined');
    }
    return dotList;
  });
}

// 실행하는 날에 따라 회차가 이번 달과 다음 달에 갈리므로 날을 누르기 전에 그달을 연다
async function moveToMonth(page: Page, dt: string): Promise<void> {
  const section = upcomingMeetingSection(page);
  const [year, month] = dt.split('-').map(Number);
  const openedMonthText = (await section.getByText(CALENDAR_MONTH_PATTERN).textContent()) ?? '';
  const [openedYear, openedMonth] = (openedMonthText.match(/\d+/g) ?? []).map(Number);
  const moveCount = (year - openedYear) * 12 + (month - openedMonth);
  for (let index = 0; index < Math.abs(moveCount); index += 1) {
    await section.getByRole('button', { name: moveCount > 0 ? TEXT.NEXT_MONTH : TEXT.PREV_MONTH }).click();
  }
  await expect(section.getByText(`${year}년 ${month}월`, { exact: true })).toBeVisible();
}

function toNextMonthDt(dt: string, day: string): string {
  const [year, month] = dt.split('-').map(Number);
  return month === 12 ? `${year + 1}-01-${day}` : `${year}-${String(month + 1).padStart(2, '0')}-${day}`;
}

async function clickRsvp(page: Page, clubId: number, meetingId: number, button: Locator): Promise<void> {
  const updated = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' &&
      new URL(response.url()).pathname === API_PATH.MY_RSVP(clubId, meetingId)
  );
  await button.click();
  expect((await updated).status(), '참석 응답 요청의 응답').toBe(200);
}

function readHrefList(linkList: Locator): Promise<(string | null)[]> {
  return linkList.evaluateAll((elementList) => elementList.map((element) => element.getAttribute('href')));
}

// '이번 주 모집 중인 모임' 은 같은 DB 의 다른 시험이 만든 공개 모임에 따라 끼거나 빠지므로, 이 계정의 데이터로 정해지는 구역 제목만 센다
function ownSectionHeadingList(main: Locator): Locator {
  return main.getByRole('heading', { level: 2 }).filter({ hasNotText: TEXT.RECOMMENDED_CLUB });
}

function recommendedClubSection(page: Page): Locator {
  return page.getByRole('main').getByRole('region', { name: TEXT.RECOMMENDED_CLUB, exact: true });
}

test('응답할 회차를 홈에서 바로 응답한다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const [soonerDt, laterDt] = [4, 9].map(toKstDt);
  // 만든 순서로 놓이면 순서가 뒤집히도록 먼 회차를 먼저 만든다
  const later = await registerMeetingOnDt(apiPage, leader, clubId, laterDt, {
    bookTitle: '먼 응답 회차의 책',
    meetingMethod: 'ONLINE',
  });
  const sooner = await registerMeetingOnDt(apiPage, leader, clubId, soonerDt, {
    bookTitle: '가까운 응답 회차의 책',
    bookAuthor: '이투이 저자',
    place: '이투이 책방 3층',
  });

  await openHome(page);
  const section = rsvpTargetSection(page);
  await expect(section.getByRole('heading', { name: TEXT.RSVP_TARGET_COUNT(2), exact: true })).toBeVisible();
  const cardList = section.getByRole('article');
  await expect(cardList).toHaveCount(2);
  await expect(cardList.nth(0)).toContainText(sooner.requestBody.bookTitle);
  await expect(cardList.nth(1)).toContainText(later.requestBody.bookTitle);

  const soonerCard = cardList.filter({ hasText: sooner.requestBody.bookTitle });
  const laterCard = cardList.filter({ hasText: later.requestBody.bookTitle });
  await expect(soonerCard).toContainText(/이투이 모임 1 · \d회차/);
  await expect(soonerCard.getByText(TEXT.NO_RSVP, { exact: true })).toBeVisible();
  await expect(soonerCard.getByText('이투이 저자', { exact: true })).toBeVisible();
  await expect(
    soonerCard.getByText(`${toMeetingDtmText(sooner.requestBody.startDtm)} · 이투이 책방 3층`, { exact: true })
  ).toBeVisible();
  await expect(
    soonerCard.getByText(`응답 마감 ${toMeetingDtmText(sooner.requestBody.rsvpDeadlineDtm)}`, { exact: true })
  ).toBeVisible();
  await expect(
    laterCard.getByText(`${toMeetingDtmText(later.requestBody.startDtm)} · 온라인`, { exact: true })
  ).toBeVisible();
  await expect(upcomingMeetingRow(page, sooner).getByText(TEXT.NO_RSVP, { exact: true })).toBeVisible();

  await clickRsvp(page, clubId, sooner.meetingId, soonerCard.getByRole('button', { name: TEXT.ABSENT, exact: true }));
  await expect(page.getByText(TEXT.ABSENT_UPDATED, { exact: true })).toBeVisible();
  await expect(section.getByRole('heading', { name: TEXT.RSVP_TARGET_COUNT(1), exact: true })).toBeVisible();
  await expect(soonerCard).toHaveCount(0);
  await expect(upcomingMeetingRow(page, sooner).getByText(TEXT.ABSENT, { exact: true })).toBeVisible();
  await expect(upcomingMeetingRow(page, later).getByText(TEXT.NO_RSVP, { exact: true })).toBeVisible();

  await clickRsvp(page, clubId, later.meetingId, laterCard.getByRole('button', { name: TEXT.ATTENDING, exact: true }));
  await expect(page.getByText(TEXT.ATTENDING_UPDATED, { exact: true })).toBeVisible();
  await expect(section).toHaveCount(0);
  await expect(upcomingMeetingRow(page, later).getByText(TEXT.ATTENDING, { exact: true })).toBeVisible();

  await openHome(page);
  await expect(upcomingMeetingRow(page, sooner).getByText(TEXT.ABSENT, { exact: true })).toBeVisible();
  await expect(upcomingMeetingRow(page, later).getByText(TEXT.ATTENDING, { exact: true })).toBeVisible();
  await expect(section).toHaveCount(0);
});

test('여러 모임의 다가오는 회차가 날짜순으로 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [firstClubId, secondClubId] = await registerClubsByApi(apiPage, leader, 2);
  const [firstClubName, secondClubName] = ['이투이 모임 1', '이투이 모임 2'];
  const [firstDt, middleDt, lastDt, cancelledDt] = [3, 6, 10, 12].map(toKstDt);
  // 만든 순서와 모임으로 묶은 순서가 모두 날짜순과 다르다
  const middle = await registerMeetingOnDt(apiPage, leader, secondClubId, middleDt, { bookTitle: '둘째 모임 회차의 책' });
  const first = await registerMeetingOnDt(apiPage, leader, firstClubId, firstDt, { bookTitle: '첫 모임 첫 회차의 책' });
  const last = await registerMeetingOnDt(apiPage, leader, firstClubId, lastDt, { bookTitle: '첫 모임 둘째 회차의 책' });
  const cancelled = await registerMeetingOnDt(apiPage, leader, firstClubId, cancelledDt, { bookTitle: '취소할 회차의 책' });
  await updateMyRsvpByApi(apiPage, leader, firstClubId, first.meetingId, 'ATTENDING');
  await updateMyRsvpByApi(apiPage, leader, firstClubId, last.meetingId, 'ABSENT');

  await openHome(page);
  await expect(upcomingMeetingRow(page, cancelled)).toBeVisible();
  await cancelMeetingByApi(apiPage, leader, firstClubId, cancelled.meetingId);

  await openHome(page);
  const rowList = upcomingMeetingSection(page).getByRole('listitem').getByRole('link');
  await expect(rowList).toHaveText([
    toRowText(firstClubName, 1, first, TEXT.ATTENDING),
    toRowText(secondClubName, 1, middle, TEXT.NO_RSVP),
    toRowText(firstClubName, 2, last, TEXT.ABSENT),
  ]);

  await rowList.nth(1).click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${secondClubId}/meetings/${middle.meetingId}`);
  await expect(page.getByRole('main').getByRole('heading', { name: middle.requestBody.bookTitle, level: 2 })).toBeVisible();
});

test('달력 보기에서 날짜별 회차를 본다', async ({ page, openOtherPage }, testInfo) => {
  test.setTimeout(300_000);
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const { clubId, clubName } = await registerClubThroughScreen(page, { clubName: '달력 모임', visibility: '비공개' });
  const share = await readInviteShare(page);
  const joinAs = async (nickname: string): Promise<ClubTestAccount> => {
    const memberPage = await openOtherPage();
    const account = await signupOtherUserThroughScreen(memberPage, testInfo, nickname);
    await joinClubByInviteLinkThroughScreen(memberPage, share, clubName, clubId);
    return { account, apiOrigin: leader.apiOrigin };
  };
  const memberList = [await joinAs('삼투이'), await joinAs('사투이')];

  const apiPage = await openOtherPage();
  const [attendingDt, waitingDt, absentDt, mixedDt, emptyDt] = [3, 4, 5, 6, 7].map(toKstDt);
  // 앞의 날들이 다음 달 초로 넘어가도 겹치지 않는 날이다
  const nextMonthDt = toNextMonthDt(attendingDt, '20');
  const attending = await registerMeetingOnDt(apiPage, leader, clubId, attendingDt, { bookTitle: '참석 회차의 책' });
  const waiting = await registerMeetingOnDt(apiPage, leader, clubId, waitingDt, {
    bookTitle: '대기 회차의 책',
    maxAttendeeCount: MIN_MAX_ATTENDEE_COUNT,
  });
  const absent = await registerMeetingOnDt(apiPage, leader, clubId, absentDt, { bookTitle: '불참 회차의 책' });
  const mixedAttending = await registerMeetingOnDt(apiPage, leader, clubId, mixedDt, {
    bookTitle: '같은 날 참석 회차의 책',
    startTm: '10:00',
    endTm: '12:00',
  });
  const mixedNoRsvp = await registerMeetingOnDt(apiPage, leader, clubId, mixedDt, { bookTitle: '같은 날 미응답 회차의 책' });
  const nextMonth = await registerMeetingOnDt(apiPage, leader, clubId, nextMonthDt, { bookTitle: '다음 달 회차의 책' });
  for (const member of memberList) await updateMyRsvpByApi(apiPage, member, clubId, waiting.meetingId, 'ATTENDING');
  await updateMyRsvpByApi(apiPage, leader, clubId, attending.meetingId, 'ATTENDING');
  const waitingRsvp = await updateMyRsvpByApi(apiPage, leader, clubId, waiting.meetingId, 'ATTENDING');
  expect(waitingRsvp.rsvpStat, '정원이 찬 회차의 내 응답').toBe('WAITING');
  await updateMyRsvpByApi(apiPage, leader, clubId, absent.meetingId, 'ABSENT');
  await updateMyRsvpByApi(apiPage, leader, clubId, mixedAttending.meetingId, 'ATTENDING');

  await openHome(page);
  const section = upcomingMeetingSection(page);
  await expect(upcomingMeetingRow(page, attending)).toBeVisible();
  await viewTypeRadio(page, TEXT.CALENDAR).click();
  await expect(viewTypeRadio(page, TEXT.CALENDAR)).toBeChecked();
  await expect(section.getByText(CALENDAR_MONTH_PATTERN)).toBeVisible();
  await expect(upcomingMeetingRow(page, absent)).toHaveCount(0);
  for (const legendText of [TEXT.ATTENDING, TEXT.NO_RSVP, TEXT.TODAY, TEXT.SELECTED_DT]) {
    await expect(section.getByRole('listitem').filter({ hasText: new RegExp(`^${legendText}$`) })).toBeVisible();
  }

  const dayList: {
    dt: string;
    meetingLabel: string;
    dotList: CalendarDot[];
    cardList: { meeting: RegisteredMeeting; rsvpStatText: string }[];
  }[] = [
    {
      dt: attendingDt,
      meetingLabel: ', 모임 1개, 참석',
      dotList: ['filled'],
      cardList: [{ meeting: attending, rsvpStatText: TEXT.ATTENDING }],
    },
    {
      dt: waitingDt,
      meetingLabel: ', 모임 1개, 대기',
      dotList: ['filled'],
      cardList: [{ meeting: waiting, rsvpStatText: TEXT.WAITING }],
    },
    {
      dt: absentDt,
      meetingLabel: ', 모임 1개, 불참',
      dotList: [],
      cardList: [{ meeting: absent, rsvpStatText: TEXT.ABSENT }],
    },
    {
      dt: mixedDt,
      meetingLabel: ', 모임 2개, 참석, 미응답',
      dotList: ['outlined'],
      cardList: [
        { meeting: mixedAttending, rsvpStatText: TEXT.ATTENDING },
        { meeting: mixedNoRsvp, rsvpStatText: TEXT.NO_RSVP },
      ],
    },
  ];
  const articleList = section.getByRole('article');
  for (const { dt, meetingLabel, dotList, cardList } of dayList) {
    await moveToMonth(page, dt);
    const day = calendarDay(page, dt, meetingLabel);
    expect(await readCalendarDotList(day), `${dt} 의 점`).toEqual(dotList);
    await day.click();
    await expect(day).toHaveAttribute('aria-pressed', 'true');
    await expect(
      section.getByRole('heading', { name: TEXT.SELECTED_DT_TITLE(dt, cardList.length), exact: true })
    ).toBeVisible();
    await expect(articleList).toHaveCount(cardList.length);
    for (const [index, { meeting, rsvpStatText }] of cardList.entries()) {
      const article = articleList.nth(index);
      await expect(article.getByText(meeting.requestBody.bookTitle, { exact: true })).toBeVisible();
      await expect(article.getByText(rsvpStatText, { exact: true })).toBeVisible();
      await expect(article.getByRole('link', { name: TEXT.MEETING_DETAIL })).toHaveAttribute(
        'href',
        `/clubs/${clubId}/meetings/${meeting.meetingId}`
      );
      await expect(article.getByRole('button')).toHaveCount(0);
    }
  }

  await moveToMonth(page, emptyDt);
  await calendarDay(page, emptyDt).click();
  await expect(section.getByRole('heading', { name: toDtText(emptyDt), exact: true })).toBeVisible();
  await expect(section.getByText(TEXT.SELECTED_DT_EMPTY, { exact: true })).toBeVisible();
  await expect(articleList).toHaveCount(0);

  await moveToMonth(page, attendingDt);
  const nextMonthDay = calendarDay(page, nextMonthDt, ', 모임 1개, 미응답');
  await expect(nextMonthDay).toHaveCount(0);
  await section.getByRole('button', { name: TEXT.NEXT_MONTH }).click();
  expect(await readCalendarDotList(nextMonthDay), '다음 달 회차의 점').toEqual(['outlined']);
  await nextMonthDay.click();
  await articleList.getByRole('link', { name: TEXT.MEETING_DETAIL }).click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}/meetings/${nextMonth.meetingId}`);
});

test('마지막에 고른 보기를 기억한다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const clubIdList = await registerClubsByApi(apiPage, leader, 2);
  const meetingList: RegisteredMeeting[] = [];
  for (const [index, dt] of [4, 6, 8].map(toKstDt).entries()) {
    const clubId = clubIdList[index % clubIdList.length];
    meetingList.push(await registerMeetingOnDt(apiPage, leader, clubId, dt, { bookTitle: `${index + 1}번째 회차의 책` }));
  }

  await openHome(page);
  const section = upcomingMeetingSection(page);
  await expect(viewTypeRadio(page, TEXT.LIST)).toBeChecked();
  await expect(section.getByRole('listitem').getByRole('link')).toHaveCount(meetingList.length);
  for (const meeting of meetingList) await expect(upcomingMeetingRow(page, meeting)).toBeVisible();

  await viewTypeRadio(page, TEXT.CALENDAR).click();
  await expect(section.getByText(CALENDAR_MONTH_PATTERN)).toBeVisible();
  await openHome(page);
  await expect(viewTypeRadio(page, TEXT.CALENDAR)).toBeChecked();
  const nextMeetingDt = toDt(meetingList[0]);
  await expect(calendarDay(page, nextMeetingDt, ', 모임 1개, 미응답')).toHaveAttribute('aria-pressed', 'true');
  await expect(section.getByRole('heading', { name: TEXT.SELECTED_DT_TITLE(nextMeetingDt, 1), exact: true })).toBeVisible();

  for (const meeting of meetingList) {
    await moveToMonth(page, toDt(meeting));
    await calendarDay(page, toDt(meeting), ', 모임 1개, 미응답').click();
    await expect(section.getByRole('article')).toHaveCount(1);
    await expect(section.getByRole('article').getByText(meeting.requestBody.bookTitle, { exact: true })).toBeVisible();
  }

  await viewTypeRadio(page, TEXT.LIST).click();
  await expect(upcomingMeetingRow(page, meetingList[0])).toBeVisible();
  await openHome(page);
  await expect(viewTypeRadio(page, TEXT.LIST)).toBeChecked();
  await expect(upcomingMeetingRow(page, meetingList[0])).toBeVisible();
});

test('내 모임 요약에서 모임 홈으로 간다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  // 들어온 순도 그 역순도 화면의 순서와 다르도록 만드는 순서를 고른다
  const regularClubId = await registerRegularClubByApi(apiPage, leader, {
    clubName: '정기 일정 모임',
    meetingMethod: 'OFFLINE',
    dayOfWeek: 'WEDNESDAY',
    startTm: '19:30',
    endTm: '21:30',
    defaultPlace: null,
  });
  const [oneTimeClubId] = await registerClubsByApi(apiPage, leader, 1, 'ONE_TIME');
  const [, noMeetingClubId] = await registerClubsByApi(apiPage, leader, 2);
  const [oneTimeDt, regularDt] = [4, 9].map(toKstDt);
  await registerMeetingOnDt(apiPage, leader, regularClubId, regularDt, { bookTitle: '정기 모임 회차의 책' });
  await registerMeetingOnDt(apiPage, leader, oneTimeClubId, oneTimeDt, { bookTitle: '한 번 모임 회차의 책' });

  const main = await openHome(page);
  const section = page.getByRole('region', { name: `${TEXT.MY_CLUB} 4`, exact: true });
  const cardList = section.getByRole('listitem').getByRole('link');
  await expect(cardList).toHaveCount(VISIBLE_CLUB_COUNT);
  const hrefList = await readHrefList(cardList);
  expect(hrefList).toEqual([oneTimeClubId, regularClubId, noMeetingClubId].map((clubId) => `/clubs/${clubId}`));

  const [oneTimeCard, regularCard, noMeetingCard] = [cardList.nth(0), cardList.nth(1), cardList.nth(2)];
  await expect(oneTimeCard.getByText('한 번', { exact: true })).toBeVisible();
  await expect(oneTimeCard.getByText(`다음 모임 ${toDtText(oneTimeDt)} · 1명`, { exact: true })).toBeVisible();
  await expect(oneTimeCard.getByText(TEXT.LEADER, { exact: true })).toBeVisible();
  await expect(regularCard.getByText('정기 일정 모임', { exact: true })).toBeVisible();
  await expect(regularCard.getByText('정기 · 매주 수요일 오후 7:30', { exact: true })).toBeVisible();
  await expect(regularCard.getByText(`다음 모임 ${toDtText(regularDt)} · 1명`, { exact: true })).toBeVisible();
  await expect(noMeetingCard.getByText('정기', { exact: true })).toBeVisible();
  await expect(noMeetingCard.getByText('1명', { exact: true })).toBeVisible();

  await section.getByRole('link', { name: TEXT.MY_CLUB_ALL, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/clubs/me');
  const myClubLinkList = main.getByRole('tabpanel').getByRole('listitem').getByRole('link');
  await expect(myClubLinkList).toHaveCount(4);
  expect((await readHrefList(myClubLinkList)).slice(0, VISIBLE_CLUB_COUNT), '내 모임 화면과 같은 순서').toEqual(hrefList);

  await openHome(page);
  await regularCard.click();
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${regularClubId}`);
  await expect(main.getByRole('heading', { name: '정기 일정 모임', level: 1 })).toBeVisible();
});

test('배너와 자주 묻는 질문이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  await registerMeetingOnDt(apiPage, leader, clubId, toKstDt(5), { bookTitle: '배너 확인 회차의 책' });

  const main = await openHome(page);
  const bannerTitle = main.getByRole('heading', { name: TEXT.BANNER_TITLE, level: 1 });
  // 없는 것의 이름을 찾으면 이름이 달라졌을 때도 통과하므로, 배너에서 누를 수 있는 것과 구역 제목을 모두 센다
  const banner = main.locator('section').filter({ has: page.getByRole('heading', { name: TEXT.BANNER_TITLE, level: 1 }) });
  const expectBanner = async () => {
    await expect(bannerTitle).toBeVisible();
    await expect(main.getByText(TEXT.BANNER_DESCRIPTION, { exact: true })).toBeVisible();
    await expect(banner.getByRole('link')).toHaveText([TEXT.CLUB_SEARCH, TEXT.CLUB_REGISTER]);
    await expect(banner.getByRole('link', { name: TEXT.CLUB_SEARCH, exact: true })).toHaveAttribute('href', '/search');
    await expect(banner.getByRole('link', { name: TEXT.CLUB_REGISTER, exact: true })).toHaveAttribute('href', '/clubs/new');
    await expect(banner.getByRole('button')).toHaveCount(0);
  };
  await expectBanner();
  await viewTypeRadio(page, TEXT.CALENDAR).click();
  await expect(main.getByText(CALENDAR_MONTH_PATTERN)).toBeVisible();
  await expectBanner();
  await viewTypeRadio(page, TEXT.LIST).click();
  await expect(main.getByText(CALENDAR_MONTH_PATTERN)).toHaveCount(0);
  await expectBanner();

  const headingList = ownSectionHeadingList(main);
  await expect(headingList).toHaveText([TEXT.RSVP_TARGET_COUNT(1), TEXT.UPCOMING_MEETING, `${TEXT.MY_CLUB} 1`, TEXT.FAQ]);
  const [bannerBox, firstSectionBox] = [await bannerTitle.boundingBox(), await headingList.first().boundingBox()];
  expect(bannerBox!.y, '배너가 첫 구역 위에 있다').toBeLessThan(firstSectionBox!.y);

  const faqSection = page.getByRole('region', { name: TEXT.FAQ, exact: true });
  await expect(faqSection.getByRole('button')).toHaveText(FAQ_LIST.map(({ question }) => question));
  for (const [index, { question, answer }] of FAQ_LIST.entries()) {
    const button = faqSection.getByRole('button', { name: question, exact: true });
    if (index > 0) {
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(faqSection.getByText(answer)).toHaveCount(0);
      await button.click();
    }
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(faqSection.getByText(answer)).toBeVisible();
  }
  const [firstFaq] = FAQ_LIST;
  await faqSection.getByRole('button', { name: firstFaq.question, exact: true }).click();
  await expect(faqSection.getByText(firstFaq.answer)).toHaveCount(0);
});

test('모임이 없으면 처음 화면이 보인다', async ({ page }, testInfo) => {
  await signupClubTestAccountThroughScreen(page, testInfo);

  const main = await openHome(page);
  await expect(ownSectionHeadingList(main)).toHaveText([TEXT.EMPTY, TEXT.FAQ]);
  await expect(main.getByText(TEXT.INVITE_CODE_GUIDE, { exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: TEXT.CLUB_REGISTER, exact: true })).toHaveAttribute('href', '/clubs/new');

  await main.getByRole('button', { name: TEXT.INVITE_CODE_JOIN }).click();
  const dialog = inviteCodeConfirmDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: '초대 코드' })).toBeVisible();
});

test('다가오는 회차가 없으면 빈 상태가 보인다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const apiPage = await openOtherPage();
  const [clubId] = await registerClubsByApi(apiPage, leader, 1);
  const meeting = await registerMeetingOnDt(apiPage, leader, clubId, toKstDt(5), { bookTitle: '취소될 회차의 책' });

  await openHome(page);
  const section = upcomingMeetingSection(page);
  await expect(upcomingMeetingRow(page, meeting)).toBeVisible();
  await expect(rsvpTargetSection(page)).toBeVisible();

  await cancelMeetingByApi(apiPage, leader, clubId, meeting.meetingId);
  await openHome(page);
  await expect(section.getByText(TEXT.UPCOMING_MEETING_EMPTY, { exact: true })).toBeVisible();
  await expect(section.getByRole('link')).toHaveCount(0);
  await expect(rsvpTargetSection(page)).toHaveCount(0);
});

test('이번 주 모집 중인 모임이 보인다', async ({ page, openOtherPage }, testInfo) => {
  const viewer = await signupClubTestAccountThroughScreen(page, testInfo);
  const leader = await signupClubTestAccountThroughScreen(await openOtherPage(), testInfo);
  const apiPage = await openOtherPage();
  const [region] = await readRegionPairByApi(apiPage, leader.apiOrigin);
  const clubName = `${buildSearchToken()} 이번 주`;
  const clubId = await registerPublicClubByApi(apiPage, leader, { clubName, region });
  // 카드는 다음 회차가 가까운 순으로 셋까지라, 다른 시험의 공개 모임보다 앞에 서도록 다음 회차를 지금 바로 뒤로 잡는다
  const meeting = await registerMeetingWithDtmsByApi(
    apiPage,
    leader,
    clubId,
    { bookTitle: '이번 주 모임의 책', place: RECOMMENDED_MEETING_PLACE },
    buildSoonStartMeetingDtms(buildNextRsvpDeadlineDtm())
  );

  const main = await openHome(page);
  const section = recommendedClubSection(page);
  const cardList = section.getByRole('listitem').getByRole('link');
  await expect(cardList.first()).toBeVisible();
  expect(await cardList.count(), '카드는 셋까지다').toBeLessThanOrEqual(VISIBLE_CLUB_COUNT);
  const card = section.getByRole('link', { name: new RegExp(clubName) });
  if ((await card.count()) === 0) {
    markPartUnjudged(testInfo, '다른 시험의 공개 모임이 더 가까운 회차로 세 자리를 채워 이 시험 모임 카드의 내용 · 이동 구간 미판정');
  } else {
    await expect(card).toHaveAttribute('href', `/introduction/${clubId}`);
    await expect(card.getByText('정기', { exact: true })).toBeVisible();
    await expect(card.getByText('모집 중', { exact: true })).toBeVisible();
    await expect(card.getByText(meeting.requestBody.bookTitle, { exact: true })).toBeVisible();
    await expect(
      card.getByText(`${toMeetingDtmText(meeting.requestBody.startDtm)} · ${region.sigunguName}`, { exact: true })
    ).toBeVisible();
    await expect(card.getByText('1/20명', { exact: true })).toBeVisible();
    await expect(page.getByText(RECOMMENDED_MEETING_PLACE)).toHaveCount(0);
    markPartUnjudged(testInfo, 'local 책 대역(FakeKakaoBookClient)이 표지 주소를 주지 않아 표지 그림이 보이는 구간 미판정');
    await card.click();
    await expect(page).toHaveURL((url) => url.pathname === `/introduction/${clubId}`);
    await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
  }

  await openHome(page);
  await section.getByRole('link', { name: TEXT.RECOMMENDED_CLUB_MORE }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/search');
  await expect(page.getByRole('heading', { name: '찾기', level: 1 })).toBeVisible();

  await openHome(page);
  const banner = main.locator('section').filter({ has: page.getByRole('heading', { name: TEXT.BANNER_TITLE, level: 1 }) });
  await banner.getByRole('link', { name: TEXT.CLUB_SEARCH, exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/search');
  await expect(page.getByRole('heading', { name: '찾기', level: 1 })).toBeVisible();

  // 신청한 모임은 추천에서 빠진다. 남은 추천이 없을 때만 구역이 없어지므로 서버가 준 목록으로 갈래를 고른다
  await registerJoinRequestByApi(apiPage, viewer, clubId, null);
  const recommended = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname === API_PATH.RECOMMENDED_CLUBS &&
      response.status() === 200
  );
  await openHome(page);
  const recommendedResponse = await recommended;
  const { data: recommendedClubList } = (await recommendedResponse.json()) as { data: { clubId: number }[] };
  expect(recommendedClubList.map((club) => club.clubId), '신청한 모임은 추천에서 빠진다').not.toContain(clubId);
  if (recommendedClubList.length === 0) {
    // 빈 추천은 그리는 것이 없어 양성 신호가 없다. 응답 본문이 다 온 뒤, 같이 받는 내 모임 조회가 그려지고
    // 한 프레임이 더 지나야 추천 조회 결과도 화면에 반영된 것으로 보고 그때 구역이 없음을 센다
    await recommendedResponse.finished();
    await expect(main.getByRole('heading', { name: TEXT.EMPTY, level: 2 })).toBeVisible();
    await page.evaluate(() => new Promise((resolve) => setTimeout(() => requestAnimationFrame(resolve), 0)));
    await expect(section).toHaveCount(0);
  } else {
    await expect(cardList).toHaveCount(recommendedClubList.length);
    await expect(section.getByRole('link', { name: new RegExp(clubName) })).toHaveCount(0);
    markPartUnjudged(testInfo, '다른 시험의 공개 모임이 추천에 남아 구역이 없어지는 구간 미판정');
  }
});

test('홈과 모임 홈은 만료 뒤 전체 이동으로 복구된다', async ({ page, openOtherPage }, testInfo) => {
  const leader = await signupClubTestAccountThroughScreen(page, testInfo);
  const [clubId] = await registerClubsByApi(await openOtherPage(), leader, 1);
  await page.context().clearCookies();

  const login = await loginThroughScreen(page, leader.account);
  expect(login.status()).toBe(200);
  await expectLoggedIn(page);
  await waitForAccessExpired(page, testInfo, login);

  let refreshCount = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === API_PATH.REFRESH) refreshCount += 1;
  });
  const main = page.getByRole('main');
  const destinationList = [
    { path: '/', screen: main.getByRole('heading', { name: TEXT.UPCOMING_MEETING, exact: true }) },
    { path: `/clubs/${clubId}`, screen: main.getByRole('heading', { name: '이투이 모임 1', level: 1 }) },
  ];
  for (const [index, { path, screen }] of destinationList.entries()) {
    // 화면이 보일 때까지 기다려 리프레시가 끝난 뒤 다음 문서로 간다. 끝나기 전에 떠나면 회전된 리프레시 쿠키를 받지 못한다
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === path);
    await expect(screen).toBeVisible();
    await expectLoggedIn(page);
    expect(refreshCount, `${path} 의 리프레시 수`).toBe(index + 1);
  }
});
