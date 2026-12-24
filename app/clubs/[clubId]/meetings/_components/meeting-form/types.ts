import type { ReactNode } from 'react';

import type { useOpenRsvp, useRegisterMeeting, useUpdateMeeting } from '@/hooks/queries/club/use-meeting-queries';
import type {
  BookItemResponse,
  ClubType,
  MeetingFieldErrorKey,
  MeetingFieldErrorMessages,
  MeetingFormResponse,
  MeetingMethod,
  MeetingResponse,
  PresenterCandidateResponse,
} from '@/services/club';

export type MeetingFormVariant = 'register' | 'update' | 'openRsvp';

// 칸에 보이는 그대로의 값이다. 책의 표지·출판사·출간년은 미리보기에만 쓰고 요청 본문에 싣지 않는다
export interface MeetingFormState {
  book: BookItemResponse | null;
  dt: string | null;
  startTm: string | null;
  endTm: string | null;
  meetingMethod: Exclude<MeetingMethod, 'BOTH'>;
  place: string;
  onlineUri: string;
  maxAttendeeCount: string;
  isMaxAttendeeCountUnlimited: boolean;
  rsvpDeadlineDt: string | null;
  rsvpDeadlineTm: string | null;
  presenterAccountId: number | null;
  notice: string;
}

export interface TopCandidateBook {
  voteQuestion: string;
  book: BookItemResponse;
}

interface MeetingFormBaseProps {
  clubId: number;
  title: string;
  meetingForm: MeetingFormResponse;
  // 마운트 때 한 번만 읽는다. 재조회가 일어나도 편집 중인 값을 덮지 않는다
  initial: MeetingFormState;
  cancelHref: string;
  footer?: ReactNode;
  // 저장 요청이 권한(200014·900005)으로 거부됐다. content 가 모임 조회를 다시 받아 권한 화면으로 바꾼다
  onForbidden: () => void;
  // 서버 거부를 칸 검사로 설명하지 못했다. 그 사이 발제자 후보가 떠났을 수 있어 입력 화면 정보를 다시 받는다
  onMeetingFormStale: () => void;
}

export type MeetingFormProps = MeetingFormBaseProps &
  (
    | {
        variant: 'register';
        meetingRegisterReqId: string;
        topCandidateBook: TopCandidateBook | null;
        registerMutation: ReturnType<typeof useRegisterMeeting>;
      }
    | {
        variant: 'update';
        meeting: MeetingResponse;
        updateMutation: ReturnType<typeof useUpdateMeeting>;
        // 200018 문구의 참석 수는 지금 값이어야 해서 상세를 다시 받는다. 받지 못하면 가진 값을 돌려준다
        refetchMeeting: () => Promise<MeetingResponse | undefined>;
        onMeetingNotFound: () => void;
        onMeetingNotUpdatable: () => void;
      }
    | {
        variant: 'openRsvp';
        meetingId: number;
        meetingRegisterReqId: string;
        topCandidateBook: TopCandidateBook | null;
        openRsvpMutation: ReturnType<typeof useOpenRsvp>;
        // 회차가 지워졌거나 응답이 이미 열려 화면을 옮길 때 이탈 경고가 막지 않게 한다
        isLeaveWarningDisabled: boolean;
        onMeetingNotFound: () => void;
        onMeetingNotPreparing: () => void;
        onClubClosed: () => void;
      }
  );

export interface MeetingFormViewProps {
  title: string;
  variant: MeetingFormVariant;
  form: MeetingFormState;
  clubType: ClubType;
  maxMemberCount: number;
  presenterCandidateList: PresenterCandidateResponse[];
  today: string;
  fieldErrors: MeetingFieldErrorMessages;
  sameTmMeetingNo: number | null;
  // 책 칸의 책이 투표에서 가져온 책일 때만 그 투표의 질문이다
  voteQuestion: string | null;
  isInputDisabled: boolean;
  isSubmittable: boolean;
  isSubmitting: boolean;
  submitReason: string | null;
  cancelHref: string;
  footer?: ReactNode;
  onFormChange: (patch: Partial<MeetingFormState>) => void;
  onFieldTouch: (fieldKey: MeetingFieldErrorKey) => void;
  onBookSearchClick: () => void;
  onSubmit: () => void;
}

export interface BookFieldProps {
  book: BookItemResponse | null;
  isInvalid: boolean;
  disabled: boolean;
  onSearchClick: () => void;
  'aria-labelledby': string;
  'aria-describedby'?: string;
}

export interface BookRowProps {
  book: BookItemResponse;
  // 고른 줄을 남기지 않는 목록은 주지 않는다
  isSelected?: boolean;
  onSelect: (book: BookItemResponse) => void;
}

export interface BookSearchPanelProps {
  queryPlaceholder?: string;
  toBookCountText?: (bookCount: number) => string;
  manualAuthorHelp?: string;
  // 결과 목록과 [더 보기] 를 세 줄 높이 안에서 스크롤한다
  isResultScrollable?: boolean;
  // 책을 고른 뒤에도 남아 있는 화면만 준다. 아직 고르지 않았으면 null 이다
  selectedBook?: BookItemResponse | null;
  // children 의 칸도 함께 막는다
  disabled?: boolean;
  children?: ReactNode;
  onSelect: (book: BookItemResponse) => void;
}

export interface BookSearchDialogProps extends Pick<BookSearchPanelProps, 'manualAuthorHelp'> {
  onSelect: (book: BookItemResponse) => void;
  onClose: () => void;
}

export interface MeetingRsvpDeadlineFieldProps {
  id: string;
  dt: string | null;
  tm: string | null;
  today: string;
  disabled: boolean;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
  onChange: (patch: Pick<Partial<MeetingFormState>, 'rsvpDeadlineDt' | 'rsvpDeadlineTm'>) => void;
  onClose: () => void;
}
