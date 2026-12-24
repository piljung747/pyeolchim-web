import Image from 'next/image';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';
import { EMPTY_BOOK_IMAGE_SRC } from '@/services/club';

interface SectionEmptyProps {
  title: string;
  description?: string;
  action?: ReactNode;
  variant?: SectionEmptyVariant;
  className?: string;
}

const SECTION_EMPTY_VARIANT = {
  default: {
    root: 'px-6 pt-5 pb-10',
    title: 'mt-1.5 text-label-16-semibold text-text-secondary',
    description: 'mt-2.25 text-label-14-regular text-text-tertiary',
    action: 'mt-6',
  },
  large: {
    root: 'bg-bg-surface px-6 py-24',
    title: 'mt-7 text-label-18-bold text-text-primary',
    description: 'mt-3 text-body-14-regular text-text-secondary',
    action: 'mt-8',
  },
} as const;

type SectionEmptyVariant = keyof typeof SECTION_EMPTY_VARIANT;

const styles = {
  root: 'flex flex-col items-center rounded-lg border border-border-default text-center',
  text: 'break-keep',
} as const;

export function SectionEmpty({ title, description, action, variant = 'default', className }: SectionEmptyProps) {
  const variantStyles = SECTION_EMPTY_VARIANT[variant];
  return (
    <div className={cn(styles.root, variantStyles.root, className)}>
      <Image src={EMPTY_BOOK_IMAGE_SRC} alt="" width={56} height={56} unoptimized />
      <p className={cn(styles.text, variantStyles.title)}>{title}</p>
      {description !== undefined && <p className={cn(styles.text, variantStyles.description)}>{description}</p>}
      {action !== undefined && <div className={variantStyles.action}>{action}</div>}
    </div>
  );
}
