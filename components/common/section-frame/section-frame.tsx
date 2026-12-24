import { useId, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface SectionFrameProps {
  title: string;
  titleId?: string;
  titleSideText?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

const styles = {
  root: 'flex flex-col gap-4',
  head: 'flex items-center justify-between gap-4',
  title: 'text-heading-24-bold text-text-primary',
  titleGroup: 'flex min-w-0 flex-1 items-center gap-2 max-md:gap-1.5',
  titleSideText: 'min-w-0 text-label-14-regular wrap-anywhere text-text-tertiary',
} as const;

export function SectionFrame({ title, titleId, titleSideText, action, className, children }: SectionFrameProps) {
  const generatedTitleId = useId();
  const headingId = titleId ?? generatedTitleId;
  const heading = (
    <h2 id={headingId} className={cn(styles.title, titleSideText !== undefined && 'shrink-0')}>
      {title}
    </h2>
  );

  return (
    <section aria-labelledby={headingId} className={cn(styles.root, className)}>
      <div className={styles.head}>
        {titleSideText === undefined ? (
          heading
        ) : (
          <div className={styles.titleGroup}>
            {heading}
            <p className={styles.titleSideText}>{titleSideText}</p>
          </div>
        )}
        {action}
      </div>
      {children}
    </section>
  );
}
