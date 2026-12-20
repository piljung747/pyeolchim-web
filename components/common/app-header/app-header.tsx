'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { DisabledLink } from '@/components/common/disabled-link/disabled-link';
import { BellIcon } from '@/components/common/icons/bell-icon';
import { LogoWordmarkIcon } from '@/components/common/icons/logo-wordmark-icon';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { isProtectedRoute, useEndSession } from '@/features/auth';
import { useLogout } from '@/hooks/queries/auth/use-auth-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { isUnauthorizedError } from '@/services/auth';

import { ProfileMenu } from './profile-menu';

const APP_HEADER_TEXT = {
  LOGO: '펼침',
  HOME: '홈',
  SEARCH: '찾기',
  CLUB: '모임',
  MY_RECORD: '내 기록',
  NOTIFICATION: '알림',
  LOGIN: '로그인',
} as const;

const styles = {
  root: 'h-18 border-b border-border-default bg-bg-page',
  inner: 'mx-auto flex h-full w-full max-w-360 items-center justify-between',
  left: 'flex h-full items-center gap-7.5',
  logo: 'flex items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  nav: 'flex h-full items-center gap-4',
  menuItem: 'flex h-full items-start px-4 pt-6 text-label-16-medium text-text-secondary',
  guestRight: 'flex items-center gap-4',
  loginLink: 'text-label-15-medium text-text-primary',
  memberRight: 'flex items-center gap-5',
  bell: 'flex cursor-default items-center text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
};

// middleware 가 마커 유무로 보내는 곳이 갈리는 목적지는 받은 리다이렉트가 라우터 캐시에 남지 않게 미리 받지 않고, 비로그인 로고는 문서 이동으로 보낸다
export function AppHeader() {
  const pathname = usePathname();
  // 세션 조회는 보호 화면의 세션 게이트만 실행한다 — 공개 화면에서 401 을 만들지 않으려고 헤더는 캐시만 읽는다
  const session = useSession({ enabled: false });
  const endSession = useEndSession();
  const logoutMutation = useLogout();
  const { showToast } = useToast();
  const nickname = session.data?.nickname;
  const isSessionLoading = nickname === undefined && isProtectedRoute(pathname);

  const handleLogout = () =>
    logoutMutation.mutate(undefined, {
      onSuccess: endSession,
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
    });

  const logo = <LogoWordmarkIcon role="img" aria-label={APP_HEADER_TEXT.LOGO} />;

  return (
    <header className={styles.root}>
      <div className={styles.inner}>
        <div className={styles.left}>
          {nickname === undefined ? (
            <a href={ROUTES.HOME} className={styles.logo}>
              {logo}
            </a>
          ) : (
            <Link href={ROUTES.HOME} prefetch={false} className={styles.logo}>
              {logo}
            </Link>
          )}
          {!isSessionLoading && (
            <nav className={styles.nav}>
              {nickname !== undefined && <DisabledLink className={styles.menuItem}>{APP_HEADER_TEXT.HOME}</DisabledLink>}
              <DisabledLink className={styles.menuItem}>{APP_HEADER_TEXT.SEARCH}</DisabledLink>
              {nickname !== undefined && (
                <>
                  <DisabledLink className={styles.menuItem}>{APP_HEADER_TEXT.CLUB}</DisabledLink>
                  <DisabledLink className={styles.menuItem}>{APP_HEADER_TEXT.MY_RECORD}</DisabledLink>
                </>
              )}
            </nav>
          )}
        </div>
        {nickname !== undefined ? (
          <div className={styles.memberRight}>
            <button type="button" aria-disabled="true" aria-label={APP_HEADER_TEXT.NOTIFICATION} className={styles.bell}>
              <BellIcon />
            </button>
            <ProfileMenu nickname={nickname} isLoggingOut={logoutMutation.isPending} onLogout={handleLogout} />
          </div>
        ) : (
          !isSessionLoading && (
            <div className={styles.guestRight}>
              <Link href={ROUTES.LOGIN} prefetch={false} className={styles.loginLink}>
                {APP_HEADER_TEXT.LOGIN}
              </Link>
            </div>
          )
        )}
      </div>
    </header>
  );
}
