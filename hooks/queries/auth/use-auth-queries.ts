import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { updateMyAccountInCache } from '@/hooks/queries/account/use-account-queries';
import {
  confirmPasswordResetVerificationCode,
  confirmVerificationCode,
  getSessionChangeCount,
  issuePasswordResetVerificationCode,
  isLastLoginMethodUnlinkNotAllowedError,
  issueSocialAuthorization,
  issueSocialLinkAuthorization,
  issueVerificationCode,
  linkSocial,
  login,
  logout,
  resetPassword,
  signup,
  socialLogin,
  socialSignup,
  unlinkSocial,
  type SocialProvider,
} from '@/services/auth';
import { queryKeys } from '@/shared/lib/query-key-factory';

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

export const useIssueSocialLinkAuthorization = () => useMutation({ mutationFn: issueSocialLinkAuthorization });

export const useLinkSocial = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: linkSocial,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.account.all }),
  });
};

const unlinkSocialInCache = (
  queryClient: QueryClient,
  sentSessionChangeCount: number,
  provider: SocialProvider
): void =>
  updateMyAccountInCache(queryClient, sentSessionChangeCount, (account) => ({
    ...account,
    loginMethodList: account.loginMethodList.map((loginMethod) =>
      loginMethod.loginMethod === provider ? { ...loginMethod, linked: false, email: null } : loginMethod
    ),
  }));

export const useUnlinkSocial = () => {
  const queryClient = useQueryClient();
  const invalidateAccount = () => queryClient.invalidateQueries({ queryKey: queryKeys.account.all });
  return useMutation({
    mutationFn: unlinkSocial,
    onMutate: getSessionChangeCount,
    onSuccess: (_data, provider, sentSessionChangeCount) => {
      unlinkSocialInCache(queryClient, sentSessionChangeCount, provider);
      void invalidateAccount();
    },
    // 다른 창에서 먼저 해제해 하나만 남은 것이라, 다시 받은 목록이 해제할 수 없음을 알린다
    onError: (error) => (isLastLoginMethodUnlinkNotAllowedError(error) ? invalidateAccount() : undefined),
  });
};

export const useIssuePasswordResetVerificationCode = () =>
  useMutation({ mutationFn: issuePasswordResetVerificationCode });

export const useConfirmPasswordResetVerificationCode = () =>
  useMutation({ mutationFn: confirmPasswordResetVerificationCode });

export const useResetPassword = () => useMutation({ mutationFn: resetPassword });
