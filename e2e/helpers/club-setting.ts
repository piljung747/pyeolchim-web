import { expect, type Page } from '@playwright/test';

import { buildHeaders } from './backend';
import { loginByApi, type ClubTestAccount } from './club';

const API_PATH = {
  CHAT_ENABLED: (clubId: number) => `/v1/clubs/${clubId}/chat-enabled`,
  CLUB_CLOSE: (clubId: number) => `/v1/clubs/${clubId}/close`,
} as const;

// 모임 만들기 API 헬퍼는 모두 채팅을 끈 모임을 만든다
export async function updateChatEnabledByApi(
  apiPage: Page,
  leader: ClubTestAccount,
  clubId: number,
  chatEnabled: boolean
): Promise<void> {
  const accessToken = await loginByApi(apiPage, leader);
  const response = await apiPage.request.put(`${leader.apiOrigin}${API_PATH.CHAT_ENABLED(clubId)}`, {
    data: { chatEnabled },
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `모임 채팅 설정 응답 ${await response.text()}`).toBe(200);
}

export async function closeClubByApi(apiPage: Page, leader: ClubTestAccount, clubId: number): Promise<void> {
  const accessToken = await loginByApi(apiPage, leader);
  const response = await apiPage.request.post(`${leader.apiOrigin}${API_PATH.CLUB_CLOSE(clubId)}`, {
    headers: buildHeaders(accessToken),
  });
  expect(response.status(), `모임 끝내기 응답 ${await response.text()}`).toBe(200);
}
