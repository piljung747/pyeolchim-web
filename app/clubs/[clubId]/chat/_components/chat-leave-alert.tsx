import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useLeaveChat } from '@/hooks/queries/chat/use-chat-queries';
import { focusFirst } from '@/hooks/use-focus-after-render';
import { useSingleRequest } from '@/hooks/use-single-request';
import { isUnauthorizedError } from '@/services/auth';

import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { CHAT_ID, CHAT_LEAVE_ALERT_TEXT } from '../constants';
import type { ChatLeaveAlertProps } from '../types';

// 나갔으면 [다시 들어가기] 로, 돌아왔으면 연 버튼으로 간다. 768 미만은 연 버튼이 닫힌 팝업 안에 있어 팝업을 여는 버튼으로 간다
const returnFocus = () =>
  focusFirst([CHAT_ID.REENTER, CHAT_ID.LEAVE, CHAT_ID.INFO].map((id) => document.getElementById(id)));

export function ChatLeaveAlert({ clubId, isOpen, onRejected, onClose }: ChatLeaveAlertProps) {
  const { showToast } = useToast();
  const { mutate, isPending } = useLeaveChat(clubId);
  const leaveRequest = useSingleRequest();

  const handleConfirm = () => {
    if (!leaveRequest.start()) return;
    mutate(undefined, {
      onSuccess: () => {
        onClose();
        showToast({ message: CHAT_LEAVE_ALERT_TEXT.LEFT });
      },
      onError: (error) => {
        if (onRejected(error) || isUnauthorizedError(error)) return;
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
      onSettled: () => leaveRequest.finish(),
    });
  };

  return (
    <ClubAlertFrame
      isOpen={isOpen}
      isPending={isPending}
      title={CHAT_LEAVE_ALERT_TEXT.TITLE}
      description={CHAT_LEAVE_ALERT_TEXT.DESCRIPTION}
      confirmLabel={CHAT_LEAVE_ALERT_TEXT.CONFIRM}
      onClose={onClose}
      onConfirm={handleConfirm}
      onFocusReturn={returnFocus}
    />
  );
}
