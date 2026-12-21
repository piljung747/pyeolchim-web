import { cn } from '@/lib/utils';

import type { MeetingSectionProps } from '../types';

const styles = {
  root: 'flex flex-col gap-4',
  title: 'text-heading-24-bold text-text-primary',
} as const;

export function MeetingSection({ title, className, children }: MeetingSectionProps) {
  return (
    <section className={cn(styles.root, className)}>
      <h2 className={styles.title}>{title}</h2>
      {children}
    </section>
  );
}
