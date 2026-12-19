export interface LoginContentProps {
  returnTo: string | string[] | undefined;
}

export interface LoginViewProps {
  email: string;
  password: string;
  errorMessage: string | null;
  isSubmittable: boolean;
  isSubmitting: boolean;
  signupHref: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
}
