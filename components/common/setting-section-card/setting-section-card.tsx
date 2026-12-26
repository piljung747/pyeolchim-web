import { useId, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface SettingSectionCardProps {
  title: string;
  titleId?: string;
  isDanger?: boolean;
  className?: string;
  children: ReactNode;
}

const styles = {
  root: 'flex flex-col gap-4 rounded-lg border border-border-default bg-bg-page p-5 md:p-6',
  title: 'text-label-18-bold text-text-primary',
  dangerTitle: 'text-text-danger',
} as const;

export function SettingSectionCard({ title, titleId, isDanger = false, className, children }: SettingSectionCardProps) {
  const generatedTitleId = useId();
  const headingId = titleId ?? generatedTitleId;

  return (
    <section aria-labelledby={headingId} className={cn(styles.root, className)}>
      <h2 id={headingId} className={cn(styles.title, isDanger && styles.dangerTitle)}>
        {title}
      </h2>
      {children}
    </section>
  );
}
