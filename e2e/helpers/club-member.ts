import { randomUUID } from 'node:crypto';

import { expect, type APIResponse, type Page, type TestInfo } from '@playwright/test';

import { buildTestAccount } from './account';
import { buildHeaders, CSRF_HEADERS, type ApiResponse } from './backend';
import { loginByApi, type ClubTestAccount } from './club';
import { readVerificationMail } from './mailpit';

const API_PATH = {
  EMAIL_VERIFICATIONS: '/v1/auth/email-verifications',
  EMAIL_VERIFICATIONS_CONFIRM: '/v1/auth/email-verifications/confirm',
  SIGNUP: '/v1/auth/signup',
  INVITE_LINK: (clubId: number) => `/v1/clubs/${clubId}/invite-link`,
  INVITE_LINK_JOIN: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}/join`,
  CLUB_MEMBERS: (clubId: number) => `/v1/clubs/${clubId}/members`,
  CLUB_MEMBER: (clubId: number, accountId: number) => `/v1/clubs/${clubId}/members/${accountId}`,
  CLUB_MEMBER_ROLE: (clubId: number, accountId: number) => `/v1/clubs/${clubId}/members/${accountId}/role`,
  LEADER_TRANSFER: (clubId: number, accountId: number) => `/v1/clubs/${clubId}/members/${accountId}/transfer-leader`,
  REMOVED_MEMBERS: (clubId: number) => `/v1/clubs/${clubId}/removed-members`,
  REMOVED_MEMBER_RELEASE: (clubId: number, removedMemberId: number) =>
    `/v1/clubs/${clubId}/removed-members/${removedMemberId}/release`,
} as const;

async function readData<T>(response: APIResponse, label: string): Promise<T> {
  expect(response.status(), `${label} 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as ApiResponse<T>).data;
}

// 화면을 열지 않는 모임원은 가입 화면을 거치지 않는다. 모임원이 여섯 명 필요한 시험이 가입 화면만으로 제한 시간을 쓴다
async function signupClubTestAccountByApi(
  apiPage: Page,
  testInfo: TestInfo,
  apiOrigin: string,
  nickname: string
): Promise<ClubTestAccount> {
  const account = { ...buildTestAccount(testInfo), nickname };
  const { email, password } = account;
  const post = (path: string, data: object) =>
    apiPage.request.post(`${apiOrigin}${path}`, { data, headers: CSRF_HEADERS });
  await readData(await post(API_PATH.EMAIL_VERIFICATIONS, { email }), `${nickname} 인증번호 받기`);
  const { verificationCode } = await readVerificationMail(email);
  await readData(await post(API_PATH.EMAIL_VERIFICATIONS_CONFIRM, { email, verificationCode }), `${nickname} 인증번호 확인`);
  await readData(
    await post(API_PATH.SIGNUP, {
      signupReqId: randomUUID(),
      email,
      verificationCode,
      password,
      nickname,
      ageOver14Agreed: true,
      termsAgreed: true,
      privacyAgreed: true,
      emailNotificationAgreed: false,
    }),
    `${nickname} 가입`
  );
  return { account, apiOrigin };
}

export function signupClubTestAccountsByApi(
  apiPage: Page,
  testInfo: TestInfo,
  apiOrigin: string,
  nicknameList: readonly string[]
): Promise<ClubTestAccount[]> {
  return Promise.all(nicknameList.map((nickname) => signupClubTestAccountByApi(apiPage, testInfo, apiOrigin, nickname)));
}

export async function readInviteLinkTokenByApi(apiPage: Page, manager: ClubTestAccount, clubId: number): Promise<string> {
  const accessToken = await loginByApi(apiPage, manager);
  const response = await apiPage.request.get(`${manager.apiOrigin}${API_PATH.INVITE_LINK(clubId)}`, {
    headers: buildHeaders(accessToken),
  });
  return (await readData<{ inviteLinkToken: string }>(response, '초대 링크')).inviteLinkToken;
}

// 초대 코드는 한 사람만 쓸 수 있어 가입 승인을 끈 비공개 모임의 링크로 참여하고, 목록 순서가 가입 일시 순이라 한 명씩 차례로 참여한다
export async function joinClubByInviteLinkByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number,
  memberList: readonly ClubTestAccount[]
): Promise<void> {
  const inviteLinkToken = await readInviteLinkTokenByApi(apiPage, manager, clubId);
  for (const member of memberList) {
    const accessToken = await loginByApi(apiPage, member);
    const response = await apiPage.request.post(`${member.apiOrigin}${API_PATH.INVITE_LINK_JOIN(inviteLinkToken)}`, {
      headers: buildHeaders(accessToken),
    });
    await readData(response, `${member.account.nickname} 링크 참여`);
  }
}

// 가입 응답에 계정 ID 가 없어 모임원 목록에서 닉네임으로 찾는다. 한 모임의 닉네임은 시험이 서로 다르게 준다
async function readMemberAccountId(
  apiPage: Page,
  apiOrigin: string,
  accessToken: string,
  clubId: number,
  nickname: string
): Promise<number> {
  const response = await apiPage.request.get(`${apiOrigin}${API_PATH.CLUB_MEMBERS(clubId)}`, {
    headers: buildHeaders(accessToken),
  });
  const { memberList } = await readData<{ memberList: { accountId: number; nickname: string | null }[] }>(
    response,
    '모임원 목록'
  );
  const accountIdList = memberList.filter((member) => member.nickname === nickname).map(({ accountId }) => accountId);
  expect(accountIdList, `모임원 목록의 ${nickname}`).toHaveLength(1);
  return accountIdList[0];
}

export async function readMemberAccountIdByApi(
  apiPage: Page,
  testAccount: ClubTestAccount,
  clubId: number,
  nickname: string
): Promise<number> {
  const accessToken = await loginByApi(apiPage, testAccount);
  return readMemberAccountId(apiPage, testAccount.apiOrigin, accessToken, clubId, nickname);
}

export async function updateClubMemberRoleByApi(
  apiPage: Page,
  leader: ClubTestAccount,
  clubId: number,
  nickname: string,
  memberRole: 'SUB_LEADER' | 'MEMBER'
): Promise<void> {
  const accessToken = await loginByApi(apiPage, leader);
  const accountId = await readMemberAccountId(apiPage, leader.apiOrigin, accessToken, clubId, nickname);
  const response = await apiPage.request.put(`${leader.apiOrigin}${API_PATH.CLUB_MEMBER_ROLE(clubId, accountId)}`, {
    data: { memberRole },
    headers: buildHeaders(accessToken),
  });
  await readData(response, `${nickname} 역할 ${memberRole} 변경`);
}

export async function transferLeaderByApi(
  apiPage: Page,
  leader: ClubTestAccount,
  clubId: number,
  nickname: string
): Promise<void> {
  const accessToken = await loginByApi(apiPage, leader);
  const accountId = await readMemberAccountId(apiPage, leader.apiOrigin, accessToken, clubId, nickname);
  const response = await apiPage.request.post(`${leader.apiOrigin}${API_PATH.LEADER_TRANSFER(clubId, accountId)}`, {
    headers: buildHeaders(accessToken),
  });
  await readData(response, `${nickname} 모임장 넘기기`);
}

export async function removeClubMemberByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number,
  nickname: string
): Promise<void> {
  const accessToken = await loginByApi(apiPage, manager);
  const accountId = await readMemberAccountId(apiPage, manager.apiOrigin, accessToken, clubId, nickname);
  const response = await apiPage.request.delete(`${manager.apiOrigin}${API_PATH.CLUB_MEMBER(clubId, accountId)}`, {
    headers: buildHeaders(accessToken),
  });
  await readData(response, `${nickname} 내보내기`);
}

export async function releaseRemovedMemberByApi(
  apiPage: Page,
  manager: ClubTestAccount,
  clubId: number,
  nickname: string
): Promise<void> {
  const accessToken = await loginByApi(apiPage, manager);
  const listed = await apiPage.request.get(`${manager.apiOrigin}${API_PATH.REMOVED_MEMBERS(clubId)}`, {
    headers: buildHeaders(accessToken),
  });
  const removedMemberIdList = (
    await readData<{ removedMemberId: number; nickname: string | null }[]>(listed, '내보낸 사람 목록')
  )
    .filter((removedMember) => removedMember.nickname === nickname)
    .map(({ removedMemberId }) => removedMemberId);
  expect(removedMemberIdList, `내보낸 사람 목록의 ${nickname}`).toHaveLength(1);
  const response = await apiPage.request.post(
    `${manager.apiOrigin}${API_PATH.REMOVED_MEMBER_RELEASE(clubId, removedMemberIdList[0])}`,
    { headers: buildHeaders(accessToken) }
  );
  await readData(response, `${nickname} 풀기`);
}
