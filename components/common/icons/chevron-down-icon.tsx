import type { SVGProps } from 'react';

const CHEVRON_DOWN_ICON_VARIANT = {
  default: { size: 16, path: 'M4 6L8 10L12 6', strokeWidth: '1.33333' },
  select: { size: 16, path: 'M4 6L8 10L12 6', strokeWidth: '1.5' },
  faq: { size: 24, path: 'M5 11L12 17L19 11', strokeWidth: '1.5' },
  removedMemberSection: { size: 20, path: 'M5 8L10 13L15 8', strokeWidth: '1.6' },
} as const;

type ChevronDownIconVariant = keyof typeof CHEVRON_DOWN_ICON_VARIANT;

export function ChevronDownIcon({
  variant = 'default',
  ...props
}: SVGProps<SVGSVGElement> & { variant?: ChevronDownIconVariant }) {
  const { size, path, strokeWidth } = CHEVRON_DOWN_ICON_VARIANT[variant];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden="true" {...props}>
      <path d={path} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
