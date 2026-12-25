import Link from 'next/link';

import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import type { BookRecordMeetingResponse } from '@/services/record';

import { BOOK_RECORD_TEXT } from '../constants';
import type { BookRecordViewProps } from '../types';
import { BookRecordHeader } from './book-record-header';
import { BookRecordMeetingSection } from './book-record-meeting-section';
import { BookRecordMessageBox } from './book-record-message-box';

const styles = {
  empty: 'max-md:mx-5 max-md:mb-6',
} as const;

const hasMyRecord = ({ hasMyPresentation, myReflectionText, questionList }: BookRecordMeetingResponse): boolean =>
  hasMyPresentation || myReflectionText !== null || questionList.some(({ myAnswerText }) => myAnswerText !== null);

export function BookRecordView({ bookRecord }: BookRecordViewProps) {
  const { bookTitle, bookAuthor, publisherName, bookCoverUri, meetingList } = bookRecord;
  const isEmpty = !meetingList.some(hasMyRecord);
  const latestJoinedClubMeeting = meetingList.find(({ clubLeft }) => !clubLeft);

  return (
    <>
      <BookRecordHeader
        bookTitle={bookTitle}
        bookAuthor={bookAuthor}
        publisherName={publisherName}
        bookCoverUri={bookCoverUri}
        attendedMeetingCount={meetingList.length}
      />
      {isEmpty ? (
        <SectionEmpty
          title={BOOK_RECORD_TEXT.EMPTY}
          action={
            latestJoinedClubMeeting && (
              <Button asChild variant="secondary">
                <Link href={ROUTES.MEETING(latestJoinedClubMeeting.clubId, latestJoinedClubMeeting.meetingId)}>
                  {BOOK_RECORD_TEXT.MEETING_LINK}
                </Link>
              </Button>
            )
          }
          className={styles.empty}
        />
      ) : (
        meetingList.map((meeting) => <BookRecordMeetingSection key={meeting.meetingId} meeting={meeting} />)
      )}
      <BookRecordMessageBox isMeetingNoteLinkVisible={!isEmpty && latestJoinedClubMeeting !== undefined} />
    </>
  );
}
