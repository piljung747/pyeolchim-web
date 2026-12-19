import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

const APP_HEADER_TEXT = {
  LOGO: '펼침',
  LOGIN: '로그인',
  SIGNUP: '회원가입',
  LOGOUT: '로그아웃',
} as const;

export interface AppHeaderProps {
  nickname?: string;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

const styles = {
  root: 'flex h-18 shrink-0 items-center justify-between border-b border-secondary bg-background px-5 sm:px-10',
  logo: 'flex h-7 w-24 items-center justify-center rounded-sm bg-secondary text-xs leading-[1.5] font-bold text-muted-foreground',
  actions: 'flex items-center gap-5',
  textLink: 'text-[15px] leading-[1.5] font-medium text-foreground',
};

// 세 목적지는 middleware 가 세션 마커 유무로 다른 곳에 보낸다. 미리 받은 리다이렉트가 라우터 캐시에 남으면
// 로그인·로그아웃 뒤 이동이 그 리다이렉트를 서버에 묻지 않고 재사용하므로 미리 받지 않는다.
// 비로그인 로고는 클릭한 소프트 이동이 받은 '/ → /login' 리다이렉트도 캐시에 남아 로그인 뒤 홈 이동을 되돌리므로 문서 이동으로 보낸다
export function AppHeader({ nickname, onLogout, isLoggingOut = false }: AppHeaderProps) {
  return (
    <header className={styles.root}>
      {nickname === undefined ? (
        <a href={ROUTES.HOME} className={styles.logo}>
          {APP_HEADER_TEXT.LOGO}
        </a>
      ) : (
        <Link href={ROUTES.HOME} prefetch={false} className={styles.logo}>
          {APP_HEADER_TEXT.LOGO}
        </Link>
      )}
      <div className={styles.actions}>
        {nickname === undefined ? (
          <>
            <Link href={ROUTES.LOGIN} prefetch={false} className={styles.textLink}>
              {APP_HEADER_TEXT.LOGIN}
            </Link>
            <Button asChild>
              <Link href={ROUTES.SIGNUP} prefetch={false}>
                {APP_HEADER_TEXT.SIGNUP}
              </Link>
            </Button>
          </>
        ) : (
          <>
            <span className={styles.textLink}>{nickname}</span>
            <Button variant="outline" onClick={onLogout} disabled={isLoggingOut}>
              {APP_HEADER_TEXT.LOGOUT}
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
