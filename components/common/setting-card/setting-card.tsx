import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// 카드 안 항목 간격은 쓰는 곳마다 다르다(가입 승인 16, 모임 채팅 2). 간격은 className 으로 준다
export function SettingCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-4 rounded-lg border border-border-default p-5', className)}>{children}</div>;
}
