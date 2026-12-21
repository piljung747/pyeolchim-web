import type { SVGProps } from 'react';

// 같은 X 모양을 쓰는 자리마다 Figma 에셋의 선 굵기가 달라 갈래로 고른다
const X_MARK_ICON_VARIANT = {
  default: { strokeWidth: '1.6' },
  inviteShareDialog: { strokeWidth: '1.5' },
} as const;

type XMarkIconVariant = keyof typeof X_MARK_ICON_VARIANT;

export function XMarkIcon({ variant = 'default', ...props }: SVGProps<SVGSVGElement> & { variant?: XMarkIconVariant }) {
  const { strokeWidth } = X_MARK_ICON_VARIANT[variant];
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}
