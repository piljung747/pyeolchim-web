import type { EmailVerificationFieldsProps } from '@/components/common/email-verification-fields/email-verification-fields';
import type { FieldMessageValue } from '@/components/common/field-message/field-message';
import type { SignupVariant } from '@/features/auth';
import type { SignupAgreementKey, SignupAgreements } from '@/services/auth';

export interface SignupContentProps {
  returnTo: string;
}

export type SignupStep = 'email' | 'profile';

export interface SignupStepIndicatorProps {
  variant: SignupVariant;
  currentStep: SignupStep;
}

export interface SignupAgreementListProps {
  agreements: SignupAgreements;
  isAllAgreed: boolean;
  disabled: boolean;
  onAgreementChange: (key: SignupAgreementKey, checked: boolean) => void;
  onAllAgreementsChange: (checked: boolean) => void;
}

export interface SignupViewProps
  extends Omit<SignupAgreementListProps, 'disabled'>,
    Omit<
      EmailVerificationFieldsProps,
      'idPrefix' | 'emailLabel' | 'emailPlaceholder' | 'verificationCodePlaceholder' | 'verificationCodeIssuedMessage'
    > {
  currentStep: SignupStep;
  password: string;
  passwordMessage: FieldMessageValue;
  nickname: string;
  nicknameMessage: FieldMessageValue;
  isProfileDisabled: boolean;
  isSubmittable: boolean;
  isSubmitting: boolean;
  submitReason: string | null;
  onPasswordChange: (value: string) => void;
  onPasswordBlur: () => void;
  onNicknameChange: (value: string) => void;
  onNicknameBlur: () => void;
  onSubmit: () => void;
}

export interface SocialSignupViewProps extends Omit<SignupAgreementListProps, 'disabled'> {
  nickname: string;
  nicknameMessage: FieldMessageValue;
  isInputDisabled: boolean;
  isSubmittable: boolean;
  isSubmitting: boolean;
  submitReason: string | null;
  onNicknameChange: (value: string) => void;
  onNicknameBlur: () => void;
  onSubmit: () => void;
}
