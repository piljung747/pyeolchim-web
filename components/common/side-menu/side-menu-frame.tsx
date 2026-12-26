'use client';

import type { ReactNode, RefObject } from 'react';

import { useSession } from '@/hooks/queries/session/use-session-queries';
import { cn } from '@/lib/utils';

import { SideMenu } from './side-menu';

interface SideMenuFrameProps {
  title: string;
  hasSession: boolean;
  action?: ReactNode;
  contentRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

const styles = {
  main: 'flex-1 bg-bg-page pt-6 md:px-10 md:pt-22 md:pb-50',
  container: 'mx-auto w-full md:flex md:items-start md:gap-8 lg:gap-12',
  containerWithMenu: 'md:max-w-360',
  containerWithoutMenu: 'md:max-w-288',
  content: 'flex min-w-0 flex-1 flex-col outline-none md:gap-6',
  head: 'flex items-center justify-between gap-4 max-md:px-5',
  title: 'text-heading-24-bold text-text-primary md:text-heading-28-bold',
  titleWithoutAction: 'max-md:px-5',
} as const;

// 768 미만의 좌우 여백은 제목에만 둔다. 본문에는 화면 끝까지 닿는 상자와 선이 있어 여백을 본문이 정한다
export function SideMenuFrame({ title, hasSession, action, contentRef, children }: SideMenuFrameProps) {
  // 헤더는 받아 둔 세션만 읽으므로, 보호 화면이 아닌 곳에서는 여기서 받아야 로그인한 모습이 된다
  useSession({ enabled: hasSession });

  return (
    <main className={styles.main}>
      <div className={cn(styles.container, hasSession ? styles.containerWithMenu : styles.containerWithoutMenu)}>
        {hasSession && <SideMenu />}
        <div ref={contentRef} tabIndex={contentRef && -1} className={styles.content}>
          {action === undefined ? (
            <h1 className={cn(styles.title, styles.titleWithoutAction)}>{title}</h1>
          ) : (
            <div className={styles.head}>
              <h1 className={styles.title}>{title}</h1>
              {action}
            </div>
          )}
          {children}
        </div>
      </div>
    </main>
  );
}
