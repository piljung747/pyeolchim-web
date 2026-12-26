import { expect, type Locator, type Page } from '@playwright/test';

// 홈과 서비스 소개는 주소와 h1 이 같다. 각 화면에만 늘 있는 것으로 가른다
const TEXT = {
  LOGIN: '로그인',
  SERVICE_INTRODUCTION_ONLY_TITLE: '이렇게 써요',
  HOME_ONLY_QUESTION: '무료로 쓸 수 있나요?',
} as const;

const serviceIntroductionOnlyTitle = (page: Page): Locator =>
  page.getByRole('main').getByRole('heading', { name: TEXT.SERVICE_INTRODUCTION_ONLY_TITLE, level: 2, exact: true });

const homeOnlyQuestion = (page: Page): Locator =>
  page.getByRole('main').getByRole('button', { name: TEXT.HOME_ONLY_QUESTION, exact: true });

export async function expectServiceIntroduction(page: Page): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(serviceIntroductionOnlyTitle(page)).toBeVisible();
  await expect(homeOnlyQuestion(page)).toHaveCount(0);
  await expect(page.getByRole('banner').getByRole('link', { name: TEXT.LOGIN, exact: true })).toBeVisible();
}

export async function expectHome(page: Page): Promise<void> {
  await expect(page).toHaveURL((url) => url.pathname === '/');
  await expect(homeOnlyQuestion(page)).toBeVisible();
  await expect(serviceIntroductionOnlyTitle(page)).toHaveCount(0);
}
