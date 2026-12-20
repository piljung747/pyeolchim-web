import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import type { SignupVariant } from '@/features/auth';

import { SIGNUP_TEXT } from '../constants';
import type { SignupStep, SignupStepIndicatorProps } from '../types';

const STEPS: Readonly<Record<SignupVariant, readonly { step: SignupStep; label: string }[]>> = {
  email: [
    { step: 'email', label: SIGNUP_TEXT.STEP_EMAIL },
    { step: 'profile', label: SIGNUP_TEXT.STEP_PROFILE },
  ],
  social: [{ step: 'profile', label: SIGNUP_TEXT.SOCIAL_STEP_PROFILE }],
};

const styles = {
  list: 'flex items-center gap-1.5',
  current: 'text-body-14-semibold text-text-primary',
  next: 'text-body-14-medium text-text-tertiary',
  arrow: 'flex text-text-secondary',
};

export function SignupStepIndicator({ variant, currentStep }: SignupStepIndicatorProps) {
  return (
    <ol aria-label={SIGNUP_TEXT.STEPS_LABEL} className={styles.list}>
      {STEPS[variant].map(({ step, label }, index) => (
        <li key={step} className={styles.list}>
          {index > 0 && (
            <span className={styles.arrow}>
              <ChevronRightIcon />
            </span>
          )}
          <span
            aria-current={step === currentStep ? 'step' : undefined}
            className={step === currentStep ? styles.current : styles.next}
          >
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}
