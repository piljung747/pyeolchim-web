import type { SVGProps } from 'react';

const CHEVRON_DOWN_ICON_VARIANT = {
  default: { strokeWidth: '1.33333' },
  select: { strokeWidth: '1.5' },
} as const;

type ChevronDownIconVariant = keyof typeof CHEVRON_DOWN_ICON_VARIANT;

export function ChevronDownIcon({
  variant = 'default',
  ...props
}: SVGProps<SVGSVGElement> & { variant?: ChevronDownIconVariant }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4 6L8 10L12 6"
        stroke="currentColor"
        strokeWidth={CHEVRON_DOWN_ICON_VARIANT[variant].strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
