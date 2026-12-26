import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface SettingSectionRowProps {
  title: string;
  titleId?: string;
  description?: ReactNode;
  descriptionId?: string;
  className?: string;
  children?: ReactNode;
}

const styles = {
  root: 'flex items-center gap-4 py-3.5',
  text: 'flex min-w-0 flex-1 flex-col gap-0.5 break-keep wrap-break-word',
  title: 'text-label-15-semibold text-text-primary',
  description: 'text-label-13-regular text-text-tertiary',
} as const;

export function SettingSectionRow({
  title,
  titleId,
  description,
  descriptionId,
  className,
  children,
}: SettingSectionRowProps) {
  return (
    <div className={cn(styles.root, className)}>
      <div className={styles.text}>
        <p id={titleId} className={styles.title}>
          {title}
        </p>
        {description !== undefined && (
          <p id={descriptionId} className={styles.description}>
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
