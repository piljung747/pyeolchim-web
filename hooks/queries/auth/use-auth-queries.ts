import { useMutation } from '@tanstack/react-query';

import {
  confirmPasswordResetVerificationCode,
  confirmVerificationCode,
  issuePasswordResetVerificationCode,
  issueSocialAuthorization,
  issueVerificationCode,
  login,
  logout,
  resetPassword,
  signup,
  socialLogin,
  socialSignup,
} from '@/services/auth';

export const useIssueVerificationCode = () => useMutation({ mutationFn: issueVerificationCode });

export const useConfirmVerificationCode = () => useMutation({ mutationFn: confirmVerificationCode });

export const useSignup = () => useMutation({ mutationFn: signup });

export const useLogin = () => useMutation({ mutationFn: login });

export const useLogout = () => useMutation({ mutationFn: logout });

export const useIssueSocialAuthorization = () => useMutation({ mutationFn: issueSocialAuthorization });

export const useSocialLogin = () => useMutation({ mutationFn: socialLogin });

export const useSocialSignup = () => useMutation({ mutationFn: socialSignup });

export const useIssuePasswordResetVerificationCode = () =>
  useMutation({ mutationFn: issuePasswordResetVerificationCode });

export const useConfirmPasswordResetVerificationCode = () =>
  useMutation({ mutationFn: confirmPasswordResetVerificationCode });

export const useResetPassword = () => useMutation({ mutationFn: resetPassword });
