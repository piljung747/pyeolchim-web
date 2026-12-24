import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';

import {
  buildTestAccount,
  expectLoggedIn,
  loginThroughScreen,
  signupWithEmailThroughScreen,
  type E2eAccount,
} from './account';
import { buildHeaders, isPost, type ApiResponse } from './backend';
import { waitForHydration } from './hydration';

const API_PATH = {
  SIGNUP: '/v1/auth/signup',
  LOGIN: '/v1/auth/login',
  CLUBS: '/v1/clubs',
} as const;

export type E2eClubType = 'REGULAR' | 'ONE_TIME';

export const CLUB_INTRODUCTION = '한 달에 네 권, 소설 위주로 읽고 수요일 밤에 만나 이야기해요.';

export interface ClubTestAccount {
  account: E2eAccount;
  apiOrigin: string;
}

// 모임 참여 수는 계정마다 따로 세므로 테스트마다 새 계정을 만든다. API 주소는 화면이 실제로 부른 가입 응답에서 읽는다
export async function signupClubTestAccountThroughScreen(page: Page, testInfo: TestInfo): Promise<ClubTestAccount> {
  const account = buildTestAccount(testInfo);
  const signupResponse = page.waitForResponse((response) => isPost(response, API_PATH.SIGNUP));
  await signupWithEmailThroughScreen(page, account);
  return { account, apiOrigin: new URL((await signupResponse).url()).origin };
}

export async function loginAs(page: Page, { account }: ClubTestAccount): Promise<void> {
  expect((await loginThroughScreen(page, account)).status(), `${account.nickname} 로그인 응답`).toBe(200);
  await expectLoggedIn(page);
}

export async function loginByApi(page: Page, testAccount: ClubTestAccount): Promise<string> {
  const response = await page.request.post(`${testAccount.apiOrigin}${API_PATH.LOGIN}`, {
    data: { email: testAccount.account.email, password: testAccount.account.password },
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  expect(response.status()).toBe(200);
  return ((await response.json()) as ApiResponse<{ accessToken: string }>).data.accessToken;
}

// API 로그인은 그 컨텍스트의 리프레시 쿠키를 바꾸므로 apiPage 는 화면을 열지 않는 컨텍스트라야 한다
export async function requestByApi<T>(
  apiPage: Page,
  testAccount: ClubTestAccount,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  data?: object
): Promise<T> {
  const accessToken = await loginByApi(apiPage, testAccount);
  const response = await apiPage.request.fetch(`${testAccount.apiOrigin}${path}`, {
    method,
    data,
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `${method} ${path} 응답 ${await response.text()}`).toBe(200);
  return ((await response.json()) as ApiResponse<T>).data;
}

// 참여 수 상한을 화면으로 채우면 테스트 하나가 모임 열 개를 만드는 시간을 쓴다. 상한 판정만 보려고 만들기 API 를 직접 부른다.
// 만든 순서대로 모임 ID 를 돌려준다
export async function registerClubsByApi(
  page: Page,
  testAccount: ClubTestAccount,
  count: number,
  clubType: E2eClubType = 'REGULAR'
): Promise<number[]> {
  const accessToken = await loginByApi(page, testAccount);
  const clubIdList: number[] = [];
  for (let index = 1; index <= count; index += 1) {
    const response = await page.request.post(`${testAccount.apiOrigin}${API_PATH.CLUBS}`, {
      data: {
        clubRegisterReqId: randomUUID(),
        clubType,
        visibility: 'PRIVATE',
        clubName: `이투이 모임 ${index}`,
        introduction: null,
        meetingMethod: 'OFFLINE',
        sidoName: null,
        sigunguName: null,
        maxMemberCount: 20,
        joinApprovalEnabled: false,
        joinQuestion: null,
        chatEnabled: false,
        openChatUri: null,
        regularSchedule: null,
        representativeImage: { defaultImageId: 1, fileId: null },
        coverImage: { defaultImageId: 1, fileId: null },
      },
      headers: { 'X-Requested-With': 'XMLHttpRequest', Authorization: `Bearer ${accessToken}` },
    });
    expect(response.status(), `모임 ${index} 만들기 응답`).toBe(200);
    clubIdList.push(((await response.json()) as ApiResponse<{ clubId: number }>).data.clubId);
  }
  return clubIdList;
}

export interface ClubRegisterInput {
  clubName: string;
  // 처음 값은 정기 모임이다. 한 번 모임이면 정기 일정 칸이 없으므로 regularSchedule 을 함께 주지 않는다
  clubType?: E2eClubType;
  visibility: '공개' | '비공개';
  joinApprovalEnabled?: boolean;
  // 공개 모임과 가입 승인을 켠 비공개 모임에만 칸이 있다
  joinQuestion?: string;
  maxMemberCount?: number;
  introduction?: string;
  region?: boolean;
  regularSchedule?: boolean;
  openChatUri?: string;
}

export interface RegisteredClub {
  clubId: number;
  clubName: string;
  requestBody: {
    clubType: E2eClubType;
    regularSchedule: unknown;
    sidoName: string | null;
    sigunguName: string | null;
    openChatUri: string | null;
    maxMemberCount: number;
    joinApprovalEnabled: boolean;
  };
}

export async function chooseOption(page: Page, combobox: Locator, optionName: string): Promise<void> {
  await combobox.click();
  await page.getByRole('option', { name: optionName, exact: true }).click();
  await expect(combobox).toHaveText(optionName);
}

// 지역 목록은 서버가 정한다. 어떤 지역이 있는지 지어내지 않도록 목록의 첫 시·도와 그 첫 구·군을 고른다
export async function chooseFirstRegion(page: Page, main: Locator): Promise<void> {
  for (const name of ['시·도', '구·군']) {
    const combobox = main.getByRole('combobox', { name });
    await combobox.click();
    const optionName = (await page.getByRole('option').first().textContent())?.trim() ?? '';
    await page.getByRole('option', { name: optionName, exact: true }).click();
    await expect(combobox).toHaveText(optionName);
  }
}

// 초대 흐름은 모임 만들기 직후의 공유 팝업에서 시작하므로 만들기 API 가 아니라 화면으로 만든다. 끝나면 정기 모임은 모임 홈에
// 공유 팝업이 떠 있고, 한 번 모임은 팝업 없이 그 모임의 회차 만들기 주소에 있다
export async function registerClubThroughScreen(page: Page, input: ClubRegisterInput): Promise<RegisteredClub> {
  const isPublic = input.visibility === '공개';
  const isOneTime = input.clubType === 'ONE_TIME';
  if (isOneTime && input.regularSchedule) throw new Error('한 번 모임에는 정기 일정 칸이 없다');
  await page.goto('/clubs/new');
  await waitForHydration(page);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: '모임 만들기', level: 1 })).toBeVisible();

  if (isOneTime) await main.getByRole('radio', { name: '한 번 모임', exact: true }).click();
  if (isPublic) await main.getByRole('radio', { name: /^공개/ }).click();
  await main.getByRole('textbox', { name: '모임 이름' }).fill(input.clubName);
  const introduction = input.introduction ?? (isPublic ? CLUB_INTRODUCTION : undefined);
  if (introduction !== undefined) await main.getByRole('textbox', { name: '소개' }).fill(introduction);
  if (input.region ?? isPublic) await chooseFirstRegion(page, main);
  if (input.regularSchedule) {
    await main.getByRole('radio', { name: '매주', exact: true }).click();
    await chooseOption(page, main.getByRole('combobox', { name: '요일' }), '수요일');
    await chooseOption(page, main.getByRole('combobox', { name: '시작 시간' }), '오후 7:30');
    await chooseOption(page, main.getByRole('combobox', { name: '끝 시간' }), '오후 9:30');
  }
  if (input.maxMemberCount !== undefined) {
    await main.getByRole('textbox', { name: '모임 정원' }).fill(String(input.maxMemberCount));
  }
  if (input.joinApprovalEnabled && !isPublic) {
    const joinApproval = main.getByRole('switch', { name: '가입 승인' });
    await joinApproval.click();
    await expect(joinApproval).toBeChecked();
  }
  if (input.joinQuestion !== undefined) {
    await main.getByRole('textbox', { name: '신청 질문 (선택)' }).fill(input.joinQuestion);
  }
  if (input.openChatUri !== undefined) {
    await main.getByRole('textbox', { name: '오픈채팅 링크 (선택)' }).fill(input.openChatUri);
  }

  const request = page.waitForRequest(
    (sent) => sent.method() === 'POST' && new URL(sent.url()).pathname === API_PATH.CLUBS
  );
  const response = page.waitForResponse((received) => isPost(received, API_PATH.CLUBS));
  await main.getByRole('button', { name: '모임 만들기', exact: true }).click();
  const registered = await response;
  expect(registered.status(), '모임 만들기 응답').toBe(200);
  const { clubId } = ((await registered.json()) as ApiResponse<{ clubId: number }>).data;
  const arrivalPath = isOneTime ? `/clubs/${clubId}/meetings/new` : `/clubs/${clubId}`;
  await expect(page).toHaveURL((url) => url.pathname === arrivalPath);
  return { clubId, clubName: input.clubName, requestBody: (await request).postDataJSON() as RegisteredClub['requestBody'] };
}
