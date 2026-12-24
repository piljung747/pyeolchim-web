'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

type SectionSkeletonVariant = 'list' | 'card' | 'photo' | 'imageOption';

interface SectionSkeletonProps {
  variant: SectionSkeletonVariant;
  count?: number;
  itemListClassName?: string;
}

const SLOW_DURATION_MS = 3_000;

const DEFAULT_COUNT: Readonly<Record<SectionSkeletonVariant, number>> = {
  list: 3,
  card: 1,
  photo: 6,
  imageOption: 6,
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
  photoToolbarBar: 'h-5.75 w-16 rounded-sm bg-bg-muted',
  photoGroupBar: 'mt-5 h-5.25 w-62.5 rounded-sm bg-bg-muted md:mt-8',
  photoList: 'relative mt-2.5 grid grid-cols-3 gap-0.5 md:mt-4 md:grid-cols-4 md:gap-4 lg:grid-cols-5 xl:grid-cols-6',
  photoCell: 'aspect-square bg-bg-muted md:rounded-md',
  imageOptionList: 'relative grid grid-cols-3 gap-2 md:gap-4',
  imageOptionCell: 'aspect-square rounded-md bg-bg-muted',
  spinnerArea: 'absolute inset-0 flex items-center justify-center',
  spinner: 'size-6 animate-spin rounded-full border-2 border-current border-t-transparent text-text-tertiary',
  slow: 'text-center text-label-14-regular text-text-tertiary',
} as const;

const barGroup = (
  <div className={styles.barGroup}>
    <div className={styles.shortBar} />
    <div className={styles.longBar} />
  </div>
);

const spinner = (
  <div className={styles.spinnerArea}>
    <span className={styles.spinner} />
  </div>
);

export function SectionSkeleton({ variant, count = DEFAULT_COUNT[variant], itemListClassName }: SectionSkeletonProps) {
  const [isSlow, setIsSlow] = useState(false);
  const isSlowTextVisible = isSlow && (variant === 'list' || variant === 'card');

  useEffect(() => {
    const timerId = window.setTimeout(() => setIsSlow(true), SLOW_DURATION_MS);
    return () => window.clearTimeout(timerId);
  }, []);

  const indexList = Array.from({ length: count }, (_, index) => index);

  const contentByVariant: Readonly<Record<SectionSkeletonVariant, () => ReactNode>> = {
    list: () => (
      <div aria-hidden="true" className={cn(styles.list, itemListClassName)}>
        {indexList.map((index) => (
          <div key={index} className={styles.listRow}>
            <div className={styles.listImage} />
            {barGroup}
          </div>
        ))}
      </div>
    ),
    card: () => (
      <div aria-hidden="true" className={cn(styles.cardList, itemListClassName)}>
        {indexList.map((index) => (
          <div key={index} className={styles.card}>
            <div className={styles.cardImage} />
            {barGroup}
          </div>
        ))}
      </div>
    ),
    photo: () => (
      <div aria-hidden="true">
        <div className={styles.photoToolbarBar} />
        <div className={styles.photoGroupBar} />
        <div className={cn(styles.photoList, itemListClassName)}>
          {indexList.map((index) => (
            <div key={index} className={styles.photoCell} />
          ))}
          {spinner}
        </div>
      </div>
    ),
    imageOption: () => (
      <div aria-hidden="true" className={cn(styles.imageOptionList, itemListClassName)}>
        {indexList.map((index) => (
          <div key={index} className={styles.imageOptionCell} />
        ))}
        {spinner}
      </div>
    ),
  };

  return (
    <div role="status" aria-label={SECTION_SKELETON_TEXT.LABEL} className={styles.root}>
      {contentByVariant[variant]()}
      {isSlowTextVisible && <p className={styles.slow}>{SECTION_SKELETON_TEXT.SLOW}</p>}
    </div>
  );
}
