'use client';

import { notFound, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { Button } from '@/components/ui/button';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import {
  useCancelMeeting,
  useMeeting,
  useMeetingForm,
  useUpdateMeeting,
} from '@/hooks/queries/club/use-meeting-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  getClubClosedMessage,
  isClubClosedError,
  isClubManager,
  isClubMemberRequiredError,
  isForbiddenError,
  isMeetingNotFoundError,
  isMeetingNotUpdatableError,
  type MeetingStat,
} from '@/services/club';

import { NotFoundView } from '../../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameSpinner } from '../../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../../constants';
import { MeetingForm, toMeetingUpdateFormState } from '../../../_components/meeting-form/meeting-form';
import { MEETING_UPDATE_TEXT } from '../constants';
import type { MeetingUpdateContentProps } from '../types';
import { MeetingCancelAlert } from './meeting-cancel-alert';

const UPDATABLE_MEETING_STAT_LIST: readonly MeetingStat[] = ['RSVP_OPEN', 'RSVP_CLOSED'];

const styles = {
  meetingCancel: 'self-start px-0 text-label-14-medium text-text-danger',
} as const;

export function MeetingUpdateContent({ clubId, meetingId }: MeetingUpdateContentProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const club = useClub(clubId);
  const isManager = club.data !== undefined && isClubManager(club.data.myMemberRole);
  const meetingForm = useMeetingForm(clubId, { enabled: isManager });
  const meeting = useMeeting(clubId, meetingId);
  const updateMutation = useUpdateMeeting(clubId, meetingId);
  const cancelMutation = useCancelMeeting(clubId, meetingId);
  // 저장·취소 뒤 상세 캐시를 지우면 화면이 상세를 다시 받는다. 그 값으로 '고칠 수 없어요' 화면이 이동 직전에 비치지 않게 막는다
  const [isLeaving, setIsLeaving] = useState(false);
  const [isMeetingNotFound, setIsMeetingNotFound] = useState(false);
  const [isMeetingCancelAlertOpen, setIsMeetingCancelAlertOpen] = useState(false);

  const queryError = meetingForm.error ?? meeting.error;
  const isClubMemberRequired = isClubMemberRequiredError(queryError);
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
  const failedDtm = Math.max(meetingFormFailedDtm, meetingFailedDtm);

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  if (isMeetingNotFound || isMeetingNotFoundError(meeting.error)) notFound();
  if (isClubMemberRequired) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;
  if (isForbidden) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MANAGER_REQUIRED} />;
  if (
    isManager &&
    !isLeaving &&
    meeting.data !== undefined &&
    !UPDATABLE_MEETING_STAT_LIST.includes(meeting.data.meetingStat)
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
        if (!meetingForm.data || !meeting.data) {
          return meetingForm.isPending || meeting.isPending ? <ClubFrameSpinner /> : null;
        }
        const { meetingNo, rsvpCount } = meeting.data;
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
