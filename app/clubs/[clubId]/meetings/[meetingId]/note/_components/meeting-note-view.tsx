import Link from 'next/link';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { ROUTES } from '@/constants/routes';
import type { MeetingNoteResponse } from '@/services/record';

import { MEETING_NOTE_ID, MEETING_NOTE_TEXT } from '../constants';
import type { MeetingNoteViewProps } from '../types';
import { MeetingNoteEmpty } from './meeting-note-empty';
import { MeetingNoteHeader } from './meeting-note-header';
import { MeetingNoteMobileHeader } from './meeting-note-mobile-header';
import { MeetingNotePhotoSection } from './meeting-note-photo-section';
import { MeetingNoteQuestionSection } from './meeting-note-question-section';
import { MeetingNoteQuoteSection } from './meeting-note-quote-section';
import { MeetingNoteReflectionSection } from './meeting-note-reflection-section';
import { MeetingNoteSummarySection } from './meeting-note-summary-section';

const styles = {
  root: 'outline-none md:mx-auto md:flex md:w-full md:max-w-240 md:flex-col md:gap-10 md:pt-10',
  back: 'relative flex items-center gap-1 self-start rounded-sm text-body-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus max-md:hidden',
  backIcon: 'shrink-0 text-icon-secondary',
  empty: 'max-md:mx-5 max-md:mt-2',
  section:
    'max-md:gap-3 max-md:border-t-3 max-md:border-bg-sunken max-md:px-5 max-md:pt-6 max-md:pb-7 max-md:[&_h2]:text-label-17-bold',
} as const;

// photoCount 는 photoList 와 다른 때에 읽은 수라 어긋날 수 있어 쓰지 않는다
const isMeetingNoteEmpty = ({ presentation, noteSummary, reflectionList, photoList }: MeetingNoteResponse): boolean =>
  presentation === null && noteSummary === null && reflectionList.length === 0 && photoList.length === 0;

export function MeetingNoteView({
  clubId,
  isClubClosed,
  meetingNote,
  summaryFormProps,
  onSummaryFormOpen,
  onLinkCopy,
}: MeetingNoteViewProps) {
  const { meetingId, meetingNo, presentation, reflectionList, quoteList, photoCount, photoList } = meetingNote;
  const meetingHref = ROUTES.MEETING(clubId, meetingId);
  // 정리를 쓰는 사이에 기록과 사진이 모두 지워져도 쓰던 글을 지킨다
  const isEmpty = summaryFormProps === null && isMeetingNoteEmpty(meetingNote);
  const linkCopyHandler = isEmpty ? undefined : onLinkCopy;

  return (
    <>
      <MeetingNoteMobileHeader
        title={MEETING_NOTE_TEXT.TITLE(meetingNo)}
        backHref={meetingHref}
        onLinkCopy={linkCopyHandler}
      />
      <div id={MEETING_NOTE_ID.CONTENT} tabIndex={-1} className={styles.root}>
        <Link href={meetingHref} className={styles.back}>
          <ChevronLeftIcon variant="voteContent" className={styles.backIcon} />
          {MEETING_NOTE_TEXT.MEETING_NO(meetingNo)}
        </Link>
        <MeetingNoteHeader {...meetingNote} onLinkCopy={linkCopyHandler} />
        {isEmpty ? (
          <MeetingNoteEmpty
            recordRegisterAvailability={meetingNote.recordRegisterAvailability}
            recordRegisterHref={ROUTES.RECORD_REGISTER(clubId, meetingId)}
            className={styles.empty}
          />
        ) : (
          <>
            <MeetingNoteSummarySection
              noteSummary={meetingNote.noteSummary}
              isWritable={meetingNote.noteSummaryWritable}
              formProps={summaryFormProps}
              onFormOpen={onSummaryFormOpen}
            />
            {presentation !== null && (
              <MeetingNoteQuestionSection
                clubId={clubId}
                isClubClosed={isClubClosed}
                presentation={presentation}
                className={styles.section}
              />
            )}
            {reflectionList.length > 0 && (
              <MeetingNoteReflectionSection
                clubId={clubId}
                reflectionList={reflectionList}
                className={styles.section}
              />
            )}
            {quoteList.length > 0 && <MeetingNoteQuoteSection quoteList={quoteList} className={styles.section} />}
            {photoList.length > 0 && (
              <MeetingNotePhotoSection
                clubId={clubId}
                meetingId={meetingId}
                photoCount={photoCount}
                photoList={photoList}
                className={styles.section}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}
