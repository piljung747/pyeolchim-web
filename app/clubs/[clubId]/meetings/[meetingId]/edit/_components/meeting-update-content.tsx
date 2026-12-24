'use client';

import { notFound, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { Button } from '@/components/ui/button';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import {
  useCancelMeeting,
  useDeletePreparingMeeting,
  useMeeting,
  useMeetingForm,
  useOpenRsvp,
  useRemoveMeetingQueriesOnMeetingChange,
  useUpdateMeeting,
} from '@/hooks/queries/club/use-meeting-queries';
import { useInitialDataReady } from '@/hooks/use-initial-data-ready';
import { usePreparingMeetingNotFound } from '@/hooks/use-preparing-meeting-not-found';
import { isUnauthorizedError } from '@/services/auth';
import {
  getClubClosedMessage,
  isClubClosedError,
  isClubManager,
  isClubMemberRequiredError,
  isForbiddenError,
  isMeetingNotFoundError,
  isMeetingNotUpdatableError,
  isUnknownResultError,
  type MeetingStat,
} from '@/services/club';

import { NotFoundView } from '../../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameSpinner } from '../../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../../constants';
import {
  MeetingForm,
  toMeetingOpenRsvpFormState,
  toMeetingUpdateFormState,
} from '../../../_components/meeting-form/meeting-form';
import { useTopCandidateBook } from '../../../_components/meeting-form/use-top-candidate-book';
import { PreparingMeetingDeleteAlert } from '../../../_components/preparing-meeting-delete-alert';
import { MEETING_OPEN_RSVP_TEXT, MEETING_UPDATE_TEXT } from '../constants';
import type { MeetingUpdateContentProps } from '../types';
import { MeetingCancelAlert } from './meeting-cancel-alert';

const UPDATABLE_MEETING_STAT_LIST: readonly MeetingStat[] = ['RSVP_OPEN', 'RSVP_CLOSED'];
const PREPARING_MEETING_STAT_LIST: readonly MeetingStat[] = ['PREPARING'];

const styles = {
  meetingCancel: 'self-start px-0 text-label-14-medium text-text-danger',
  meetingDelete: 'self-start px-0 py-0 text-label-14-medium text-text-danger disabled:bg-transparent',
} as const;

export function MeetingUpdateContent({ clubId, meetingId, voteCandidateParams }: MeetingUpdateContentProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const club = useClub(clubId);
  const isManager = club.data !== undefined && isClubManager(club.data.myMemberRole);
  const meetingForm = useMeetingForm(clubId, { enabled: isManager });
  const meeting = useMeeting(clubId, meetingId);
  const isMeetingReady = useInitialDataReady([meeting]);
  const isMeetingFormReady = useInitialDataReady([meetingForm, meeting]);
  const updateMutation = useUpdateMeeting(clubId, meetingId);
  const cancelMutation = useCancelMeeting(clubId, meetingId);
  const openRsvpMutation = useOpenRsvp(clubId, meetingId);
  const deleteMutation = useDeletePreparingMeeting(clubId, meetingId);
  const removeMeetingQueriesOnMeetingChange = useRemoveMeetingQueriesOnMeetingChange(clubId, meetingId);
  // 화면을 열 때 한 번 만든다. 결과를 모르는 요청을 다시 낼 때 같은 번호를 실어야 서버가 한 번만 처리한다
  const [meetingRegisterReqId] = useState(() => crypto.randomUUID());
  // 준비 화면을 연 사이에 다른 관리자가 응답을 열어도 수정 폼으로 바뀌지 않게 폼을 만들 때의 상태로 화면을 정한다
  const [initialMeetingStat, setInitialMeetingStat] = useState<MeetingStat | null>(null);
  // 저장·취소 뒤 상세 캐시를 지우면 화면이 상세를 다시 받는다. 그 값으로 '고칠 수 없어요' 화면이 이동 직전에 비치지 않게 막는다
  const [isLeaving, setIsLeaving] = useState(false);
  const [isMeetingNotFound, setIsMeetingNotFound] = useState(false);
  const [isMeetingNotPreparing, setIsMeetingNotPreparing] = useState(false);
  const [isMeetingCancelAlertOpen, setIsMeetingCancelAlertOpen] = useState(false);
  const [isMeetingDeleteAlertOpen, setIsMeetingDeleteAlertOpen] = useState(false);
  const meetingDeleteRef = useRef<HTMLButtonElement>(null);

  const latestMeetingStat = isMeetingReady && meeting.data !== undefined ? meeting.data.meetingStat : null;
  const isPreparing = (initialMeetingStat ?? latestMeetingStat) === 'PREPARING';
  const {
    topCandidateBook,
    isReady: isTopCandidateBookReady,
    isClubMemberRequired: isVoteClubMemberRequired,
    isFailed: isVoteFailed,
    failedDtm: voteFailedDtm,
  } = useTopCandidateBook(clubId, voteCandidateParams, { enabled: isManager && isPreparing });
  const isFormReady = isMeetingFormReady && (!isPreparing || isTopCandidateBookReady);
  if (initialMeetingStat === null && latestMeetingStat !== null && isFormReady) {
    setInitialMeetingStat(latestMeetingStat);
  }
  const updatableMeetingStatList = isPreparing ? PREPARING_MEETING_STAT_LIST : UPDATABLE_MEETING_STAT_LIST;
  // 다시 받은 상세가 응답 받는 중이거나 없는 회차여도 내 요청의 결과가 정해지지 않은 동안이다. 폼을 내리면 이동과 [다시 확인] 이 사라진다
  const isOpenRsvpUnsettled =
    openRsvpMutation.isPending ||
    openRsvpMutation.isSuccess ||
    (openRsvpMutation.isError && isUnknownResultError(openRsvpMutation.error));
  // 보낸 요청이 끝나거나 화면을 옮기기 전에 다시 받은 상세로 화면을 내리면, 이동 대신 없는 페이지나 '고칠 수 없어요' 가 남는다
  const isScreenKept =
    isLeaving ||
    isOpenRsvpUnsettled ||
    deleteMutation.isDeleting ||
    cancelMutation.isPending ||
    cancelMutation.isSuccess;
  const {
    isMeetingNotFound: isMeetingMissing,
    isLeavingToClubHome,
    leaveToClubHome,
  } = usePreparingMeetingNotFound({ clubId, meetingId, meeting, isScreenKept });

  const queryError = meetingForm.error ?? meeting.error;
  const isClubMemberRequired = isClubMemberRequiredError(queryError) || isVoteClubMemberRequired;
  const isForbidden = isForbiddenError(meetingForm.error);
  const meetingFormFailedDtm =
    meetingForm.isError &&
    meetingForm.data === undefined &&
    !isClubMemberRequiredError(meetingForm.error) &&
    !isForbidden &&
    !isUnauthorizedError(meetingForm.error)
      ? meetingForm.errorUpdatedAt
      : 0;
  const meetingFailedDtm =
    meeting.isError &&
    meeting.data === undefined &&
    !isClubMemberRequiredError(meeting.error) &&
    !isMeetingNotFoundError(meeting.error) &&
    !isUnauthorizedError(meeting.error)
      ? meeting.errorUpdatedAt
      : 0;
  const failedDtm = Math.max(meetingFormFailedDtm, meetingFailedDtm, voteFailedDtm);

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  // 모임원에게는 준비 중 회차도 없는 회차로 온다. 모임원은 ClubFrame 이 모임 관리자 전용 문구로 막는다
  if (!isLeavingToClubHome && (isMeetingNotFound || (isManager && isMeetingMissing))) notFound();
  if (isClubMemberRequired) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;
  if (isForbidden) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MANAGER_REQUIRED} />;
  if (
    isManager &&
    !isScreenKept &&
    !isLeavingToClubHome &&
    latestMeetingStat !== null &&
    (isMeetingNotPreparing || !updatableMeetingStatList.includes(latestMeetingStat))
  ) {
    return (
      <NotFoundView
        title={MEETING_UPDATE_TEXT.MEETING_NOT_UPDATABLE_TITLE}
        action={{ label: MEETING_UPDATE_TEXT.MEETING_VIEW, href: ROUTES.MEETING(clubId, meetingId) }}
      />
    );
  }

  const leaveToMeeting = () => {
    setIsLeaving(true);
    router.push(ROUTES.MEETING(clubId, meetingId));
  };

  // 지우지 않으면 이동한 상세가 다시 받는 동안 준비 중 화면을 먼저 그린다
  const handleDeleteNotPreparing = () => {
    removeMeetingQueriesOnMeetingChange();
    leaveToMeeting();
  };

  const handleMeetingNotUpdatable = () => {
    setIsMeetingCancelAlertOpen(false);
    showToast({ message: MEETING_UPDATE_TEXT.MEETING_NOT_UPDATABLE });
    leaveToMeeting();
  };

  const handleMeetingCancelConfirm = () => {
    if (meeting.data === undefined) return;
    const { meetingNo } = meeting.data;
    cancelMutation.mutate(undefined, {
      onSuccess: () => {
        showToast({ message: MEETING_UPDATE_TEXT.MEETING_CANCELLED(meetingNo) });
        leaveToMeeting();
      },
      onError: (error) => {
        if (isMeetingNotUpdatableError(error)) return handleMeetingNotUpdatable();
        if (isMeetingNotFoundError(error)) return setIsMeetingNotFound(true);
        if (isClubMemberRequiredError(error) || isForbiddenError(error)) {
          setIsMeetingCancelAlertOpen(false);
          void club.refetch();
          return;
        }
        if (isClubClosedError(error)) setIsMeetingCancelAlertOpen(false);
        // 그 밖의 실패는 알럿을 닫지 않아 같은 자리에서 바로 다시 누를 수 있다
        showToast({ message: getClubClosedMessage(error) ?? MEETING_UPDATE_TEXT.MEETING_CANCEL_FAILED });
      },
    });
  };

  return (
    <ClubFrame clubId={clubId} isClubManagerRequired>
      {() => {
        if (!isFormReady || !meetingForm.data || !meeting.data) {
          return !isVoteFailed &&
            (meetingForm.isPending || meeting.isPending || (meetingForm.data && meeting.data)) ? (
            <ClubFrameSpinner />
          ) : null;
        }
        const { meetingNo, rsvpCount } = meeting.data;
        if (isPreparing) {
          return (
            <>
              <MeetingForm
                variant="openRsvp"
                clubId={clubId}
                meetingId={meetingId}
                title={MEETING_OPEN_RSVP_TEXT.TITLE(meetingNo)}
                meetingForm={meetingForm.data}
                initial={toMeetingOpenRsvpFormState(meeting.data, meetingForm.data, topCandidateBook)}
                cancelHref={ROUTES.MEETING(clubId, meetingId)}
                meetingRegisterReqId={meetingRegisterReqId}
                topCandidateBook={topCandidateBook}
                openRsvpMutation={openRsvpMutation}
                isLeaveWarningDisabled={isLeaving || isLeavingToClubHome || deleteMutation.isDeleting}
                footer={
                  <Button
                    ref={meetingDeleteRef}
                    type="button"
                    variant="link"
                    className={styles.meetingDelete}
                    disabled={isOpenRsvpUnsettled || isLeavingToClubHome}
                    onClick={() => setIsMeetingDeleteAlertOpen(true)}
                  >
                    {MEETING_OPEN_RSVP_TEXT.MEETING_DELETE}
                  </Button>
                }
                onForbidden={() => void club.refetch()}
                onMeetingFormStale={() => void meetingForm.refetch()}
                onMeetingNotFound={() => setIsMeetingNotFound(true)}
                onMeetingNotPreparing={() => setIsMeetingNotPreparing(true)}
                onClubClosed={leaveToClubHome}
              />
              <PreparingMeetingDeleteAlert
                meeting={meeting.data}
                deleteMutation={deleteMutation}
                isLeavingToClubHome={isLeavingToClubHome}
                isOpen={isMeetingDeleteAlertOpen}
                onClose={() => setIsMeetingDeleteAlertOpen(false)}
                onForbidden={() => void club.refetch()}
                onClubClosed={leaveToClubHome}
                onMeetingNotPreparing={handleDeleteNotPreparing}
                onFocusReturn={() => meetingDeleteRef.current?.focus()}
              />
            </>
          );
        }
        return (
          <>
            <MeetingForm
              variant="update"
              clubId={clubId}
              title={MEETING_UPDATE_TEXT.TITLE(meetingNo)}
              meetingForm={meetingForm.data}
              initial={toMeetingUpdateFormState(meeting.data, meetingForm.data.clubType)}
              cancelHref={ROUTES.MEETING(clubId, meetingId)}
              meeting={meeting.data}
              updateMutation={updateMutation}
              refetchMeeting={async () => (await meeting.refetch()).data}
              footer={
                <Button
                  type="button"
                  variant="link"
                  className={styles.meetingCancel}
                  disabled={updateMutation.isPending || cancelMutation.isPending}
                  onClick={() => setIsMeetingCancelAlertOpen(true)}
                >
                  {MEETING_UPDATE_TEXT.MEETING_CANCEL}
                </Button>
              }
              onForbidden={() => void club.refetch()}
              onMeetingFormStale={() => void meetingForm.refetch()}
              onMeetingNotFound={() => setIsMeetingNotFound(true)}
              onMeetingNotUpdatable={handleMeetingNotUpdatable}
            />
            <MeetingCancelAlert
              isOpen={isMeetingCancelAlertOpen}
              meetingNo={meetingNo}
              rsvpCount={rsvpCount}
              isPending={cancelMutation.isPending}
              onClose={() => setIsMeetingCancelAlertOpen(false)}
              onConfirm={handleMeetingCancelConfirm}
            />
          </>
        );
      }}
    </ClubFrame>
  );
}
