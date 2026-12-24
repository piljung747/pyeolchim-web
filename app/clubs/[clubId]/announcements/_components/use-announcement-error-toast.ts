import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { isUnauthorizedError } from '@/services/auth';
import { getAnnouncementErrorMessage, isClubMemberRequiredError } from '@/services/club';

// 로그인 화면과 모임원 전용 화면이 이유를 보이는 오류에는 토스트를 띄우지 않는다
export const useAnnouncementErrorToast = () => {
  const { showToast } = useToast();
  return (error: unknown): void => {
    if (isUnauthorizedError(error) || isClubMemberRequiredError(error)) return;
    showToast({ message: getAnnouncementErrorMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
  };
};
