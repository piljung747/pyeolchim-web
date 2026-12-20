import type { FormEvent } from 'react';

import { CenteredCardLayout } from '@/components/common/centered-card-layout/centered-card-layout';
import { FieldMessage } from '@/components/common/field-message/field-message';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { SIGNUP_TEXT } from '../constants';
import type { SocialSignupViewProps } from '../types';
import { SignupAgreementList } from './signup-agreement-list';
import { SignupStepIndicator } from './signup-step-indicator';

const NICKNAME_ID = 'signup-nickname';
const NICKNAME_MESSAGE_ID = 'signup-nickname-message';
const SUBMIT_REASON_ID = 'signup-submit-reason';

const styles = {
  form: 'flex flex-col gap-6',
  titleGroup: 'flex flex-col gap-3',
  title: 'text-heading-24-bold text-text-primary',
  inputGroup: 'flex flex-col gap-5',
  submitGroup: 'flex flex-col gap-2',
  submit: 'w-full',
  submitReason: 'text-center text-label-13-regular text-text-tertiary',
};

export function SocialSignupView({
  nickname,
  nicknameMessage,
  isInputDisabled,
  agreements,
  isAllAgreed,
  isSubmittable,
  isSubmitting,
  submitReason,
  onNicknameChange,
  onNicknameBlur,
  onAgreementChange,
  onAllAgreementsChange,
  onSubmit,
}: SocialSignupViewProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <CenteredCardLayout>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>{SIGNUP_TEXT.TITLE}</h1>
          <SignupStepIndicator variant="social" currentStep="profile" />
        </div>
        <div className={styles.inputGroup}>
          <Field>
            <FieldLabel htmlFor={NICKNAME_ID}>{SIGNUP_TEXT.NICKNAME_LABEL}</FieldLabel>
            <Input
              id={NICKNAME_ID}
              autoComplete="nickname"
              placeholder={SIGNUP_TEXT.NICKNAME_PLACEHOLDER}
              value={nickname}
              disabled={isInputDisabled}
              aria-invalid={nicknameMessage.variant === 'danger'}
              aria-describedby={NICKNAME_MESSAGE_ID}
              onChange={(event) => onNicknameChange(event.target.value)}
              onBlur={onNicknameBlur}
            />
            <FieldMessage id={NICKNAME_MESSAGE_ID} message={nicknameMessage} />
          </Field>
        </div>
        <SignupAgreementList
          agreements={agreements}
          isAllAgreed={isAllAgreed}
          disabled={isInputDisabled}
          onAgreementChange={onAgreementChange}
          onAllAgreementsChange={onAllAgreementsChange}
        />
        <div className={styles.submitGroup}>
          <Button
            type="submit"
            size="lg"
            className={styles.submit}
            disabled={!isSubmittable}
            isPending={isSubmitting}
            aria-describedby={submitReason === null ? undefined : SUBMIT_REASON_ID}
          >
            {SIGNUP_TEXT.SUBMIT}
          </Button>
          {submitReason !== null && (
            <p id={SUBMIT_REASON_ID} className={styles.submitReason}>
              {submitReason}
            </p>
          )}
        </div>
      </form>
    </CenteredCardLayout>
  );
}
