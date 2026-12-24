import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';
import { getRecordErrorMessage, isRecordNotFoundError } from '@/services/record';

// 로그인 화면·모임원 전용 화면·없는 페이지 화면이 이유를 보이는 오류에는 토스트를 띄우지 않는다
const isRecordInaccessibleError = (error: unknown): boolean =>
  isUnauthorizedError(error) || isClubMemberRequiredError(error) || isRecordNotFoundError(error);

export const useRecordErrorToast = () => {
  const { showToast } = useToast();
  return (error: unknown): void => {
    if (isRecordInaccessibleError(error)) return;
    showToast({ message: getRecordErrorMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
  };
};
