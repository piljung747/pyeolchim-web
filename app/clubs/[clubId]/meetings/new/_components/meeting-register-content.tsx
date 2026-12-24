'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { useMeetingForm, useRegisterMeeting } from '@/hooks/queries/club/use-meeting-queries';
import { useInitialDataReady } from '@/hooks/use-initial-data-ready';
import { isUnauthorizedError } from '@/services/auth';
import { isClubManager, isClubMemberRequiredError, isForbiddenError } from '@/services/club';
import { getKstNow } from '@/shared/lib/kst-dtm';

import { NotFoundView } from '../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameSpinner } from '../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../constants';
import { MeetingForm, toMeetingRegisterFormState } from '../../_components/meeting-form/meeting-form';
import { useTopCandidateBook } from '../../_components/meeting-form/use-top-candidate-book';
import { MEETING_REGISTER_TEXT } from '../constants';
import type { MeetingRegisterContentProps } from '../types';

export function MeetingRegisterContent({ clubId, voteCandidateParams }: MeetingRegisterContentProps) {
  const router = useRouter();
  const club = useClub(clubId);
  const isManager = club.data !== undefined && isClubManager(club.data.myMemberRole);
  const isClubClosed = isManager && club.data.clubClosed;
  const meetingForm = useMeetingForm(clubId, { enabled: isManager && !isClubClosed });
  const isMeetingFormReady = useInitialDataReady([meetingForm]);
  const {
    topCandidateBook,
    isReady: isTopCandidateBookReady,
    isClubMemberRequired: isVoteClubMemberRequired,
    isFailed: isVoteFailed,
    failedDtm: voteFailedDtm,
  } = useTopCandidateBook(clubId, voteCandidateParams, { enabled: isManager && !isClubClosed });
  const registerMutation = useRegisterMeeting(clubId);
  const { showToast } = useToast();
  // 화면을 열 때 한 번 만든다. 결과를 모르는 요청을 다시 낼 때 같은 번호를 실어야 서버가 한 번만 만든다
  const [meetingRegisterReqId] = useState(() => crypto.randomUUID());
  const isClubMemberRequired = isClubMemberRequiredError(meetingForm.error) || isVoteClubMemberRequired;
  const isForbidden = isForbiddenError(meetingForm.error);
  const meetingFormFailedDtm =
    meetingForm.isError &&
    meetingForm.data === undefined &&
    !isClubMemberRequired &&
    !isForbidden &&
    !isUnauthorizedError(meetingForm.error)
      ? meetingForm.errorUpdatedAt
      : 0;
  const failedDtm = Math.max(meetingFormFailedDtm, voteFailedDtm);

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  useEffect(() => {
    if (isClubClosed) router.replace(ROUTES.CLUB_HOME(clubId));
  }, [isClubClosed, clubId, router]);

  if (isClubClosed) return null;
  // 모임 조회 뒤에 역할이 바뀌었으면 입력 화면 정보 조회가 먼저 거부를 알린다
  if (isClubMemberRequired) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;
  if (isForbidden) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MANAGER_REQUIRED} />;

  return (
    <ClubFrame clubId={clubId} isClubManagerRequired>
      {() => {
        if (!isMeetingFormReady || !isTopCandidateBookReady || !meetingForm.data) {
          return !isVoteFailed && (meetingForm.isPending || meetingForm.data) ? <ClubFrameSpinner /> : null;
        }
        const { clubType, nextMeetingNo } = meetingForm.data;
        return (
          <MeetingForm
            variant="register"
            clubId={clubId}
            title={
              clubType === 'ONE_TIME' ? MEETING_REGISTER_TEXT.ONE_TIME_CLUB_TITLE : MEETING_REGISTER_TEXT.TITLE(nextMeetingNo)
            }
            meetingForm={meetingForm.data}
            initial={toMeetingRegisterFormState(meetingForm.data, topCandidateBook, getKstNow())}
            cancelHref={ROUTES.MEETINGS(clubId)}
            meetingRegisterReqId={meetingRegisterReqId}
            topCandidateBook={topCandidateBook}
            registerMutation={registerMutation}
            onForbidden={() => void club.refetch()}
            onMeetingFormStale={() => void meetingForm.refetch()}
          />
        );
      }}
    </ClubFrame>
  );
}
