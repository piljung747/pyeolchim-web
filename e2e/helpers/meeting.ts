import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';

import { loginByApi, type ClubTestAccount } from './club';

const API_PATH = {
  MEETINGS: (clubId: number) => `/v1/clubs/${clubId}/meetings`,
} as const;

// 한국은 서머타임이 없어 UTC 에 9시간을 더하면 한국 벽시계다. 테스트 기계의 시간대와 상관없이 같은 날짜가 나온다
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const TM_PATTERN = /^([01]\d|2[0-3]):[0-5][05]$/;
const DAY_OF_WEEK_SHORT_TEXT_LIST = ['일', '월', '화', '수', '목', '금', '토'] as const;

export interface MeetingRegisterInput {
  // 한국 날짜로 오늘부터 며칠 뒤에 시작하는지다. 응답 마감을 그날 0시로 두므로 1 이상이라야 마감이 지금 이후다
  daysFromNow: number;
  bookTitle: string;
  // HH:mm, 5분 단위다
  startTm?: string;
  endTm?: string;
  bookAuthor?: string | null;
  bookIsbn?: string | null;
  meetingMethod?: 'OFFLINE' | 'ONLINE';
  place?: string | null;
  onlineUri?: string | null;
  maxAttendeeCount?: number | null;
  presenterAccountId?: number | null;
  notice?: string | null;
}

export interface MeetingRegisterRequestBody {
  meetingRegisterReqId: string;
  bookTitle: string;
  bookAuthor: string | null;
  bookIsbn: string | null;
  startDtm: string;
  endDtm: string;
  rsvpDeadlineDtm: string;
  meetingMethod: 'OFFLINE' | 'ONLINE';
  place: string | null;
  onlineUri: string | null;
  maxAttendeeCount: number | null;
  presenterAccountId: number | null;
  notice: string | null;
}

export interface RegisteredMeeting {
  meetingId: number;
  requestBody: MeetingRegisterRequestBody;
}

export function toKstDt(daysFromNow: number): string {
  return new Date(Date.now() + KST_OFFSET_MS + daysFromNow * DAY_MS).toISOString().slice(0, 10);
}

// 화면이 쓰는 날짜 글 '12월 23일' · '12월 23일(수)' 를 앱 코드에 기대지 않고 만든다. 서명은 앱의 toDtText 와 같다.
// 날짜만 다루므로 UTC 로 읽어 요일이 밀리지 않게 한다
export function toDtText(dtm: string, { hasDayOfWeek = false }: { hasDayOfWeek?: boolean } = {}): string {
  const [year, month, day] = dtm.slice(0, 10).split('-').map(Number);
  const dtText = `${month}월 ${day}일`;
  if (!hasDayOfWeek) return dtText;
  const dayOfWeekIndex = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${dtText}(${DAY_OF_WEEK_SHORT_TEXT_LIST[dayOfWeekIndex]})`;
}

// '12월 23일(수) 오후 7:30' 이다
export function toMeetingDtmText(dtm: string): string {
  return `${toDtText(dtm, { hasDayOfWeek: true })} ${toTmText(dtm.slice(11, 16))}`;
}

export function buildMeetingRegisterRequestBody(input: MeetingRegisterInput): MeetingRegisterRequestBody {
  const startTm = input.startTm ?? '19:30';
  const endTm = input.endTm ?? '21:30';
  if (!Number.isInteger(input.daysFromNow) || input.daysFromNow < 1) throw new Error('daysFromNow 는 1 이상의 정수다');
  if (!TM_PATTERN.test(startTm) || !TM_PATTERN.test(endTm)) throw new Error('시각은 5분 단위 HH:mm 이다');
  if (!(startTm > '00:00' && startTm < endTm)) throw new Error('시작은 0시 뒤, 끝은 시작 뒤다');
  const startDt = toKstDt(input.daysFromNow);
  const meetingMethod = input.meetingMethod ?? 'OFFLINE';
  return {
    meetingRegisterReqId: randomUUID(),
    bookTitle: input.bookTitle,
    bookAuthor: input.bookAuthor ?? null,
    bookIsbn: input.bookIsbn ?? null,
    startDtm: `${startDt}T${startTm}:00`,
    endDtm: `${startDt}T${endTm}:00`,
    rsvpDeadlineDtm: `${startDt}T00:00:00`,
    meetingMethod,
    place: meetingMethod === 'OFFLINE' ? (input.place ?? '이투이 책방 2층') : null,
    onlineUri: meetingMethod === 'ONLINE' ? (input.onlineUri ?? 'https://meet.example.com/e2e') : null,
    maxAttendeeCount: input.maxAttendeeCount ?? null,
    presenterAccountId: input.presenterAccountId ?? null,
    notice: input.notice ?? null,
  };
}

// 회차 화면이 아닌 흐름(초대 페이지·내 모임)의 표본을 만들려고 회차 만들기 API 를 직접 부른다. 모임 관리자 계정이라야 한다
export async function registerMeetingByApi(
  page: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  input: MeetingRegisterInput
): Promise<RegisteredMeeting> {
  const accessToken = await loginByApi(page, testAccount);
  const requestBody = buildMeetingRegisterRequestBody(input);
  const response = await page.request.post(`${testAccount.apiOrigin}${API_PATH.MEETINGS(clubId)}`, {
    data: requestBody,
    headers: { 'X-Requested-With': 'XMLHttpRequest', Authorization: `Bearer ${accessToken}` },
  });
  expect(response.status(), `회차 만들기 응답 ${await response.text()}`).toBe(200);
  const { data } = (await response.json()) as { code: string; data: { meetingId: number } };
  return { meetingId: data.meetingId, requestBody };
}

const MINUTE_MS = 60 * 1000;
const TM_STEP_MINUTES = 5;
const DAY_OF_WEEK_LIST = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;

export type E2eDayOfWeek = (typeof DAY_OF_WEEK_LIST)[number];

const toUtcMs = (dtm: string): number => {
  const [year, month, day, hour, minute, second] = dtm.split(/[-T:]/).map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, second);
};

// 한국 벽시계 19자 문자열이다. 시각에 기대는 시나리오가 서버와 같은 '지금' 을 앱 코드 없이 만든다
export function getKstNow(): string {
  return new Date(Date.now() + KST_OFFSET_MS).toISOString().slice(0, 19);
}

export function addMinutesToDtm(dtm: string, minutes: number): string {
  return new Date(toUtcMs(dtm) + minutes * MINUTE_MS).toISOString().slice(0, 19);
}

// 초를 버리지 않고 올린다. 정각 5분 단위에 0초면 그대로다
export function roundUpToTmStep(dtm: string): string {
  const stepMs = TM_STEP_MINUTES * MINUTE_MS;
  return new Date(Math.ceil(toUtcMs(dtm) / stepMs) * stepMs).toISOString().slice(0, 19);
}

export function toKstDayOfWeek(dt: string): E2eDayOfWeek {
  return DAY_OF_WEEK_LIST[new Date(toUtcMs(`${dt}T00:00:00`)).getUTCDay()];
}

// '오후 7:30' 이다
export function toTmText(tm: string): string {
  const [hour, minute] = tm.split(':').map(Number);
  const period = hour < 12 ? '오전' : '오후';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${period} ${displayHour}:${String(minute).padStart(2, '0')}`;
}

// '12월 23일(수) 오후 7:30 ~ 9:30' 이다. 끝의 오전·오후는 시작과 다를 때만 붙는다
export function toMeetingDtmRangeText(startDtm: string, endDtm: string): string {
  const endTmText = toTmText(endDtm.slice(11, 16));
  const isSamePeriod = toTmText(startDtm.slice(11, 16)).slice(0, 2) === endTmText.slice(0, 2);
  return `${toMeetingDtmText(startDtm)} ~ ${isSamePeriod ? endTmText.slice(3) : endTmText}`;
}

export interface MeetingDtms {
  startDtm: string;
  endDtm: string;
  rsvpDeadlineDtm: string;
}

// 오늘 시작하는 회차처럼 일 단위로 만들 수 없는 일시가 필요할 때 일시 셋을 직접 준다. 나머지 칸은 registerMeetingByApi 와 같다
export async function registerMeetingWithDtmsByApi(
  page: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  input: Omit<MeetingRegisterInput, 'daysFromNow' | 'startTm' | 'endTm'>,
  dtms: MeetingDtms
): Promise<RegisteredMeeting> {
  const accessToken = await loginByApi(page, testAccount);
  const requestBody = { ...buildMeetingRegisterRequestBody({ ...input, daysFromNow: 1 }), ...dtms };
  const response = await page.request.post(`${testAccount.apiOrigin}${API_PATH.MEETINGS(clubId)}`, {
    data: requestBody,
    headers: { 'X-Requested-With': 'XMLHttpRequest', Authorization: `Bearer ${accessToken}` },
  });
  expect(response.status(), `회차 만들기 응답 ${await response.text()}`).toBe(200);
  const { data } = (await response.json()) as { code: string; data: { meetingId: number } };
  return { meetingId: data.meetingId, requestBody };
}

export interface RegularClubInput {
  clubName: string;
  meetingMethod: 'OFFLINE' | 'ONLINE' | 'BOTH';
  dayOfWeek: E2eDayOfWeek;
  startTm: string;
  endTm: string;
  defaultPlace: string | null;
}

// 회차 만들기의 정기 일정 기본값을 보려고 매주 정기 일정과 장소 기본값이 있는 모임을 만든다. 모임 화면은 club-register.spec 이 본다
export async function registerRegularClubByApi(
  page: Page,
  testAccount: ClubTestAccount,
  input: RegularClubInput
): Promise<number> {
  const accessToken = await loginByApi(page, testAccount);
  const response = await page.request.post(`${testAccount.apiOrigin}/v1/clubs`, {
    data: {
      clubRegisterReqId: randomUUID(),
      clubType: 'REGULAR',
      visibility: 'PRIVATE',
      clubName: input.clubName,
      introduction: null,
      meetingMethod: input.meetingMethod,
      sidoName: null,
      sigunguName: null,
      maxMemberCount: 20,
      joinApprovalEnabled: false,
      joinQuestion: null,
      chatEnabled: false,
      openChatUri: null,
      regularSchedule: {
        repeatType: 'WEEKLY',
        dayOfWeek: input.dayOfWeek,
        weekOfMonth: null,
        startTm: input.startTm,
        endTm: input.endTm,
        defaultPlace: input.defaultPlace,
      },
      representativeImage: { defaultImageId: 1, fileId: null },
      coverImage: { defaultImageId: 1, fileId: null },
    },
    headers: { 'X-Requested-With': 'XMLHttpRequest', Authorization: `Bearer ${accessToken}` },
  });
  expect(response.status(), `정기 모임 만들기 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as { code: string; data: { clubId: number } }).data.clubId;
}
