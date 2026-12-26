import { Button } from '@/components/ui/button';

import { TERMS_TEXT } from '../constants';
import type { ScheduledTermsVersionBannerProps } from '../types';
import { toEffectiveDtText } from './to-effective-dt-text';

const styles = {
  root: 'flex gap-3 rounded-md bg-bg-accent-subtle py-3 pr-3 pl-5 max-md:flex-col max-md:items-start md:items-center',
  text: 'min-w-0 text-label-15-medium text-text-primary md:flex-1',
  // 그림 높이 32 는 그대로 두고 누르는 자리만 44 로 넓힌다
  button: 'before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
} as const;

export function ScheduledTermsVersionBanner({ effectiveDt, isSelected, onClick }: ScheduledTermsVersionBannerProps) {
  return (
    <div className={styles.root}>
      <p className={styles.text}>{TERMS_TEXT.SCHEDULED(toEffectiveDtText(effectiveDt))}</p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-pressed={isSelected}
        className={styles.button}
        onClick={onClick}
      >
        {TERMS_TEXT.SCHEDULED_VIEW}
      </Button>
    </div>
  );
}
