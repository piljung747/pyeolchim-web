import { useEffect, useRef } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import type { MyRsvpMutationOptions } from '@/hooks/queries/club/use-meeting-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_ERROR_CODE,
  CLUB_ERROR_MESSAGE,
  isAttendeeCountExceededError,
  isClubClosedError,
  isClubMemberRequiredError,
  isMeetingNotFoundError,
  isMeetingRsvpNotOpenError,
  isRsvpReqSeqMismatchError,
  isUnknownResultError,
  RSVP_UPDATED_MESSAGE,
  type RsvpResponse,
} from '@/services/club';

interface RsvpResultOptions {
  refetch: () => Promise<{ error: Error | null }>;
  // 다시 받은 조회의 이 오류는 화면이 이유를 보이므로 토스트를 띄우지 않는다. 다만 저장이 200014 · 200015 로 거부됐으면 띄운다. 401 은 주지 않아도 늘 띄우지 않는다
  isInaccessibleError?: (error: unknown) => boolean;
}

// 응답 카드는 성공하면 화면에서 빠질 수 있으므로 카드가 아니라 화면이 한 번 부르고, 돌려받은 콜백을 카드의 뮤테이션에 준다
export const useRsvpResult = ({ refetch, isInaccessibleError }: RsvpResultOptions) => {
  const { showToast, hideToast } = useToast();
  const unknownResultToastIdRef = useRef<number | null>(null);
  // 새로 저장하면 결과 모름 토스트는 닫히지만, 앞 저장의 결과는 조회를 다시 받을 때까지 모른다
  const isResultUnknownRef = useRef(false);
  const isUnmountedRef = useRef(false);

  // 화면을 떠난 뒤의 [다시 확인] 은 이어 갈 화면이 없으므로 결과 모름 토스트를 함께 닫는다
  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    };
  }, [hideToast]);

  const isSilentError = (error: unknown): boolean =>
    isUnauthorizedError(error) || (isInaccessibleError?.(error) ?? false);

  // 다시 받는 동안 새로 생긴 결과 모름은 이 응답이 확인해 주지 못하므로 먼저 지우고, 받지 못했을 때만 되돌린다
  const refetchAndGetError = async (): Promise<Error | null> => {
    const wasResultUnknown = isResultUnknownRef.current;
    isResultUnknownRef.current = false;
    const { error } = await refetch();
    if (error !== null && wasResultUnknown) isResultUnknownRef.current = true;
    return error;
  };

  const showUnknownResultToast = () => {
    isResultUnknownRef.current = true;
    unknownResultToastIdRef.current = showToast({
      variant: 'unknownResult',
      onRetry: () => void refetchOnUnknownResult(),
    });
  };

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  // [다시 확인] 은 저장 요청을 다시 내지 않고 화면의 조회만 다시 받는다. 받지 못하면 아직 확인하지 못한 것이라 토스트를 다시 보인다
  const refetchOnUnknownResult = async () => {
    const toastId = unknownResultToastIdRef.current;
    const error = await refetchAndGetError();
    // 기다리는 동안 새로 저장했으면 그 결과가 이 토스트를 대신한다
    if (unknownResultToastIdRef.current !== toastId || isUnmountedRef.current) return;
    if (error !== null && !isSilentError(error)) showUnknownResultToast();
  };

  // 거부는 화면이 낡았다는 뜻이라 조회를 다시 받는다. toastErrorCode 가 없는 거부는 다시 받은 화면이 이유를 보이므로 받지 못했을 때만 토스트를 띄운다
  const refetchOnRejected = async (toastErrorCode?: string) => {
    const error = await refetchAndGetError();
    if (isUnmountedRef.current || isSilentError(error)) return;
    if (toastErrorCode !== undefined) {
      showToast({ message: CLUB_ERROR_MESSAGE[toastErrorCode] ?? COMMON_MESSAGE.REQ_FAILED });
    } else if (error !== null) {
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    }
  };

  const refetchOnMeetingInaccessible = async () => {
    const error = await refetchAndGetError();
    if (isUnmountedRef.current || isUnauthorizedError(error)) return;
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const handleRsvpError = (error: Error): Promise<void> | void => {
    if (isUnmountedRef.current || isUnauthorizedError(error)) return;
    if (isUnknownResultError(error)) return showUnknownResultToast();
    if (isRsvpReqSeqMismatchError(error)) return refetchOnRejected(CLUB_ERROR_CODE.RSVP_REQ_SEQ_MISMATCH);
    if (isMeetingRsvpNotOpenError(error)) return refetchOnRejected(CLUB_ERROR_CODE.MEETING_RSVP_NOT_OPEN);
    if (isAttendeeCountExceededError(error)) return refetchOnRejected(CLUB_ERROR_CODE.ATTENDEE_COUNT_EXCEEDED);
    if (isClubClosedError(error)) return refetchOnRejected(CLUB_ERROR_CODE.CLUB_CLOSED);
    if (isClubMemberRequiredError(error) || isMeetingNotFoundError(error)) return refetchOnMeetingInaccessible();
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    if (isResultUnknownRef.current) void refetchOnUnknownResult();
  };

  const handleRsvpUpdated = ({ rsvpStat }: RsvpResponse) => {
    isResultUnknownRef.current = false;
    if (isUnmountedRef.current || rsvpStat === 'NO_RSVP') return;
    showToast({ message: RSVP_UPDATED_MESSAGE[rsvpStat] });
  };

  const myRsvpMutationOptions: MyRsvpMutationOptions = {
    onMutate: hideUnknownResultToast,
    onSuccess: handleRsvpUpdated,
    onError: handleRsvpError,
  };

  return { myRsvpMutationOptions, handleRsvpError, refetchOnRejected, hideUnknownResultToast, isUnmountedRef };
};
