'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

type SectionSkeletonVariant = 'list' | 'card';

interface SectionSkeletonProps {
  variant: SectionSkeletonVariant;
  count?: number;
  itemListClassName?: string;
}

const SLOW_DURATION_MS = 3_000;

const DEFAULT_COUNT: Readonly<Record<SectionSkeletonVariant, number>> = {
  list: 3,
  card: 1,
};

const SECTION_SKELETON_TEXT = {
  LABEL: '불러오는 중',
  SLOW: '불러오는 중이에요',
} as const;

const styles = {
  root: 'flex w-full flex-col gap-4',
  list: 'flex flex-col',
  cardList: 'flex flex-col gap-4',
  listRow: 'flex h-24 items-center gap-5 border-b border-border-default px-1',
  card: 'flex items-center gap-5 rounded-lg border border-border-default p-5',
  listImage: 'size-14 shrink-0 rounded-md bg-bg-muted',
  cardImage: 'h-35 w-24 shrink-0 rounded-sm bg-bg-muted',
  barGroup: 'flex min-w-0 flex-1 flex-col gap-2',
  shortBar: 'h-4 w-1/3 rounded-sm bg-bg-muted',
  longBar: 'h-5 w-2/3 rounded-sm bg-bg-muted',
  slow: 'text-center text-label-14-regular text-text-tertiary',
} as const;

const barGroup = (
  <div className={styles.barGroup}>
    <div className={styles.shortBar} />
    <div className={styles.longBar} />
  </div>
);

export function SectionSkeleton({ variant, count = DEFAULT_COUNT[variant], itemListClassName }: SectionSkeletonProps) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timerId = window.setTimeout(() => setIsSlow(true), SLOW_DURATION_MS);
    return () => window.clearTimeout(timerId);
  }, []);

  const indexList = Array.from({ length: count }, (_, index) => index);

  return (
    <div role="status" aria-label={SECTION_SKELETON_TEXT.LABEL} className={styles.root}>
      {variant === 'list' ? (
        <div aria-hidden="true" className={cn(styles.list, itemListClassName)}>
          {indexList.map((index) => (
            <div key={index} className={styles.listRow}>
              <div className={styles.listImage} />
              {barGroup}
            </div>
          ))}
        </div>
      ) : (
        <div aria-hidden="true" className={cn(styles.cardList, itemListClassName)}>
          {indexList.map((index) => (
            <div key={index} className={styles.card}>
              <div className={styles.cardImage} />
              {barGroup}
            </div>
          ))}
        </div>
      )}
      {isSlow && <p className={styles.slow}>{SECTION_SKELETON_TEXT.SLOW}</p>}
    </div>
  );
}
