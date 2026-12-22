import { useId, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface SectionFrameProps {
  title: string;
  titleId?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

const styles = {
  root: 'flex flex-col gap-4',
  head: 'flex items-center justify-between gap-4',
  title: 'text-heading-24-bold text-text-primary',
} as const;

export function SectionFrame({ title, titleId, action, className, children }: SectionFrameProps) {
  const generatedTitleId = useId();
  const headingId = titleId ?? generatedTitleId;

  return (
    <section aria-labelledby={headingId} className={cn(styles.root, className)}>
      <div className={styles.head}>
        <h2 id={headingId} className={styles.title}>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
