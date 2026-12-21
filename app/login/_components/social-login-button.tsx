import type { ReactNode } from 'react';

import { GoogleSymbolIcon } from '@/components/common/icons/google-symbol-icon';
import { KakaoSymbolIcon } from '@/components/common/icons/kakao-symbol-icon';
import { NaverSymbolIcon } from '@/components/common/icons/naver-symbol-icon';
import { SocialButton, type SocialButtonVariant } from '@/components/common/social-button/social-button';
import type { SocialProvider } from '@/services/auth';

import { LOGIN_TEXT } from '../constants';
import type { SocialLoginButtonProps } from '../types';

const styles = {
  hiddenContent: 'inline-flex items-center gap-2 opacity-0',
  spinner: 'absolute size-4 animate-spin rounded-full border-2 border-current border-t-transparent',
};

const SOCIAL_LOGIN_BUTTON_VARIANT: Readonly<
  Record<SocialProvider, { icon: ReactNode; label: string; variant: SocialButtonVariant }>
> = {
  KAKAO: { icon: <KakaoSymbolIcon />, label: LOGIN_TEXT.KAKAO_LOGIN, variant: 'kakao' },
  NAVER: { icon: <NaverSymbolIcon />, label: LOGIN_TEXT.NAVER_LOGIN, variant: 'naver' },
  GOOGLE: { icon: <GoogleSymbolIcon />, label: LOGIN_TEXT.GOOGLE_LOGIN, variant: 'google' },
};

// 제공자 가이드가 바탕색을 바꾸지 못하게 해서 처리 중에도 모양은 그대로 두고 글자 자리에만 회전 표시를 겹친다
export function SocialLoginButton({ provider, isPending, disabled, className, onClick }: SocialLoginButtonProps) {
  const { icon, label, variant } = SOCIAL_LOGIN_BUTTON_VARIANT[provider];
  return (
    <SocialButton
      variant={variant}
      className={className}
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
    </SocialButton>
  );
}
