import type { ReactNode } from 'react';

import { GoogleSymbolIcon } from '@/components/common/icons/google-symbol-icon';
import { KakaoSymbolIcon } from '@/components/common/icons/kakao-symbol-icon';
import { NaverSymbolIcon } from '@/components/common/icons/naver-symbol-icon';
import { cn } from '@/lib/utils';
import type { SocialProvider } from '@/services/auth';

import { LOGIN_TEXT } from '../constants';
import type { SocialLoginButtonProps } from '../types';

const styles = {
  root: 'relative flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-5 text-label-16-semibold outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 disabled:cursor-default',
  hiddenContent: 'inline-flex items-center gap-2 opacity-0',
  spinner: 'absolute size-4 animate-spin rounded-full border-2 border-current border-t-transparent',
  kakao: 'bg-social-kakao-container text-social-kakao-label',
  naver: 'bg-social-naver-container text-social-naver-label',
  google: 'border border-social-google-border bg-social-google-container text-social-google-label',
};

const SOCIAL_LOGIN_BUTTON_VARIANT: Readonly<Record<SocialProvider, { icon: ReactNode; label: string; className: string }>> = {
  KAKAO: { icon: <KakaoSymbolIcon />, label: LOGIN_TEXT.KAKAO_LOGIN, className: styles.kakao },
  NAVER: { icon: <NaverSymbolIcon />, label: LOGIN_TEXT.NAVER_LOGIN, className: styles.naver },
  GOOGLE: { icon: <GoogleSymbolIcon />, label: LOGIN_TEXT.GOOGLE_LOGIN, className: styles.google },
};

// 제공자 가이드가 바탕색을 바꾸지 못하게 해서 처리 중에도 모양은 그대로 두고 글자 자리에만 회전 표시를 겹친다
export function SocialLoginButton({ provider, isPending, disabled, className, onClick }: SocialLoginButtonProps) {
  const { icon, label, className: providerClassName } = SOCIAL_LOGIN_BUTTON_VARIANT[provider];
  return (
    <button
      type="button"
      className={cn(styles.root, providerClassName, className)}
      disabled={disabled || isPending}
      aria-busy={isPending || undefined}
      onClick={() => onClick(provider)}
    >
      {isPending ? (
        <>
          <span className={styles.hiddenContent}>
            {icon}
            {label}
          </span>
          <span className={styles.spinner} aria-hidden="true" />
        </>
      ) : (
        <>
          {icon}
          {label}
        </>
      )}
    </button>
  );
}
