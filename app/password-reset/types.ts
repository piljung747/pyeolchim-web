import type { EmailVerificationFieldsProps } from '@/components/common/email-verification-fields/email-verification-fields';
import type { FieldMessageValue } from '@/components/common/field-message/field-message';

export interface PasswordResetViewProps
  extends Omit<EmailVerificationFieldsProps, 'idPrefix' | 'emailLabel' | 'emailPlaceholder' | 'verificationCodePlaceholder'> {
  password: string;
  passwordMessage: FieldMessageValue | null;
  passwordConfirm: string;
  passwordConfirmMessage: FieldMessageValue | null;
  isPasswordDisabled: boolean;
  isSubmittable: boolean;
  isSubmitting: boolean;
  onPasswordChange: (value: string) => void;
  onPasswordBlur: () => void;
  onPasswordConfirmChange: (value: string) => void;
  onPasswordConfirmBlur: () => void;
  onSubmit: () => void;
}
