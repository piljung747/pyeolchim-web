import { cn } from '@/lib/utils';

import type { CountBoxProps } from '../types';

const COUNT_BOX_VARIANT = {
  myRecords: { root: 'max-md:px-3.5', count: 'max-md:text-heading-22-bold' },
  readingStatistics: { root: 'max-md:px-4', count: 'max-md:text-heading-24-bold' },
} as const satisfies Record<CountBoxProps['variant'], { root: string; count: string }>;

const styles = {
  root: 'flex min-w-0 flex-col gap-1 rounded-lg bg-bg-subtle px-6 py-5 max-md:gap-0.5 max-md:py-3.5',
  label: 'text-label-14-medium text-text-secondary max-md:text-caption-12-medium',
  count: 'text-heading-32-bold wrap-anywhere text-text-primary',
  unit: 'max-md:ml-0.5 max-md:text-label-14-medium max-md:text-text-secondary',
} as const;

// 부르는 쪽이 dl 로 감싼다
export function CountBox({ variant, label, count, unit }: CountBoxProps) {
  const variantStyles = COUNT_BOX_VARIANT[variant];
  return (
    <div className={cn(styles.root, variantStyles.root)}>
      <dt className={styles.label}>{label}</dt>
      <dd className={cn(styles.count, variantStyles.count)}>
        {count}
        {unit !== undefined && <span className={styles.unit}>{unit}</span>}
      </dd>
    </div>
  );
}
