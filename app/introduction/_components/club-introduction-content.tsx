'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { KakaoSdkScript } from '@/components/common/kakao-sdk-script/kakao-sdk-script';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useHasSession, withReturnTo } from '@/features/auth';
import {
  JOIN_REQUEST_CANCEL_ALERT_TEXT,
  JOIN_REQUEST_DIALOG_TEXT,
  JoinRequestCancelAlert,
  JoinRequestDialog,
  OPEN_JOIN_REQUEST_PARAM,
} from '@/features/club';
import { useClubIntroduction, usePublicClubIntroduction } from '@/hooks/queries/club/use-club-queries';
import { useCancelMyJoinRequest, useRegisterJoinRequest } from '@/hooks/queries/club/use-join-request-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  isClubMemberCountExceededError,
  isClubMemberRequiredError,
  isJoinRequestAlreadyApprovedError,
  isJoinRequestAlreadyExistsError,
  isJoinRequestRegisterRejectedError,
  isUnknownResultError,
  toClubImageProps,
  toClubScheduleRegionText,
} from '@/services/club';
import { sendKakaoShare } from '@/shared/lib/kakao/kakao-share';

import { NotFoundView } from '../../_components/not-found-view';
import { CLUB_INTRODUCTION_TEXT } from '../constants';
import type { ClubIntroductionContentProps } from '../types';
import { ClubIntroductionView } from './club-introduction-view';

const OPEN_JOIN_REQUEST_VALUE = '1';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:pt-10 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
} as const;

export function ClubIntroductionContent({ clubId, hasSessionMarker, hasOpenJoinRequestParam }: ClubIntroductionContentProps) {
  const router = useRouter();
  const { showToast, hideToast } = useToast();
  // 비로그인 방문에 401 과 리프레시 실패를 만들지 않으려고 로그인 조회는 세션이 있을 때만 부른다
  const isGuest = !useHasSession(hasSessionMarker);
  const clubIntroduction = useClubIntroduction(clubId, { enabled: !isGuest });
  const publicClubIntroduction = usePublicClubIntroduction(clubId, { enabled: isGuest });
  const introductionQuery = isGuest ? publicClubIntroduction : clubIntroduction;
  const introduction = introductionQuery.data;
  const registerJoinRequest = useRegisterJoinRequest(clubId);
  const cancelMyJoinRequest = useCancelMyJoinRequest();
  const [isJoinRequestDialogOpen, setIsJoinRequestDialogOpen] = useState(false);
  const [isJoinRequestCancelAlertOpen, setIsJoinRequestCancelAlertOpen] = useState(false);
  const [isOpenJoinRequestParamHandled, setIsOpenJoinRequestParamHandled] = useState(false);
  const unknownResultToastIdRef = useRef<number | null>(null);

  // 로그인하고 돌아온 표식은 처음 온 조회 결과로 한 번만 판정하고 지운다. 비로그인이거나 신청할 수 없는 상태면 팝업 없이 그 상태를 그린다
  if (hasOpenJoinRequestParam && !isOpenJoinRequestParamHandled && introduction !== undefined) {
    setIsOpenJoinRequestParamHandled(true);
    if (!isGuest && introduction.joinAvailability === 'AVAILABLE') setIsJoinRequestDialogOpen(true);
  }

  // 열린 채 세션이 끝나면, 공개 조회가 온 뒤 비로그인 화면에 앞사람의 팝업이 다시 열리지 않게 닫아 둔다
  if (isGuest && (isJoinRequestDialogOpen || isJoinRequestCancelAlertOpen)) {
    setIsJoinRequestDialogOpen(false);
    setIsJoinRequestCancelAlertOpen(false);
  }

  useEffect(() => {
    if (hasOpenJoinRequestParam && isOpenJoinRequestParamHandled) {
      router.replace(ROUTES.CLUB_INTRODUCTION(clubId), { scroll: false });
    }
  }, [hasOpenJoinRequestParam, isOpenJoinRequestParamHandled, clubId, router]);

  const isClubMember = introduction?.joinAvailability === 'CLUB_MEMBER_ALREADY_EXISTS';
  useEffect(() => {
    if (isClubMember) router.replace(ROUTES.CLUB_HOME(clubId));
  }, [isClubMember, clubId, router]);

  // 화면을 떠나거나 세션이 끝난 뒤의 [다시 확인] 은 이어 갈 신청이 없으므로 결과 모름 토스트를 함께 닫는다
  useEffect(
    () => () => {
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    },
    [hideToast, isGuest]
  );

  if (isClubMemberRequiredError(introductionQuery.error)) {
    return <NotFoundView title={CLUB_INTRODUCTION_TEXT.CLUB_MEMBER_REQUIRED} />;
  }
  if (isClubMember) return null;

  const isFailed =
    introduction === undefined && introductionQuery.isError && !isUnauthorizedError(introductionQuery.error);

  if (introduction === undefined) {
    return (
      <main className={styles.main}>
        <div className={styles.container}>
          {isFailed ? (
            <SectionFailed onRetry={() => void introductionQuery.refetch()} />
          ) : (
            <SectionSkeleton variant="card" />
          )}
        </div>
      </main>
    );
  }

  const joinRequestReturnTo = `${ROUTES.CLUB_INTRODUCTION(clubId)}?${new URLSearchParams({
    [OPEN_JOIN_REQUEST_PARAM]: OPEN_JOIN_REQUEST_VALUE,
  }).toString()}`;
  const joinRequestLoginUri = withReturnTo(ROUTES.LOGIN, joinRequestReturnTo);

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  const handleJoinRequest = () => {
    // 다른 탭에서 로그인했으면 middleware 가 이 페이지로 되돌리는데, 소프트 이동으로는 이 문서의 비로그인 상태가 그대로 남으므로 문서를 새로 연다
    if (isGuest) return window.location.assign(joinRequestLoginUri);
    setIsJoinRequestDialogOpen(true);
  };

  // 요청 번호가 없다. 처리된 첫 요청 뒤의 재요청은 200028 로 돌아와 팝업을 닫고 승인 대기를 그린다
  const submitJoinRequest = (joinAnswer: string | null) => {
    registerJoinRequest.mutate(
      { joinAnswer },
      {
        onSuccess: () => {
          hideUnknownResultToast();
          setIsJoinRequestDialogOpen(false);
          showToast({ message: JOIN_REQUEST_DIALOG_TEXT.SUBMITTED });
        },
        onError: (error) => {
          hideUnknownResultToast();
          if (isUnknownResultError(error)) {
            unknownResultToastIdRef.current = showToast({
              variant: 'unknownResult',
              onRetry: () => submitJoinRequest(joinAnswer),
            });
            return;
          }
          if (isUnauthorizedError(error)) return router.push(joinRequestLoginUri);
          if (isClubMemberCountExceededError(error)) {
            setIsJoinRequestDialogOpen(false);
            showToast({ message: JOIN_REQUEST_DIALOG_TEXT.CLUB_MEMBER_COUNT_EXCEEDED });
            return;
          }
          if (isJoinRequestAlreadyExistsError(error) || isJoinRequestRegisterRejectedError(error)) {
            setIsJoinRequestDialogOpen(false);
            return;
          }
          showToast({ message: COMMON_MESSAGE.REQ_FAILED });
        },
      }
    );
  };

  const confirmJoinRequestCancel = () => {
    cancelMyJoinRequest.mutate(clubId, {
      onSuccess: () => {
        setIsJoinRequestCancelAlertOpen(false);
        showToast({ message: JOIN_REQUEST_CANCEL_ALERT_TEXT.CANCELLED });
      },
      onError: (error) => {
        if (isJoinRequestAlreadyApprovedError(error)) {
          setIsJoinRequestCancelAlertOpen(false);
          showToast({ message: JOIN_REQUEST_CANCEL_ALERT_TEXT.ALREADY_APPROVED });
          router.replace(ROUTES.CLUB_HOME(clubId));
          return;
        }
        if (isUnauthorizedError(error)) return router.push(withReturnTo(ROUTES.LOGIN, ROUTES.CLUB_INTRODUCTION(clubId)));
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
    });
  };

  const handleShare = () => {
    const introductionUri = `${window.location.origin}${ROUTES.CLUB_INTRODUCTION(clubId)}`;
    const isSent = sendKakaoShare({
      title: introduction.clubName,
      description: toClubScheduleRegionText(introduction),
      imageUri: toClubImageProps(introduction.representativeImage, 'representativeImage')?.src ?? '',
      linkUri: introductionUri,
      buttonTitle: CLUB_INTRODUCTION_TEXT.KAKAO_SHARE_BUTTON,
    });
    if (isSent) return;
    navigator.clipboard.writeText(introductionUri).then(
      () => showToast({ message: CLUB_INTRODUCTION_TEXT.KAKAO_SHARE_FAILED }),
      () => showToast({ message: COMMON_MESSAGE.REQ_FAILED })
    );
  };

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <ClubIntroductionView
          clubIntroduction={introduction}
          onJoinRequest={handleJoinRequest}
          onJoinRequestCancel={() => setIsJoinRequestCancelAlertOpen(true)}
          onShare={handleShare}
        />
      </div>
      {introduction.joinAvailability !== 'RECRUIT_CLOSED' && <KakaoSdkScript />}
      <JoinRequestDialog
        open={isJoinRequestDialogOpen}
        onOpenChange={setIsJoinRequestDialogOpen}
        clubName={introduction.clubName}
        leaderNickname={introduction.leaderNickname}
        joinQuestion={introduction.joinQuestion}
        oneTimeMeetingStartDtm={introduction.clubType === 'ONE_TIME' ? (introduction.nextMeeting?.startDtm ?? null) : null}
        isSubmitting={registerJoinRequest.isPending}
        onSubmit={submitJoinRequest}
      />
      <JoinRequestCancelAlert
        open={isJoinRequestCancelAlertOpen}
        onOpenChange={setIsJoinRequestCancelAlertOpen}
        isSubmitting={cancelMyJoinRequest.isPending}
        onConfirm={confirmJoinRequestCancel}
      />
    </main>
  );
}
