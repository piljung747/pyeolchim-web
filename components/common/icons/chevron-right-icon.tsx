import type { SVGProps } from 'react';

import { cn } from '@/lib/utils';

const CHEVRON_RIGHT_ICON_VARIANT = {
  default: { size: 16, path: 'M6 4L10 8L6 12', strokeWidth: '1.5', className: undefined },
  meetingRow: { size: 20, path: 'M8 5L13 10L8 15', strokeWidth: '1.6', className: 'text-icon-tertiary' },
  voteRow: { size: 18, path: 'M7 4.5L11.5 9L7 13.5', strokeWidth: '1.6', className: 'text-icon-secondary' },
  photoViewDialog: { size: 28, path: 'M11 7L18 14L11 21', strokeWidth: '2', className: undefined },
} as const;

type ChevronRightIconVariant = keyof typeof CHEVRON_RIGHT_ICON_VARIANT;

export function ChevronRightIcon({
  variant = 'default',
  className,
  ...props
}: SVGProps<SVGSVGElement> & { variant?: ChevronRightIconVariant }) {
  const { size, path, strokeWidth, className: variantClassName } = CHEVRON_RIGHT_ICON_VARIANT[variant];
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      aria-hidden="true"
      className={cn(variantClassName, className)}
      {...props}
    >
      <path d={path} stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
