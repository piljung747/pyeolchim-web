import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

const styles = {
  root: 'relative flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-5 text-label-16-semibold outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 disabled:cursor-default',
} as const;

// 바탕·글자 색은 제공자 공식 가이드 그대로라 바꾸지 않는다
const SOCIAL_BUTTON_VARIANT = {
  kakao: 'bg-social-kakao-container text-social-kakao-label',
  naver: 'bg-social-naver-container text-social-naver-label',
  google: 'border border-social-google-border bg-social-google-container text-social-google-label',
} as const;

export type SocialButtonVariant = keyof typeof SOCIAL_BUTTON_VARIANT;

export function SocialButton({
  variant,
  className,
  ...props
}: Omit<ComponentProps<'button'>, 'type'> & { variant: SocialButtonVariant }) {
  return <button type="button" className={cn(styles.root, SOCIAL_BUTTON_VARIANT[variant], className)} {...props} />;
}
