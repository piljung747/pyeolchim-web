import type { ReactNode } from 'react';

import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { cn } from '@/lib/utils';

// 768 미만의 머리 배치다. inline 은 배지 옆에 제목과 정보를 쌓고, badgeTop 은 배지와 정보를 첫 줄에, 제목을 둘째 줄에 둔다
type ExpandableRowVariant = 'inline' | 'badgeTop';

interface ExpandableRowProps {
  toggleId: string;
  contentId: string;
  variant?: ExpandableRowVariant;
  badge?: ReactNode;
  title: string;
  titleClassName?: string;
  infoText: string;
  isExpanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}

const styles = {
  toggle:
    'flex w-full items-center gap-2.5 px-6 py-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset max-md:px-0 max-md:py-4',
  toggleExpanded: 'pb-3 max-md:pb-3',
  textGroup: 'flex min-w-0 flex-1 items-center gap-2.5',
  title: 'min-w-0 flex-1 text-label-16-semibold wrap-anywhere text-text-primary max-md:text-label-15-semibold',
  meta: 'shrink-0 text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  chevron: 'shrink-0 text-icon-secondary',
  chevronExpanded: 'rotate-180',
  content: 'flex flex-col gap-3 px-6 pb-5 max-md:px-0 max-md:pb-4',
} as const;

const variantStyles = {
  inline: {
    toggle: 'max-md:gap-3',
    textGroup: 'max-md:flex-col max-md:items-start max-md:gap-0.5',
    title: 'max-md:flex-none',
    meta: '',
  },
  badgeTop: {
    toggle:
      'max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:gap-x-2 max-md:gap-y-0 max-md:*:data-[slot=badge]:h-5 max-md:*:data-[slot=badge]:px-2 max-md:*:data-[slot=badge]:py-0 max-md:*:data-[slot=badge]:text-caption-12-semibold',
    textGroup: 'max-md:contents',
    title: 'max-md:order-last max-md:col-span-3 max-md:pt-1.5',
    meta: 'max-md:justify-self-end max-md:text-right',
  },
} as const satisfies Record<ExpandableRowVariant, Record<string, string>>;

export function ExpandableRow({
  toggleId,
  contentId,
  variant = 'inline',
  badge,
  title,
  titleClassName,
  infoText,
  isExpanded,
  onToggle,
  children,
}: ExpandableRowProps) {
  const variantStyle = variantStyles[variant];

  return (
    <>
      <button
        id={toggleId}
        type="button"
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? contentId : undefined}
        className={cn(styles.toggle, variantStyle.toggle, isExpanded && styles.toggleExpanded)}
        onClick={onToggle}
      >
        {badge}
        <span className={cn(styles.textGroup, variantStyle.textGroup)}>
          <span className={cn(styles.title, variantStyle.title, titleClassName)}>{title}</span>
          <span className={cn(styles.meta, variantStyle.meta)}>{infoText}</span>
        </span>
        <ChevronDownIcon
          variant="removedMemberSection"
          className={cn(styles.chevron, isExpanded && styles.chevronExpanded)}
        />
      </button>
      {isExpanded && (
        <div id={contentId} className={styles.content}>
          {children}
        </div>
      )}
    </>
  );
}
