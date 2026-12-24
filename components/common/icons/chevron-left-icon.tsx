import type { SVGProps } from 'react';

const CHEVRON_LEFT_ICON_VARIANT = {
  default: { size: 24, path: 'M14.5 6L8.5 12L14.5 18', strokeWidth: '2' },
  pagination: { size: 16, path: 'M10 4L6 8L10 12', strokeWidth: '1.5' },
  recordContent: { size: 16, path: 'M10 3L5 8L10 13', strokeWidth: '1.6' },
  voteContent: { size: 20, path: 'M12.5 15L7.5 10L12.5 5', strokeWidth: '1.6' },
  photoViewDialog: { size: 28, path: 'M17 7L10 14L17 21', strokeWidth: '2' },
} as const;

type ChevronLeftIconVariant = keyof typeof CHEVRON_LEFT_ICON_VARIANT;

export function ChevronLeftIcon({
  variant = 'default',
  ...props
}: SVGProps<SVGSVGElement> & { variant?: ChevronLeftIconVariant }) {
  const { size, path, strokeWidth } = CHEVRON_LEFT_ICON_VARIANT[variant];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true" {...props}>
      <path d={path} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
