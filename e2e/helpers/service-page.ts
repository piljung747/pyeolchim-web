import { expect, type Locator, type Page } from '@playwright/test';

import { getKstNow, toDtText } from './meeting';

const TEXT = {
  SIDE_MENU: '내 정보 메뉴',
  INQUIRY_REGISTER: '새 문의',
  REQ_FAILED: '잠시 문제가 생겼어요',
  RETRY: '다시 시도',
} as const;

export const mainOf = (page: Page): Locator => page.getByRole('main');

export const sideMenu = (page: Page): Locator =>
  mainOf(page).getByRole('navigation', { name: TEXT.SIDE_MENU, exact: true });

// [새 문의] 도 펼침 버튼이라 뺀다
export const expandableRows = (page: Page): Locator =>
  mainOf(page)
    .locator('button[aria-expanded]:not([role])')
    .filter({ hasNotText: new RegExp(`^\\s*${TEXT.INQUIRY_REGISTER}\\s*$`) });

export const expandableRow = (page: Page, title: string): Locator => expandableRows(page).filter({ hasText: title });

export async function readRowContent(page: Page, row: Locator): Promise<Locator> {
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  const contentId = await row.getAttribute('aria-controls');
  expect(contentId, '펼친 줄이 본문을 가리킨다').not.toBeNull();
  return page.locator(`[id="${contentId}"]`);
}

export async function expandRow(page: Page, row: Locator): Promise<Locator> {
  await expect(row).toHaveAttribute('aria-expanded', 'false');
  await row.click();
  return readRowContent(page, row);
}

export const loadFailedMessage = (page: Page): Locator =>
  mainOf(page).getByRole('alert').filter({ hasText: TEXT.REQ_FAILED });

export const loadRetryButton = (page: Page): Locator =>
  mainOf(page).getByRole('button', { name: TEXT.RETRY, exact: true });

export function toDtTextWithYear(dtm: string): string {
  const year = dtm.slice(0, 4);
  return year === getKstNow().slice(0, 4) ? toDtText(dtm) : `${year}년 ${toDtText(dtm)}`;
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 조각 사이의 공백은 배치에 따라 달라진다
export const toRowTextPattern = (partList: readonly string[]): RegExp =>
  new RegExp(`^\\s*${partList.map(escapeRegExp).join('\\s*')}\\s*$`);
