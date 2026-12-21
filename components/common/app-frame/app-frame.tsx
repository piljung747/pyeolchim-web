'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { ROUTE_PREFIX } from '@/constants/routes';

interface AppFrameProps {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

// 하위 레이아웃은 루트가 그린 헤더·푸터를 뺄 수 없고 서버 컴포넌트인 푸터는 경로를 읽지 못해서, 웹 헤더·푸터가 없는 초대 화면 판정을 여기 한 곳에 둔다
export function AppFrame({ header, footer, children }: AppFrameProps) {
  const pathname = usePathname();
  if (pathname.startsWith(ROUTE_PREFIX.INVITE)) return children;

  return (
    <>
      {header}
      {children}
      {footer}
    </>
  );
}
