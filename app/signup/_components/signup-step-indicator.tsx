import { ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';

import { SIGNUP_TEXT } from '../constants';
import type { SignupStep, SignupStepIndicatorProps } from '../types';

const STEPS: ReadonlyArray<{ step: SignupStep; label: string }> = [
  { step: 1, label: SIGNUP_TEXT.STEP_EMAIL_VERIFICATION },
  { step: 2, label: SIGNUP_TEXT.STEP_ACCOUNT_INFO },
];

const styles = {
  root: 'flex items-center gap-2 text-[13px] leading-[1.5]',
  item: 'flex items-center gap-2',
  step: 'text-subtle-foreground',
  current: 'font-bold text-foreground',
  icon: 'size-4 text-subtle-foreground',
};

export function SignupStepIndicator({ currentStep }: SignupStepIndicatorProps) {
  return (
    <ol aria-label={SIGNUP_TEXT.STEP_LABEL} className={styles.root}>
      {STEPS.map(({ step, label }) => (
        <li key={step} className={styles.item}>
          {step > 1 && <ChevronRight aria-hidden="true" className={styles.icon} />}
          <span
            aria-current={step === currentStep ? 'step' : undefined}
            className={cn(styles.step, step === currentStep && styles.current)}
          >
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}
