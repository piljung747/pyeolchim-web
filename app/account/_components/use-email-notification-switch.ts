import type { MouseEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useUpdateEmailNotification } from '@/hooks/queries/account/use-account-queries';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { useSingleRequest } from '@/hooks/use-single-request';
import type { EmailNotificationType } from '@/services/account';
import { isUnauthorizedError } from '@/services/auth';

import type { EmailNotificationSwitch } from '../types';

interface UseEmailNotificationSwitchParams {
  emailNotificationType: EmailNotificationType;
  isEnabled: boolean;
  focusFallback: () => void;
}

// 토글마다 따로 불러야 서로의 요청 중에도 눌리고, 실패한 것만 되돌아간다
export const useEmailNotificationSwitch = ({
  emailNotificationType,
  isEnabled,
  focusFallback,
}: UseEmailNotificationSwitchParams): EmailNotificationSwitch => {
  const { showToast } = useToast();
  const updateMutation = useUpdateEmailNotification();
  const updateRequest = useSingleRequest();
  const rememberSwitch = useReturnFocus(updateMutation.isPending, focusFallback);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!updateRequest.start()) return;
    rememberSwitch(event);
    updateMutation.mutate(
      { emailNotificationType, enabled: !isEnabled },
      {
        onError: (error) => {
          if (!isUnauthorizedError(error)) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
        },
        onSettled: updateRequest.finish,
      }
    );
  };

  return {
    emailNotificationType,
    isChecked: updateMutation.isPending ? updateMutation.variables.enabled : isEnabled,
    isSaving: updateMutation.isPending,
    onClick: handleClick,
  };
};
