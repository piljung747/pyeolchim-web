import { cn } from '@/lib/utils';

import { TEAM_TEXT } from '../constants';

const styles = {
  root: 'relative flex h-51.75 w-full max-w-83.75 items-start justify-center lg:h-50 lg:max-w-225 lg:justify-start lg:pt-2.5 lg:pl-37.5',
  name: 'text-special-70-extrabold-170 whitespace-nowrap text-text-primary lg:text-special-140-extrabold-170',
  badge:
    'absolute rounded-full border-2 border-text-primary px-4 py-2 text-label-16-bold whitespace-nowrap shadow-[3px_3px_0_var(--text-primary)]',
  funny: '-top-1.25 -right-2 lg:-top-2.75 lg:right-26.25 -rotate-10 bg-bg-accent-subtle text-text-accent',
  member: 'top-34.25 left-1 lg:top-39.5 lg:left-13.5 rotate-8 bg-bg-brand-subtle text-text-brand',
  coffee: 'top-30.75 right-5.5 lg:top-44 lg:right-34 -rotate-6 bg-bg-page text-text-primary',
} as const;

export function TeamTitle() {
  return (
    <div className={styles.root}>
      <h1 className={styles.name}>{TEAM_TEXT.NAME}</h1>
      <span aria-hidden="true" className={cn(styles.badge, styles.funny)}>
        {TEAM_TEXT.BADGE_FUNNY}
      </span>
      <span aria-hidden="true" className={cn(styles.badge, styles.member)}>
        {TEAM_TEXT.BADGE_MEMBER}
      </span>
      <span aria-hidden="true" className={cn(styles.badge, styles.coffee)}>
        {TEAM_TEXT.BADGE_COFFEE}
      </span>
    </div>
  );
}
