import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';
import { getVoteErrorMessage, isVoteNotFoundError, type VoteType } from '@/services/vote';

export const isVoteInaccessibleError = (error: unknown): boolean =>
  isUnauthorizedError(error) || isClubMemberRequiredError(error) || isVoteNotFoundError(error);

// 로그인 화면·모임원 전용 화면·없는 페이지 화면이 이유를 보이는 오류에는 토스트를 띄우지 않는다
export const useVoteErrorToast = () => {
  const { showToast } = useToast();
  return (error: unknown, voteType: VoteType): void => {
    if (isVoteInaccessibleError(error)) return;
    showToast({ message: getVoteErrorMessage(error, voteType) ?? COMMON_MESSAGE.REQ_FAILED });
  };
};
