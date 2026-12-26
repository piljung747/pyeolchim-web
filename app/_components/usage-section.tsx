import { SectionFrame } from '@/components/common/section-frame/section-frame';

import { SERVICE_INTRODUCTION_TEXT, USAGE_STEP_LIST } from '../constants';

const styles = {
  list: 'grid grid-cols-1 gap-4 lg:grid-cols-3',
  step: 'flex flex-col gap-2 rounded-lg bg-bg-subtle p-5 break-keep',
  stepTitle: 'text-label-18-bold text-text-primary',
  stepDescription: 'text-label-16-regular text-text-secondary',
} as const;

export function UsageSection() {
  return (
    <SectionFrame title={SERVICE_INTRODUCTION_TEXT.USAGE_TITLE}>
      <ol className={styles.list}>
        {USAGE_STEP_LIST.map(({ title, description }) => (
          <li key={title} className={styles.step}>
            <p className={styles.stepTitle}>{title}</p>
            <p className={styles.stepDescription}>{description}</p>
          </li>
        ))}
      </ol>
    </SectionFrame>
  );
}
