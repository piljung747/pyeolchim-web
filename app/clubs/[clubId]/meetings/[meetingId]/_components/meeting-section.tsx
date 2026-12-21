import { cn } from '@/lib/utils';

import type { MeetingSectionProps } from '../types';

const styles = {
  root: 'flex flex-col gap-4',
  head: 'flex items-center justify-between gap-4',
  title: 'text-heading-24-bold text-text-primary',
} as const;

export function MeetingSection({ title, titleId, action, className, children }: MeetingSectionProps) {
  return (
    <section aria-labelledby={titleId} className={cn(styles.root, className)}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
