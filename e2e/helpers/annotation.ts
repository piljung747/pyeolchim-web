import type { TestInfo } from '@playwright/test';

// 한 테스트의 뒷부분만 판정하지 못할 때 테스트 전체를 skip 하지 않고 그 구간을 표시한다
export function markPartUnjudged(testInfo: TestInfo, reason: string): void {
  testInfo.annotations.push({ type: 'part-unjudged', description: reason });
}
