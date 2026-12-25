'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { BellIcon } from '@/components/common/icons/bell-icon';
import { LogoWordmarkIcon } from '@/components/common/icons/logo-wordmark-icon';
import { MenuBookIcon } from '@/components/common/icons/menu-book-icon';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTE_PREFIX, ROUTES } from '@/constants/routes';
import { isProtectedRoute, useEndSession } from '@/features/auth';
import { useLogout } from '@/hooks/queries/auth/use-auth-queries';
import { useChatUnreadCounts, useRefetchChatUnreadCounts } from '@/hooks/queries/chat/use-chat-queries';
import { useNotificationUnreadCount } from '@/hooks/queries/notification/use-notification-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { cn } from '@/lib/utils';
import { isUnauthorizedError } from '@/services/auth';
import { toChatUnreadCountText } from '@/services/chat';

import { ProfileMenu } from './profile-menu';

const APP_HEADER_TEXT = {
  LOGO: '펼침',
  HOME: '홈',
  SEARCH: '찾기',
  CLUB: '모임',
  CLUB_WITH_CHAT_UNREAD_COUNT: (chatUnreadCountText: string) => `모임, ${chatUnreadCountText}`,
  MY_RECORD: '내 기록',
  NOTIFICATION: '알림',
  NOTIFICATION_WITH_UNREAD_COUNT: (unreadCount: number) => `알림, 안 읽은 알림 ${unreadCount}개`,
  MENU: '메뉴',
  LOGIN: '로그인',
} as const;

// 종·메뉴는 그림 24 를 그대로 두고 누르는 영역만 세로 44, 가로는 두 아이콘의 피치 36 의 절반씩까지 넓힌다
// 768 미만은 모바일 헤더다. 서버 HTML 과 첫 렌더가 같도록 화면 폭을 JS 로 재지 않고 CSS 중단점으로만 가른다
const styles = {
  root: 'h-14.25 border-b border-border-default bg-bg-page md:h-18',
  inner: 'mx-auto flex h-full w-full items-center gap-3 px-5 md:max-w-380 md:justify-between md:gap-0 md:px-10',
  left: 'flex h-full flex-1 items-center gap-7.5 md:flex-none',
  logo: 'flex items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  nav: 'hidden h-full items-center gap-4 md:flex',
  menuItem: 'relative flex h-full items-start px-4 pt-6 text-label-16-medium text-text-secondary',
  activeMenuItem:
    'text-label-16-bold text-text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-icon-primary',
  // 메뉴의 오른쪽 여백 16 안에서 글자 끝과 1 을 띄운다. 고르면 글자가 굵어져 폭이 바뀌므로 오른쪽에서 잰다
  chatUnreadDot: 'absolute top-6 right-2 size-1.75 rounded-full bg-accent-point',
  guestRight: 'flex items-center gap-4',
  loginLink: 'text-label-15-medium text-text-primary',
  memberRight: 'flex items-center gap-3 md:gap-5',
  bell: 'relative flex items-center before:absolute before:-inset-x-1.5 before:-inset-y-2.5 text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  // 점 둘레의 바탕색 띠가 종 선을 가려 점과 선 사이에 틈을 만든다. border 는 1px 로 반올림돼 1.2 를 그리지 못해 그림자로 두른다
  unreadDot:
    'absolute top-[4.4px] left-[14.9px] size-[5.2px] rounded-full bg-status-danger shadow-[0_0_0_1.2px_var(--color-bg-page)]',
  profile: 'hidden md:block',
  menu: 'relative flex cursor-default items-center before:absolute before:-inset-x-1.5 before:-inset-y-2.5 text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus md:hidden',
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
  const accountId = Number(session.data?.userId);
  const notificationUnreadCount = useNotificationUnreadCount({ enabled: nickname !== undefined });
  // 안 읽은 수를 받지 못했으면 지난 값의 점도 숨긴다
  const unreadCount = notificationUnreadCount.isError ? 0 : (notificationUnreadCount.data?.unreadCount ?? 0);
  useRefetchChatUnreadCounts({ enabled: nickname !== undefined });
  const chatRoomUnreadCountList = useChatUnreadCounts().flatMap((chatUnreadCount) => [
    chatUnreadCount.unreadCount,
    chatUnreadCount.managerChatUnreadCount ?? 0,
  ]);
  const hasUnreadChat = chatRoomUnreadCountList.some((chatRoomUnreadCount) => chatRoomUnreadCount > 0);
  const isSessionLoading = nickname === undefined && isProtectedRoute(pathname);
  const isHomeMenuActive = pathname === ROUTES.HOME;
  const isClubMenuActive = pathname.startsWith(ROUTE_PREFIX.CLUB);
  const isMyRecordMenuActive = pathname === ROUTES.MY_RECORDS || pathname.startsWith(ROUTE_PREFIX.MY_RECORDS);
  const isSearchMenuActive =
    pathname === ROUTES.CLUB_SEARCH || pathname.startsWith(ROUTE_PREFIX.CLUB_INTRODUCTION);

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
              {nickname !== undefined && (
                <Link
                  href={ROUTES.HOME}
                  prefetch={false}
                  aria-current={isHomeMenuActive ? 'page' : undefined}
                  className={cn(styles.menuItem, isHomeMenuActive && styles.activeMenuItem)}
                >
                  {APP_HEADER_TEXT.HOME}
                </Link>
              )}
              <Link
                href={ROUTES.CLUB_SEARCH}
                aria-current={isSearchMenuActive ? 'page' : undefined}
                className={cn(styles.menuItem, isSearchMenuActive && styles.activeMenuItem)}
              >
                {APP_HEADER_TEXT.SEARCH}
              </Link>
              {nickname !== undefined && (
                <>
                  <Link
                    href={ROUTES.MY_CLUBS}
                    prefetch={false}
                    aria-current={isClubMenuActive ? 'page' : undefined}
                    aria-label={
                      hasUnreadChat
                        ? APP_HEADER_TEXT.CLUB_WITH_CHAT_UNREAD_COUNT(toChatUnreadCountText(chatRoomUnreadCountList))
                        : undefined
                    }
                    className={cn(styles.menuItem, isClubMenuActive && styles.activeMenuItem)}
                  >
                    {APP_HEADER_TEXT.CLUB}
                    {hasUnreadChat && <span aria-hidden="true" className={styles.chatUnreadDot} />}
                  </Link>
                  <Link
                    href={ROUTES.MY_RECORDS}
                    prefetch={false}
                    aria-current={isMyRecordMenuActive ? 'page' : undefined}
                    className={cn(styles.menuItem, isMyRecordMenuActive && styles.activeMenuItem)}
                  >
                    {APP_HEADER_TEXT.MY_RECORD}
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>
        {nickname !== undefined ? (
          <div className={styles.memberRight}>
            <Link
              href={ROUTES.NOTIFICATIONS}
              prefetch={false}
              aria-label={
                unreadCount > 0
                  ? APP_HEADER_TEXT.NOTIFICATION_WITH_UNREAD_COUNT(unreadCount)
                  : APP_HEADER_TEXT.NOTIFICATION
              }
              className={styles.bell}
            >
              <BellIcon />
              {unreadCount > 0 && <span aria-hidden="true" className={styles.unreadDot} />}
            </Link>
            <div className={styles.profile}>
              <ProfileMenu
                accountId={accountId}
                nickname={nickname}
                isLoggingOut={logoutMutation.isPending}
                onLogout={handleLogout}
              />
            </div>
            <button type="button" aria-disabled="true" aria-label={APP_HEADER_TEXT.MENU} className={styles.menu}>
              <MenuBookIcon />
            </button>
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
