import { useMutation, useQueryClient } from '@tanstack/react-query';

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

// 앞 세션의 계정 캐시가 새 계정 화면에 그려지지 않게 로그인 직후 모두 지운다. 이 시점의 화면은 계정 쿼리를 관찰하지 않는다
const useRemoveQueriesOnLogin = () => {
  const queryClient = useQueryClient();
  return () => queryClient.removeQueries();
};

export const useIssueVerificationCode = () => useMutation({ mutationFn: issueVerificationCode });

export const useConfirmVerificationCode = () => useMutation({ mutationFn: confirmVerificationCode });

export const useSignup = () => {
  const removeQueriesOnLogin = useRemoveQueriesOnLogin();
  return useMutation({ mutationFn: signup, onSuccess: removeQueriesOnLogin });
};

export const useLogin = () => {
  const removeQueriesOnLogin = useRemoveQueriesOnLogin();
  return useMutation({ mutationFn: login, onSuccess: removeQueriesOnLogin });
};

export const useLogout = () => useMutation({ mutationFn: logout });

export const useIssueSocialAuthorization = () => useMutation({ mutationFn: issueSocialAuthorization });

export const useSocialLogin = () => {
  const removeQueriesOnLogin = useRemoveQueriesOnLogin();
  return useMutation({ mutationFn: socialLogin, onSuccess: removeQueriesOnLogin });
};

export const useSocialSignup = () => {
  const removeQueriesOnLogin = useRemoveQueriesOnLogin();
  return useMutation({ mutationFn: socialSignup, onSuccess: removeQueriesOnLogin });
};

export const useIssuePasswordResetVerificationCode = () =>
  useMutation({ mutationFn: issuePasswordResetVerificationCode });

export const useConfirmPasswordResetVerificationCode = () =>
  useMutation({ mutationFn: confirmPasswordResetVerificationCode });

export const useResetPassword = () => useMutation({ mutationFn: resetPassword });
