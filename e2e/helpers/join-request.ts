import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page } from '@playwright/test';

import type { E2eAccount } from './account';
import { CLUB_INTRODUCTION, loginByApi, type ClubTestAccount, type E2eClubType } from './club';
import { waitForHydration } from './hydration';
import type { E2eDayOfWeek } from './meeting';

const API_PATH = {
  PUBLIC_REGIONS: '/v1/clubs/public/regions',
  CLUBS: '/v1/clubs',
  INVITE_CODES: (clubId: number) => `/v1/clubs/${clubId}/invite-codes`,
  INVITE_CODE_JOIN: '/v1/clubs/invite-codes/join',
  JOIN_REQUESTS: (clubId: number) => `/v1/clubs/${clubId}/join-requests`,
  JOIN_REQUEST_APPROVE: (clubId: number, joinRequestId: number) =>
    `/v1/clubs/${clubId}/join-requests/${joinRequestId}/approve`,
  JOIN_REQUEST_REJECT: (clubId: number, joinRequestId: number) =>
    `/v1/clubs/${clubId}/join-requests/${joinRequestId}/reject`,
} as const;

export const JOIN_QUESTION = '최근 재밌게 읽은 책은 무엇인가요?';
export const JOIN_ANSWER = '작별하지 않는다를 읽고 오래 생각했어요.';

export interface E2eRegion {
  sidoName: string;
  sigunguName: string;
}

export interface E2eRegularSchedule {
  dayOfWeek: E2eDayOfWeek;
  startTm: string;
  endTm: string;
}

export interface PublicClubInput {
  clubName: string;
  clubType?: E2eClubType;
  // null 이면 온라인 모임이다
  region: E2eRegion | null;
  maxMemberCount?: number;
  joinQuestion?: string | null;
  regularSchedule?: E2eRegularSchedule | null;
  openChatUri?: string | null;
}

export interface E2eJoinRequestItem {
  joinRequestId: number;
  nickname: string | null;
  requestDtm: string;
  joinAnswer: string | null;
}

interface ApiEnvelope<T> {
  code: string;
  data: T;
}

const buildHeaders = (accessToken: string) => ({
  'X-Requested-With': 'XMLHttpRequest',
  Authorization: `Bearer ${accessToken}`,
});

export function toClubTestAccount(account: E2eAccount, apiOrigin: string): ClubTestAccount {
  return { account, apiOrigin };
}

// 찾기 결과 수는 같은 DB 의 다른 시험 모임에 따라 흔들린다. 이 시험이 만든 모임만 걸리도록 모임 이름 앞에 붙여 검색어로 쓴다
export function buildSearchToken(): string {
  return `e2e${Math.random().toString(36).slice(2, 8)}`;
}

// 지역 목록은 서버가 정한다. 지역 필터가 결과를 가르는지 보려면 같은 시 · 도의 서로 다른 구 · 군 둘이 필요하다
export async function readRegionPairByApi(page: Page, apiOrigin: string): Promise<[E2eRegion, E2eRegion]> {
  const response = await page.request.get(`${apiOrigin}${API_PATH.PUBLIC_REGIONS}`, {
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  expect(response.status(), '지역 목록 응답').toBe(200);
  const regionList = ((await response.json()) as ApiEnvelope<{ sidoName: string; sigunguNameList: string[] }[]>).data;
  const sido = regionList.find(({ sigunguNameList }) => sigunguNameList.length >= 2);
  expect(sido, '구 · 군이 둘 이상인 시 · 도가 지역 목록에 있다').toBeDefined();
  const [firstSigunguName, secondSigunguName] = sido!.sigunguNameList;
  return [
    { sidoName: sido!.sidoName, sigunguName: firstSigunguName },
    { sidoName: sido!.sidoName, sigunguName: secondSigunguName },
  ];
}

// 찾기 · 소개 · 신청 시험은 공개 모임이 여럿 필요해서 만들기 API 를 직접 부른다. 공개 모임은 소개 20자 이상과 가입 승인이 필수다
export async function registerPublicClubByApi(
  apiPage: Page,
  testAccount: ClubTestAccount,
  input: PublicClubInput
): Promise<number> {
  const accessToken = await loginByApi(apiPage, testAccount);
  const clubType = input.clubType ?? 'REGULAR';
  const regularSchedule = clubType === 'REGULAR' ? (input.regularSchedule ?? null) : null;
  const response = await apiPage.request.post(`${testAccount.apiOrigin}${API_PATH.CLUBS}`, {
    data: {
      clubRegisterReqId: randomUUID(),
      clubType,
      visibility: 'PUBLIC',
      clubName: input.clubName,
      introduction: CLUB_INTRODUCTION,
      meetingMethod: input.region === null ? 'ONLINE' : 'OFFLINE',
      sidoName: input.region?.sidoName ?? null,
      sigunguName: input.region?.sigunguName ?? null,
      maxMemberCount: input.maxMemberCount ?? 20,
      joinApprovalEnabled: true,
      joinQuestion: input.joinQuestion ?? null,
      chatEnabled: false,
      openChatUri: input.openChatUri ?? null,
      regularSchedule:
        regularSchedule === null
          ? null
          : { repeatType: 'WEEKLY', weekOfMonth: null, defaultPlace: null, ...regularSchedule },
      representativeImage: { defaultImageId: 1, fileId: null },
      coverImage: { defaultImageId: 1, fileId: null },
    },
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `공개 모임 만들기 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as ApiEnvelope<{ clubId: number }>).data.clubId;
}

// 정원을 채우거나 모임원을 두려고 모임을 만들 때 생긴 초대 코드로 바로 참여한다. 승인을 거치지 않는 참여 경로다
export async function joinClubByInviteCodeByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  member: ClubTestAccount,
  clubId: number
): Promise<void> {
  const managerToken = await loginByApi(apiPage, manager);
  const listed = await apiPage.request.get(`${manager.apiOrigin}${API_PATH.INVITE_CODES(clubId)}`, {
    headers: buildHeaders(managerToken),
  });
  expect(listed.status(), `초대 코드 목록 응답 ${await listed.text()}`).toBe(200);
  const { unusedInviteCodeList } = ((await listed.json()) as ApiEnvelope<{ unusedInviteCodeList: { inviteCode: string }[] }>)
    .data;
  expect(unusedInviteCodeList.length, '모임을 만들 때 생긴 초대 코드가 남아 있다').toBeGreaterThan(0);

  const memberToken = await loginByApi(apiPage, member);
  const joined = await apiPage.request.post(`${member.apiOrigin}${API_PATH.INVITE_CODE_JOIN}`, {
    data: { inviteCode: unusedInviteCodeList[0].inviteCode },
    headers: buildHeaders(memberToken),
  });
  expect(joined.status(), `코드 참여 응답 ${await joined.text()}`).toBe(200);
}

export async function registerJoinRequestByApi(
  apiPage: Page,
  applicant: ClubTestAccount,
  clubId: number,
  joinAnswer: string | null
): Promise<void> {
  const accessToken = await loginByApi(apiPage, applicant);
  const response = await apiPage.request.post(`${applicant.apiOrigin}${API_PATH.JOIN_REQUESTS(clubId)}`, {
    data: { joinAnswer },
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `참여 신청 응답 ${await response.text()}`).toBe(200);
}

export async function readJoinRequestListByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number
): Promise<E2eJoinRequestItem[]> {
  const accessToken = await loginByApi(apiPage, manager);
  const response = await apiPage.request.get(`${manager.apiOrigin}${API_PATH.JOIN_REQUESTS(clubId)}`, {
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `신청 목록 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as ApiEnvelope<{ joinRequestList: E2eJoinRequestItem[] }>).data.joinRequestList;
}

// 신청이 하나뿐인 모임에서 그 신청을 처리한다. 화면이 아닌 쪽의 처리(다른 관리자, 승인 알림의 표본)를 만든다
export async function processOnlyJoinRequestByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number,
  action: 'approve' | 'reject'
): Promise<void> {
  const joinRequestList = await readJoinRequestListByApi(apiPage, manager, clubId);
  expect(joinRequestList, '처리할 신청이 하나다').toHaveLength(1);
  const { joinRequestId } = joinRequestList[0];
  const path =
    action === 'approve'
      ? API_PATH.JOIN_REQUEST_APPROVE(clubId, joinRequestId)
      : API_PATH.JOIN_REQUEST_REJECT(clubId, joinRequestId);
  const accessToken = await loginByApi(apiPage, manager);
  const response = await apiPage.request.post(`${manager.apiOrigin}${path}`, { headers: buildHeaders(accessToken) });
  expect(response.status(), `신청 ${action} 응답 ${await response.text()}`).toBe(200);
}

export async function openClubIntroduction(page: Page, clubId: number, clubName: string): Promise<void> {
  await page.goto(`/introduction/${clubId}`);
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
}

export function joinRequestBox(page: Page): Locator {
  return page.getByRole('main').getByRole('complementary');
}

export function joinRequestDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: '참여 신청' });
}

export function joinRequestCancelAlert(page: Page): Locator {
  return page.getByRole('alertdialog', { name: '신청을 취소할까요?' });
}
