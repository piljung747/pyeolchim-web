import type { SignupMethod, SocialProvider } from '@/services/auth';

export interface LoginContentProps {
  returnTo: string;
}

export interface LoginViewProps {
  email: string;
  password: string;
  errorMessage: string | null;
  socialLoginErrorMessage: string | null;
  isSubmittable: boolean;
  isSubmitting: boolean;
  pendingSocialProvider: SocialProvider | null;
  signupHref: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
  onSocialLogin: (provider: SocialProvider) => void;
}

export interface SocialLoginButtonProps {
  provider: SocialProvider;
  isPending: boolean;
  disabled: boolean;
  className?: string;
  onClick: (provider: SocialProvider) => void;
}

export interface OtherSignupMethodAlertProps {
  signupMethod: SignupMethod | null;
  onClose: () => void;
  onEmailLogin: () => void;
  onSocialLogin: (provider: SocialProvider) => void;
}
