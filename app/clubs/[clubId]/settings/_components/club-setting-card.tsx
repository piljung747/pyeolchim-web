import { useId } from 'react';

import { cn } from '@/lib/utils';

import type { ClubSettingCardProps } from '../types';

const styles = {
  root: 'flex flex-col gap-4 rounded-lg border border-border-default bg-bg-page p-5 md:p-6',
  title: 'text-label-18-bold text-text-primary',
  dangerTitle: 'text-text-danger',
} as const;

export function ClubSettingCard({ title, titleId, isDanger = false, children }: ClubSettingCardProps) {
  const generatedTitleId = useId();
  const headingId = titleId ?? generatedTitleId;

  return (
    <section aria-labelledby={headingId} className={styles.root}>
      <h2 id={headingId} className={cn(styles.title, isDanger && styles.dangerTitle)}>
        {title}
      </h2>
      {children}
    </section>
  );
}
