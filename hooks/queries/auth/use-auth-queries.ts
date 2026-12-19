import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  confirmVerificationCode,
  issueVerificationCode,
  login,
  logout,
  registerSessionEndHandler,
  signup,
} from '@/services/auth';

export const useIssueVerificationCode = () => useMutation({ mutationFn: issueVerificationCode });

export const useConfirmVerificationCode = () => useMutation({ mutationFn: confirmVerificationCode });

export const useSignup = () => useMutation({ mutationFn: signup });

export const useLogin = () => useMutation({ mutationFn: login });

export const useLogout = () => useMutation({ mutationFn: logout });

export const useSessionEndHandler = (onSessionEnd: () => void) => {
  useEffect(() => registerSessionEndHandler(onSessionEnd), [onSessionEnd]);
};
