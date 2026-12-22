'use client';

import { useEffect, useState } from 'react';

type SectionSkeletonVariant = 'list' | 'card';

interface SectionSkeletonProps {
  variant: SectionSkeletonVariant;
}

const SLOW_DURATION_MS = 3_000;

const LIST_ROW_INDEX_LIST = [0, 1, 2] as const;

const SECTION_SKELETON_TEXT = {
  LABEL: '불러오는 중',
  SLOW: '불러오는 중이에요',
} as const;

const styles = {
  root: 'flex w-full flex-col gap-4',
  list: 'flex flex-col',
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

export function SectionSkeleton({ variant }: SectionSkeletonProps) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timerId = window.setTimeout(() => setIsSlow(true), SLOW_DURATION_MS);
    return () => window.clearTimeout(timerId);
  }, []);

  return (
    <div role="status" aria-label={SECTION_SKELETON_TEXT.LABEL} className={styles.root}>
      {variant === 'list' ? (
        <div aria-hidden="true" className={styles.list}>
          {LIST_ROW_INDEX_LIST.map((index) => (
            <div key={index} className={styles.listRow}>
              <div className={styles.listImage} />
              {barGroup}
            </div>
          ))}
        </div>
      ) : (
        <div aria-hidden="true" className={styles.card}>
          <div className={styles.cardImage} />
          {barGroup}
        </div>
      )}
      {isSlow && <p className={styles.slow}>{SECTION_SKELETON_TEXT.SLOW}</p>}
    </div>
  );
}
