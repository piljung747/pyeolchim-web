import { randomInt } from 'node:crypto';

import { expect, test as base, type BrowserContext, type Locator, type Page, type Response, type TestInfo } from '@playwright/test';

import { buildTestAccount, signupWithEmailThroughScreen, type E2eAccount } from './account';
import { isPost } from './backend';
import { waitForHydration } from './hydration';

const API_PATH = {
  INVITE_CODE_CONFIRM: '/v1/clubs/invite-codes/confirm',
  INVITE_CODE_JOIN: '/v1/clubs/invite-codes/join',
  INVITE_LINK_JOIN: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}/join`,
  CLUB_INVITE: (inviteLinkToken: string) => `/v1/clubs/invite-links/${inviteLinkToken}`,
} as const;

const TEXT = {
  INVITE_SHARE_DIALOG_TITLE: '단톡방에 초대 링크를 올려 주세요',
  INVITE_CODE_MANAGE_DIALOG_TITLE: '초대 코드',
  INVITE_CODE_CONFIRM_DIALOG_TITLE: '초대 코드로 참여',
  JOINED: (clubName: string) => `${clubName}에 들어왔어요`,
} as const;

// 서버가 코드를 만드는 글자 집합이다. 헷갈리는 O · I · 0 · 1 이 없다
const INVITE_CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;
const INVITE_LINK_URI_PATTERN = /\/invite\/[0-9a-f]{32}$/;
const CLUB_HOME_PATH_PATTERN = /^\/clubs\/\d+$/;

export interface InviteShare {
  inviteLinkUri: string;
  inviteLinkPath: string;
  inviteLinkToken: string;
  inviteCode: string;
}

export interface InviteCodeConfirmResult {
  status: number;
  code: string;
}

// 초대는 다른 사람이 받는 흐름이라 쿠키를 나누지 않는 브라우저 컨텍스트를 더 연다. 테스트가 실패해도 닫히게 픽스처로 둔다
export const test = base.extend<{ openOtherPage: () => Promise<Page> }>({
  openOtherPage: async ({ browser }, use, testInfo) => {
    const contextList: BrowserContext[] = [];
    await use(async () => {
      const context = await browser.newContext({ baseURL: testInfo.project.use.baseURL });
      contextList.push(context);
      return context.newPage();
    });
    await Promise.all(contextList.map((context) => context.close()));
  },
});

export function isPostMatching(response: Response, pattern: RegExp): boolean {
  return response.request().method() === 'POST' && pattern.test(new URL(response.url()).pathname);
}

// 코드 관리의 쓴 코드 줄에서 누가 썼는지 가려야 해서 닉네임을 계정마다 다르게 준다
export async function signupOtherUserThroughScreen(page: Page, testInfo: TestInfo, nickname: string): Promise<E2eAccount> {
  const account = { ...buildTestAccount(testInfo), nickname };
  await signupWithEmailThroughScreen(page, account);
  return account;
}

export function buildWrongInviteCode(): string {
  return Array.from({ length: 6 }, () => INVITE_CODE_CHARSET[randomInt(INVITE_CODE_CHARSET.length)]).join('');
}

export function inviteShareDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: TEXT.INVITE_SHARE_DIALOG_TITLE });
}

export function inviteCodeManageDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: TEXT.INVITE_CODE_MANAGE_DIALOG_TITLE, exact: true });
}

export function inviteCodeConfirmDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: TEXT.INVITE_CODE_CONFIRM_DIALOG_TITLE });
}

export async function readInviteCodeText(container: Locator): Promise<string> {
  const inviteCodeText = container.getByText(INVITE_CODE_PATTERN);
  await expect(inviteCodeText).toBeVisible();
  return ((await inviteCodeText.textContent()) ?? '').trim();
}

export async function readInviteShare(page: Page): Promise<InviteShare> {
  const dialog = inviteShareDialog(page);
  await expect(dialog).toBeVisible();
  const inviteLink = dialog.getByRole('textbox', { name: '초대 링크' });
  await expect(inviteLink).toHaveValue(INVITE_LINK_URI_PATTERN);
  const inviteLinkUri = await inviteLink.inputValue();
  const inviteLinkPath = new URL(inviteLinkUri).pathname;
  return {
    inviteLinkUri,
    inviteLinkPath,
    inviteLinkToken: inviteLinkPath.split('/').pop() ?? '',
    inviteCode: await readInviteCodeText(dialog),
  };
}

export async function closeInviteShareDialog(page: Page): Promise<void> {
  const dialog = inviteShareDialog(page);
  await dialog.getByRole('button', { name: '나중에 하기' }).click();
  await expect(dialog).toBeHidden();
}

// 공유 팝업에서 코드 관리로 넘어가면 공유 팝업은 닫히고 코드 관리 팝업만 남는다
export async function openInviteCodeManageDialog(page: Page): Promise<Locator> {
  await inviteShareDialog(page).getByRole('button', { name: '코드 관리' }).click();
  const dialog = inviteCodeManageDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function cancelInviteCodeThroughScreen(page: Page, manageDialog: Locator, inviteCode: string): Promise<void> {
  const cancelled = page.waitForResponse((response) => isPostMatching(response, /^\/v1\/clubs\/\d+\/invite-codes\/\d+\/cancel$/));
  await manageDialog.getByRole('button', { name: `${inviteCode} 취소` }).click();
  expect((await cancelled).status(), '코드 취소 응답').toBe(200);
  await expect(page.getByText('코드를 취소했어요', { exact: true })).toBeVisible();
}

export async function openInviteCodeConfirmDialog(page: Page): Promise<Locator> {
  await page.goto('/clubs/me');
  await waitForHydration(page);
  await page.getByRole('main').getByRole('button', { name: '코드로 참여' }).first().click();
  const dialog = inviteCodeConfirmDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function submitInviteCode(page: Page, dialog: Locator, inviteCode: string): Promise<InviteCodeConfirmResult> {
  await dialog.getByRole('textbox', { name: '초대 코드' }).fill(inviteCode);
  const confirmed = page.waitForResponse((response) => isPost(response, API_PATH.INVITE_CODE_CONFIRM));
  await dialog.getByRole('button', { name: '모임 보기' }).click();
  const response = await confirmed;
  return { status: response.status(), code: ((await response.json()) as { code: string }).code };
}

export async function joinClubByInviteCodeThroughScreen(page: Page, inviteCode: string, clubName: string): Promise<void> {
  const dialog = await openInviteCodeConfirmDialog(page);
  expect((await submitInviteCode(page, dialog, inviteCode)).status, '코드 확인 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === '/invite/code');
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
  const join = page.getByRole('button', { name: '바로 참여하기' });
  await expect(join).toBeEnabled();
  const joined = page.waitForResponse((response) => isPost(response, API_PATH.INVITE_CODE_JOIN));
  await join.click();
  expect((await joined).status(), '코드 참여 응답').toBe(200);
  await expect(page.getByText(TEXT.JOINED(clubName), { exact: true })).toBeVisible();
  await expect(page).toHaveURL((url) => CLUB_HOME_PATH_PATTERN.test(url.pathname));
}

// 액세스 토큰이 메모리에만 있어 문서를 새로 열면 첫 로그인 조회가 401 이고 리프레시가 돈다. 그 리프레시가 끝나기 전에
// 다음 문서로 가면 요청이 끊겨 회전된 리프레시 토큰 쿠키를 받지 못하고 세션이 죽으므로, 이동 전에 로그인 조회 200 을 기다린다
export function waitForClubInviteSettled(page: Page, inviteLinkToken: string): Promise<Response> {
  return page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname === API_PATH.CLUB_INVITE(inviteLinkToken) &&
      response.status() === 200
  );
}

export async function openInvitePage(page: Page, inviteLinkPath: string, clubName: string): Promise<void> {
  await page.goto(inviteLinkPath);
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
}

export async function joinClubByInviteLinkThroughScreen(page: Page, share: InviteShare, clubName: string, clubId: number): Promise<void> {
  await openInvitePage(page, share.inviteLinkPath, clubName);
  const join = page.getByRole('button', { name: '참여하기', exact: true });
  await expect(join).toBeEnabled();
  const joined = page.waitForResponse((response) => isPost(response, API_PATH.INVITE_LINK_JOIN(share.inviteLinkToken)));
  await join.click();
  expect((await joined).status(), '링크 참여 응답').toBe(200);
  await expect(page).toHaveURL((url) => url.pathname === `/clubs/${clubId}`);
  await expect(page.getByRole('heading', { name: clubName, level: 1 })).toBeVisible();
}
