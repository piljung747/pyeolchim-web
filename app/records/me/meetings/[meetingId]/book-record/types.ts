import type { BookRecordMeetingResponse, BookRecordQuestionResponse, BookRecordResponse } from '@/services/record';

export interface BookRecordContentProps {
  meetingId: number;
}

export interface BookRecordMobileHeaderProps {
  backHref: string;
}

export interface BookRecordViewProps {
  bookRecord: BookRecordResponse;
}

export interface BookRecordHeaderProps
  extends Pick<BookRecordResponse, 'bookTitle' | 'bookAuthor' | 'publisherName' | 'bookCoverUri'> {
  attendedMeetingCount: number;
}

export interface BookRecordMeetingSectionProps {
  meeting: BookRecordMeetingResponse;
}

export interface BookRecordQuestionBoxProps {
  question: BookRecordQuestionResponse;
  recordHref: string;
}

export interface BookRecordMessageBoxProps {
  isMeetingNoteLinkVisible: boolean;
}
