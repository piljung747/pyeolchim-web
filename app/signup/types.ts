import type { SignupRequest } from '@/services/auth';

export interface SignupContentProps {
  returnTo: string | string[] | undefined;
}

export type SignupAgreements = Pick<
  SignupRequest,
  'ageOver14Agreed' | 'termsAgreed' | 'privacyAgreed' | 'emailNotificationAgreed'
>;

export type SignupAgreementKey = keyof SignupAgreements;

export type SignupFieldErrors = Partial<Record<'email' | 'verificationCode' | 'password' | 'nickname', string>>;

export type SignupStep = 1 | 2;

export interface SignupStepIndicatorProps {
  currentStep: SignupStep;
}

export interface SignupViewProps {
  email: string;
  verificationCode: string;
  password: string;
  nickname: string;
  agreements: SignupAgreements;
  fieldErrors: SignupFieldErrors;
  currentStep: SignupStep;
  isVerified: boolean;
  isVerificationCodeIssued: boolean;
  isIssueDisabled: boolean;
  isResendWaiting: boolean;
  isConfirmDisabled: boolean;
  remainingTime: string | null;
  submitDisabledReason: string | null;
  isSubmitting: boolean;
  onEmailChange: (value: string) => void;
  onVerificationCodeChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onNicknameChange: (value: string) => void;
  onAgreementChange: (key: SignupAgreementKey, checked: boolean) => void;
  onAllAgreementsChange: (checked: boolean) => void;
  onIssueVerificationCode: () => void;
  onConfirmVerificationCode: () => void;
  onSubmit: () => void;
}
