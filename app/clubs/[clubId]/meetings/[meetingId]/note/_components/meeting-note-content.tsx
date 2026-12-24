'use client';

import { notFound } from 'next/navigation';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useMeetingNote } from '@/hooks/queries/record/use-record-queries';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError, isMeetingNotFoundError } from '@/services/club';

import { NotFoundView } from '../../../../../../_components/not-found-view';
import { ClubFrame, ClubFrameMobileHeader } from '../../../../_components/club-frame';
import { FormCancelAlert } from '../../../../_components/form-cancel-alert';
import { CLUB_FRAME_TEXT } from '../../../../constants';
import { MEETING_NOTE_TEXT } from '../constants';
import type { MeetingNoteContentProps } from '../types';
import { MeetingNoteView } from './meeting-note-view';
import { useMeetingNoteSummaryForm } from './use-meeting-note-summary-form';

const styles = {
  sectionState: 'mx-auto w-full max-md:px-5 max-md:pt-6 md:max-w-240 md:pt-10',
} as const;

export function MeetingNoteContent({ clubId, meetingId }: MeetingNoteContentProps) {
  const { showToast } = useToast();
  // 아래 ClubFrame 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않아 다시 그려지지 않을 수 있으므로 여기서 꺼낸다
  const { data: meetingNote, error, refetch } = useMeetingNote(clubId, meetingId);
  const { summaryFormProps, isChanged, openForm, cancelAlertProps } = useMeetingNoteSummaryForm({
    clubId,
    meetingId,
    meetingNote,
    refetch,
  });
  const isClubMemberRequired = isClubMemberRequiredError(error);
  const isMeetingNotFound = isMeetingNotFoundError(error);
  useLeaveWarning(isChanged && !isClubMemberRequired && !isMeetingNotFound, { isLinkIncluded: true });

  if (isClubMemberRequired) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
      </>
    );
  }
  if (isMeetingNotFound) notFound();

  const handleLinkCopy = () => {
    navigator.clipboard.writeText(`${window.location.origin}${ROUTES.MEETING_NOTE(clubId, meetingId)}`).then(
      () => showToast({ message: MEETING_NOTE_TEXT.LINK_COPIED }),
      () => showToast({ message: COMMON_MESSAGE.REQ_FAILED })
    );
  };

  const renderSectionState = () => {
    if (error === null) return <SectionSkeleton variant="card" />;
    return isUnauthorizedError(error) ? null : <SectionFailed onRetry={() => void refetch()} />;
  };

  return (
    <>
      <ClubFrame clubId={clubId} isClubHeaderMobileHidden>
        {({ clubClosed }) =>
          meetingNote === undefined ? (
            <>
              <ClubFrameMobileHeader clubId={clubId} />
              <div className={styles.sectionState}>{renderSectionState()}</div>
            </>
          ) : (
            <MeetingNoteView
              clubId={clubId}
              isClubClosed={clubClosed}
              meetingNote={meetingNote}
              summaryFormProps={summaryFormProps}
              onSummaryFormOpen={openForm}
              onLinkCopy={handleLinkCopy}
            />
          )
        }
      </ClubFrame>
      <FormCancelAlert {...cancelAlertProps} />
    </>
  );
}
