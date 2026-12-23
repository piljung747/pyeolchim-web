import type { Locator, Page } from '@playwright/test';

export function visibleText(scope: Page | Locator, text: string | RegExp): Locator {
  return scope.getByText(text, { exact: true }).filter({ visible: true });
}
