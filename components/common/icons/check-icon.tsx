import type { SVGProps } from 'react';

// 같은 체크 모양을 쓰는 자리마다 Figma 에셋의 크기·선 굵기가 달라 에셋 경로를 그대로 고른다
const CHECK_ICON_VARIANT = {
  default: { size: 14, d: 'M2 7.18421L5.21429 10.5L12 3.5', strokeWidth: '2' },
  chip: { size: 16, d: 'M3.33333 8.33333L6.33333 11.3333L12.6667 5', strokeWidth: '1.73333' },
  imageOption: { size: 14, d: 'M3 7.2L5.6 9.8L11 4.4', strokeWidth: '1.8' },
  success: { size: 16, d: 'M3.5 8.5L6.5 11.5L12.5 4.5', strokeWidth: '1.5' },
  voteRow: { size: 18, d: 'M4 9.5L7.2 12.5L14 5.5', strokeWidth: '1.8' },
} as const;

type CheckIconVariant = keyof typeof CHECK_ICON_VARIANT;

export function CheckIcon({ variant = 'default', ...props }: SVGProps<SVGSVGElement> & { variant?: CheckIconVariant }) {
  const { size, d, strokeWidth } = CHECK_ICON_VARIANT[variant];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true" {...props}>
      <path d={d} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
