import { expect, type Page } from '@playwright/test';

import { loginByApi, type ClubTestAccount } from './club';
import { addMinutesToDtm, getKstNow, roundUpToTmStep, type MeetingDtms } from './meeting';

const API_PATH = {
  MEETING: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}`,
  MEETING_CANCEL: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/cancel`,
  MY_RSVP: (clubId: number, meetingId: number) => `/v1/clubs/${clubId}/meetings/${meetingId}/rsvps/me`,
} as const;

const TM_STEP_MINUTES = 5;
const ONE_TIME_MEETING_MINUTES = 60;
const LAST_TM = '23:55';
// 일시를 정한 뒤 회차 셋과 응답 셋을 API 로 넣는 데 걸리는 시간보다 넉넉한 값이다
const PREPARATION_MINUTES = 1;
// 서버와 테스트 기계의 시계가 어긋난 만큼 늦게 바뀔 수 있다
const MEETING_STAT_POLL_TIMEOUT_MS = 60_000;

export type E2eMeetingStat = 'RSVP_OPEN' | 'RSVP_CLOSED' | 'RECORD_OPEN' | 'PAST' | 'CANCELLED';

export interface E2eRsvpResponse {
  rsvpStat: 'ATTENDING' | 'WAITING' | 'ABSENT' | 'NO_RSVP';
  waitingNo: number | null;
  nextRsvpReqSeq: number;
}

interface E2eMeetingResponse {
  meetingStat: E2eMeetingStat;
  myRsvp: E2eRsvpResponse;
}

const buildHeaders = (accessToken: string) => ({
  'X-Requested-With': 'XMLHttpRequest',
  Authorization: `Bearer ${accessToken}`,
});

async function getMeetingByApi(
  apiPage: Page,
  apiOrigin: string,
  accessToken: string,
  clubId: number,
  meetingId: number
): Promise<E2eMeetingResponse> {
  const response = await apiPage.request.get(`${apiOrigin}${API_PATH.MEETING(clubId, meetingId)}`, {
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `회차 상세 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as { data: E2eMeetingResponse }).data;
}

// API 로그인은 그 컨텍스트의 리프레시 쿠키를 바꾼다. apiPage 는 화면을 열지 않는 컨텍스트라야 화면의 세션이 다른 계정으로 바뀌지 않는다
export async function updateMyRsvpByApi(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  meetingId: number,
  rsvpStat: 'ATTENDING' | 'ABSENT'
): Promise<E2eRsvpResponse> {
  const accessToken = await loginByApi(apiPage, testAccount);
  const { myRsvp } = await getMeetingByApi(apiPage, testAccount.apiOrigin, accessToken, clubId, meetingId);
  const response = await apiPage.request.put(`${testAccount.apiOrigin}${API_PATH.MY_RSVP(clubId, meetingId)}`, {
    data: { rsvpStat, rsvpReqSeq: myRsvp.nextRsvpReqSeq },
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `참석 응답 요청의 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as { data: E2eRsvpResponse }).data;
}

export async function cancelMeetingByApi(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  meetingId: number
): Promise<void> {
  const accessToken = await loginByApi(apiPage, testAccount);
  const response = await apiPage.request.post(`${testAccount.apiOrigin}${API_PATH.MEETING_CANCEL(clubId, meetingId)}`, {
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `회차 취소 응답 ${await response.text()}`).toBe(200);
}

export function buildNextRsvpDeadlineDtm(): string {
  return roundUpToTmStep(addMinutesToDtm(getKstNow(), PREPARATION_MINUTES));
}

// 마감 바로 다음 눈금에 시작한다. 끝은 시작과 같은 날이라야 해서 23:55 에 시작하는 회차는 만들 수 없고, 그때만 0시로 미룬다
export function buildSoonStartMeetingDtms(rsvpDeadlineDtm: string): MeetingDtms {
  const nextStepDtm = addMinutesToDtm(rsvpDeadlineDtm, TM_STEP_MINUTES);
  const startDtm = nextStepDtm.slice(11, 16) === LAST_TM ? addMinutesToDtm(nextStepDtm, TM_STEP_MINUTES) : nextStepDtm;
  const endDtm = addMinutesToDtm(startDtm, ONE_TIME_MEETING_MINUTES);
  const isSameDt = endDtm.slice(0, 10) === startDtm.slice(0, 10);
  return { startDtm, endDtm: isSameDt ? endDtm : `${startDtm.slice(0, 10)}T${LAST_TM}:00`, rsvpDeadlineDtm };
}

export function getRemainingMs(dtm: string): number {
  return Math.max(0, Date.parse(`${dtm}+09:00`) - Date.now());
}

export async function waitForMeetingStat(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  meetingId: number,
  { meetingStat, dtm }: { meetingStat: E2eMeetingStat; dtm: string }
): Promise<void> {
  await apiPage.waitForTimeout(getRemainingMs(dtm));
  const accessToken = await loginByApi(apiPage, testAccount);
  await expect
    .poll(
      async () =>
        (await getMeetingByApi(apiPage, testAccount.apiOrigin, accessToken, clubId, meetingId)).meetingStat,
      { message: `${dtm} 이 지난 회차의 상태`, timeout: MEETING_STAT_POLL_TIMEOUT_MS }
    )
    .toBe(meetingStat);
}
