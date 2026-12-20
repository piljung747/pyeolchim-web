import type { Page } from '@playwright/test';

export type FakeSocialProviderAction = 'approve' | 'cancel' | 'provider-error' | 'token-failure';

export interface FakeSocialProviderFormValues {
  providerUserId?: string;
  email?: string;
  emailVerified?: boolean;
  name?: string;
}

// 대역 화면은 auth-service 포트로 직접 열려 환경마다 호스트가 달라지므로 경로로만 기다린다
const AUTHORIZE_PATH_PATTERN = /\/local\/social-providers\/(kakao|naver|google)\/authorize/;

export async function submitFakeSocialProvider(
  page: Page,
  action: FakeSocialProviderAction,
  formValues: FakeSocialProviderFormValues = {}
): Promise<void> {
  await page.waitForURL(AUTHORIZE_PATH_PATTERN);
  if (formValues.providerUserId !== undefined) await page.locator('#providerUserId').fill(formValues.providerUserId);
  if (formValues.email !== undefined) await page.locator('#email').fill(formValues.email);
  if (formValues.emailVerified !== undefined) await page.locator('#emailVerified').setChecked(formValues.emailVerified);
  if (formValues.name !== undefined) await page.locator('#name').fill(formValues.name);
  await page.locator(`button[name="action"][value="${action}"]`).click();
}
