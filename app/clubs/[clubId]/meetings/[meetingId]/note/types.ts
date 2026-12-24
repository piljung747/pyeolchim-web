import type { MouseEvent } from 'react';

import type { useMeetingNote } from '@/hooks/queries/record/use-record-queries';
import type {
  MeetingNoteAnswerResponse,
  MeetingNotePhotoResponse,
  MeetingNotePresentationResponse,
  MeetingNoteQuestionResponse,
  MeetingNoteQuoteResponse,
  MeetingNoteReflectionResponse,
  MeetingNoteResponse,
  MeetingNoteSummaryResponse,
  MeetingNoteSummaryUpdateRequest,
} from '@/services/record';

export interface MeetingNoteContentProps {
  clubId: number;
  meetingId: number;
}

export interface MeetingNoteSummaryFormState {
  // 처음 쓰면 빈 문자열이다
  initialSummaryText: string;
  summaryText: string;
  // 결과를 모르는 동안 확인할 글이다
  unknownResultBody: MeetingNoteSummaryUpdateRequest | null;
  hasUnknownResult: boolean;
  isSaved: boolean;
}

export interface UseMeetingNoteSummaryFormParams {
  clubId: number;
  meetingId: number;
  meetingNote: MeetingNoteResponse | undefined;
  refetch: ReturnType<typeof useMeetingNote>['refetch'];
}

export interface MeetingNoteSummaryFormProps {
  summaryText: string;
  isInputDisabled: boolean;
  isSubmitDisabled: boolean;
  isSubmitting: boolean;
  onSummaryTextChange: (summaryText: string) => void;
  onSubmit: (body: MeetingNoteSummaryUpdateRequest, event: MouseEvent<HTMLButtonElement>) => void;
  onCancel: () => void;
}

export interface MeetingNoteViewProps {
  clubId: number;
  isClubClosed: boolean;
  meetingNote: MeetingNoteResponse;
  // 입력칸이 닫혀 있으면 null 이다
  summaryFormProps: MeetingNoteSummaryFormProps | null;
  onSummaryFormOpen: () => void;
  onLinkCopy: () => void;
}

export interface MeetingNoteMobileHeaderProps {
  title: string;
  backHref: string;
  onLinkCopy?: () => void;
}

export interface MeetingNoteHeaderProps
  extends Pick<
    MeetingNoteResponse,
    'meetingNo' | 'startDtm' | 'bookTitle' | 'bookAuthor' | 'bookCoverUri' | 'attendeeCount'
  > {
  onLinkCopy?: () => void;
}

export interface MeetingNoteEmptyProps extends Pick<MeetingNoteResponse, 'recordRegisterAvailability'> {
  recordRegisterHref: string;
  className?: string;
}

export interface MeetingNoteSummarySectionProps {
  noteSummary: MeetingNoteSummaryResponse | null;
  isWritable: boolean;
  formProps: MeetingNoteSummaryFormProps | null;
  onFormOpen: () => void;
}

export interface MeetingNoteSummaryBoxProps {
  noteSummary: MeetingNoteSummaryResponse;
}

export interface MeetingNoteQuestionSectionProps {
  clubId: number;
  isClubClosed: boolean;
  presentation: MeetingNotePresentationResponse;
  className?: string;
}

export interface MeetingNoteQuestionBoxProps {
  question: MeetingNoteQuestionResponse;
  recordHref: string;
  isClubClosed: boolean;
}

export interface MeetingNoteAnswerRowProps {
  answer: MeetingNoteAnswerResponse;
  recordHref: string;
  // 아래에 [답 모두 보기] 도 다른 답도 없는 줄이다
  isLast: boolean;
}

export interface MeetingNoteReflectionSectionProps {
  clubId: number;
  reflectionList: MeetingNoteReflectionResponse[];
  className?: string;
}

export interface MeetingNoteReflectionCardProps {
  reflection: MeetingNoteReflectionResponse;
  recordHref: string;
}

export interface MeetingNoteQuoteSectionProps {
  quoteList: MeetingNoteQuoteResponse[];
  className?: string;
}

export interface MeetingNotePhotoSectionProps {
  clubId: number;
  meetingId: number;
  photoCount: number;
  photoList: MeetingNotePhotoResponse[];
  className?: string;
}
