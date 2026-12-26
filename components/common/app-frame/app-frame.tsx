'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import {
  ACCOUNT_WITHDRAWAL_ROUTE_PATTERN,
  BOOK_RECORD_ROUTE_PATTERN,
  CHAT_ROUTE_PATTERN,
  MANAGER_CHAT_ROUTE_PATTERN,
  MEETING_NOTE_ROUTE_PATTERN,
  MEETING_ROUTE_PATTERN,
  RECORD_SCREEN_ROUTE_PATTERN,
  ROUTE_PREFIX,
} from '@/constants/routes';

interface AppFrameProps {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

const MOBILE_HEADER_ROUTE_PATTERN_LIST: readonly RegExp[] = [
  MEETING_ROUTE_PATTERN,
  MEETING_NOTE_ROUTE_PATTERN,
  RECORD_SCREEN_ROUTE_PATTERN,
  BOOK_RECORD_ROUTE_PATTERN,
  ACCOUNT_WITHDRAWAL_ROUTE_PATTERN,
  CHAT_ROUTE_PATTERN,
  MANAGER_CHAT_ROUTE_PATTERN,
];

const styles = {
  // contents 라 768 이상에서는 감싸개가 없는 것과 같은 배치다
  hiddenBelowMd: 'max-md:hidden md:contents',
} as const;

// 하위 레이아웃은 루트가 그린 헤더·푸터를 뺄 수 없고 서버 컴포넌트인 푸터는 경로를 읽지 못해서, 웹 헤더·푸터가 없는 화면 판정을 여기 한 곳에 둔다
export function AppFrame({ header, footer, children }: AppFrameProps) {
  const pathname = usePathname();
  if (pathname.startsWith(ROUTE_PREFIX.INVITE)) return children;

  if (MOBILE_HEADER_ROUTE_PATTERN_LIST.some((pattern) => pattern.test(pathname))) {
    return (
      <>
        <div className={styles.hiddenBelowMd}>{header}</div>
        {children}
        <div className={styles.hiddenBelowMd}>{footer}</div>
      </>
    );
  }

  return (
    <>
      {header}
      {children}
      {footer}
    </>
  );
}
