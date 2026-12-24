'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { ROUTES } from '@/constants/routes';
import { saveInviteShareClubId } from '@/features/club';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import {
  CLUB_ERROR_CODE,
  MEETING_FIELD_ERROR_MESSAGE,
  getClubClosedMessage,
  getDefaultRsvpDeadlineDtm,
  getErrorCode,
  getMeetingFieldErrorMessages,
  getMeetingSchema,
  isBadRequestError,
  isClubClosedError,
  isClubMemberRequiredError,
  isForbiddenError,
  isMeetingNotFoundError,
  isMeetingNotPreparingError,
  isMeetingNotUpdatableError,
  isUnknownResultError,
  type BookItemResponse,
  type ClubType,
  type MeetingFieldErrorKey,
  type MeetingFieldErrorMessages,
  type MeetingFormResponse,
  type MeetingFormValues,
  type MeetingRegisterRequest,
  type MeetingResponse,
  type MeetingSchemaParams,
  type MeetingUpdateRequest,
} from '@/services/club';
import { getKstNow } from '@/shared/lib/kst-dtm';

import { BookSearchDialog } from './book-search-dialog';
import { MEETING_FORM_TEXT } from './constants';
import { MeetingFormView } from './meeting-form-view';
import type { MeetingFormProps, MeetingFormState, TopCandidateBook } from './types';

// 이유 한 줄은 화면 위에서부터 맞지 않은 첫 칸 하나를 고른다
const FIELD_ERROR_KEY_ORDER: readonly MeetingFieldErrorKey[] = [
  'bookTitle',
  'startDtm',
  'endDtm',
  'place',
  'onlineUri',
  'maxAttendeeCount',
  'rsvpDeadlineDtm',
];

// 칸을 고치면 그 칸에 붙은 서버 오류 문구를 지운다. 시작이 바뀌면 끝·응답 마감의 판정도 바뀐다
const FORM_KEY_TO_FIELD_ERROR_KEY_LIST: Partial<Record<keyof MeetingFormState, readonly MeetingFieldErrorKey[]>> = {
  book: ['bookTitle'],
  dt: ['startDtm', 'endDtm', 'rsvpDeadlineDtm'],
  startTm: ['startDtm', 'endDtm', 'rsvpDeadlineDtm'],
  endTm: ['endDtm'],
  meetingMethod: ['place', 'onlineUri'],
  place: ['place'],
  onlineUri: ['onlineUri'],
  maxAttendeeCount: ['maxAttendeeCount'],
  isMaxAttendeeCountUnlimited: ['maxAttendeeCount'],
  rsvpDeadlineDt: ['rsvpDeadlineDtm'],
  rsvpDeadlineTm: ['rsvpDeadlineDtm'],
};

const ATTENDEE_COUNT_PATTERN = /^\d+$/;

// 일시는 한국 벽시계 19자 문자열로만 합치고 자른다. Date 로 바꾸지 않는다
const toDtm = (dt: string | null, tm: string | null): string | null => (dt === null || tm === null ? null : `${dt}T${tm}:00`);

const splitDtm = (dtm: string | null): { dt: string | null; tm: string | null } => ({
  dt: dtm === null ? null : dtm.slice(0, 10),
  tm: dtm === null ? null : dtm.slice(11, 16),
});

const toMeetingFormValues = (form: MeetingFormState, clubType: ClubType): MeetingFormValues => {
  const isOffline = form.meetingMethod === 'OFFLINE';
  const trimmedMaxAttendeeCount = form.maxAttendeeCount.trim();
  return {
    bookTitle: form.book?.bookTitle ?? null,
    bookAuthor: form.book?.bookAuthor ?? null,
    bookIsbn: form.book?.bookIsbn ?? null,
    startDtm: toDtm(form.dt, form.startTm),
    endDtm: toDtm(form.dt, form.endTm),
    rsvpDeadlineDtm: toDtm(form.rsvpDeadlineDt, form.rsvpDeadlineTm),
    meetingMethod: form.meetingMethod,
    place: isOffline ? form.place : null,
    onlineUri: isOffline ? null : form.onlineUri,
    maxAttendeeCount:
      clubType === 'ONE_TIME' || form.isMaxAttendeeCountUnlimited
        ? null
        : ATTENDEE_COUNT_PATTERN.test(trimmedMaxAttendeeCount)
          ? Number(trimmedMaxAttendeeCount)
          : Number.NaN,
    presenterAccountId: form.presenterAccountId,
    notice: form.notice,
  };
};

const findMyAccountId = ({ presenterCandidateList }: MeetingFormResponse): number | null =>
  presenterCandidateList.find(({ myself }) => myself)?.accountId ?? null;

export const toMeetingRegisterFormState = (
  meetingForm: MeetingFormResponse,
  topCandidateBook: TopCandidateBook | null,
  now: string
): MeetingFormState => {
  const start = splitDtm(meetingForm.startDtm);
  const rsvpDeadline = splitDtm(
    meetingForm.startDtm === null ? null : getDefaultRsvpDeadlineDtm(meetingForm.startDtm, now)
  );
  return {
    book: topCandidateBook?.book ?? null,
    dt: start.dt,
    startTm: start.tm,
    endTm: splitDtm(meetingForm.endDtm).tm,
    meetingMethod: meetingForm.meetingMethod,
    place: meetingForm.place ?? '',
    onlineUri: '',
    maxAttendeeCount: '',
    isMaxAttendeeCountUnlimited: true,
    rsvpDeadlineDt: rsvpDeadline.dt,
    rsvpDeadlineTm: rsvpDeadline.tm,
    presenterAccountId: findMyAccountId(meetingForm),
    notice: '',
  };
};

// 저장된 회차의 책 칸은 저자만 보인다. 한 번 모임의 정원 응답은 모임 정원이라 폼 값으로 옮기지 않는다
export const toMeetingUpdateFormState = (meeting: MeetingResponse, clubType: ClubType): MeetingFormState => {
  const start = splitDtm(meeting.startDtm);
  const rsvpDeadline = splitDtm(meeting.rsvpDeadlineDtm);
  const hasMaxAttendeeCount = clubType === 'REGULAR' && meeting.maxAttendeeCount !== null;
  return {
    book:
      meeting.bookTitle === null
        ? null
        : {
            bookTitle: meeting.bookTitle,
            bookAuthor: meeting.bookAuthor,
            bookIsbn: meeting.bookIsbn,
            bookCoverUri: meeting.bookCoverUri,
            publisherName: null,
            publishYear: null,
          },
    dt: start.dt,
    startTm: start.tm,
    endTm: splitDtm(meeting.endDtm).tm,
    meetingMethod: meeting.meetingMethod,
    place: meeting.place ?? '',
    onlineUri: meeting.onlineUri ?? '',
    maxAttendeeCount: hasMaxAttendeeCount ? String(meeting.maxAttendeeCount) : '',
    isMaxAttendeeCountUnlimited: !hasMaxAttendeeCount,
    rsvpDeadlineDt: rsvpDeadline.dt,
    rsvpDeadlineTm: rsvpDeadline.tm,
    presenterAccountId: meeting.presenterAccountId,
    notice: meeting.notice ?? '',
  };
};

// 준비 중 회차에는 발제자가 없어 화면을 연 모임 관리자로 채운다
export const toMeetingOpenRsvpFormState = (
  meeting: MeetingResponse,
  meetingForm: MeetingFormResponse,
  topCandidateBook: TopCandidateBook | null
): MeetingFormState => ({
  ...toMeetingUpdateFormState(meeting, meetingForm.clubType),
  ...(topCandidateBook !== null && { book: topCandidateBook.book }),
  presenterAccountId: findMyAccountId(meetingForm),
});

// 책이 없는 회차는 준비 중뿐이고 수정 화면은 준비 중 회차를 열지 않으므로, 빈 제목은 타입만 맞춘다
const toMeetingUpdateRequest = (meeting: MeetingResponse, clubType: ClubType): MeetingUpdateRequest => ({
  bookTitle: meeting.bookTitle ?? '',
  bookAuthor: meeting.bookAuthor,
  bookIsbn: meeting.bookIsbn,
  startDtm: meeting.startDtm,
  endDtm: meeting.endDtm,
  rsvpDeadlineDtm: meeting.rsvpDeadlineDtm,
  meetingMethod: meeting.meetingMethod,
  place: meeting.place,
  onlineUri: meeting.onlineUri,
  maxAttendeeCount: clubType === 'ONE_TIME' ? null : meeting.maxAttendeeCount,
  presenterAccountId: meeting.presenterAccountId,
  notice: meeting.notice,
});

const isSameBook = (a: BookItemResponse | null, b: BookItemResponse | null) =>
  a === b ||
  (a !== null && b !== null && a.bookTitle === b.bookTitle && a.bookAuthor === b.bookAuthor && a.bookIsbn === b.bookIsbn);

const isMeetingFormStateChanged = (form: MeetingFormState, initial: MeetingFormState) =>
  (Object.keys(initial) as (keyof MeetingFormState)[]).some((key) =>
    key === 'book' ? !isSameBook(form.book, initial.book) : form[key] !== initial[key]
  );

interface UnknownResultMeetingReq {
  body: MeetingRegisterRequest;
  // 성공 뒤 입력 화면 정보가 무효화돼 회차 번호가 바뀌므로, 첫 회차인지는 처음 제출한 때의 값으로 판정한다
  isFirstOneTimeMeeting: boolean;
}

export function MeetingForm(props: MeetingFormProps) {
  const { clubId, meetingForm, cancelHref, footer, onForbidden, onMeetingFormStale } = props;
  const { clubType, maxMemberCount } = meetingForm;
  const router = useRouter();
  const { showToast, hideToast } = useToast();
  const [initial] = useState(props.initial);
  // 만들기 성공 뒤 무효화로 다음 회차 번호가 먼저 바뀌어 이동 직전 제목이 깜빡이지 않게 처음 제목을 쓴다
  const [title] = useState(props.title);
  const [form, setForm] = useState(initial);
  // 사람이 고르지 않은 기본값이 이미 맞지 않으면(지난 응답 마감, 모임 정원보다 큰 직전 회차의 정원) 처음부터 칸 문구를 보인다
  const [touched, setTouched] = useState<Partial<Record<MeetingFieldErrorKey, true>>>(() => ({
    ...(props.variant !== 'update' && initial.rsvpDeadlineDt !== null && { rsvpDeadlineDtm: true }),
    ...(props.variant === 'openRsvp' && !initial.isMaxAttendeeCountUnlimited && { maxAttendeeCount: true }),
  }));
  const [serverFieldErrors, setServerFieldErrors] = useState<MeetingFieldErrorMessages>({});
  const [isBookSearchDialogOpen, setIsBookSearchDialogOpen] = useState(false);
  const [unknownResultMeetingReq, setUnknownResultMeetingReq] = useState<UnknownResultMeetingReq | null>(null);
  const [initialMeetingRequest] = useState(() =>
    props.variant === 'update' ? toMeetingUpdateRequest(props.meeting, clubType) : undefined
  );
  const unknownResultToastIdRef = useRef<number | null>(null);

  // 화면을 떠난 뒤의 [다시 확인] 은 이어 갈 화면이 없으므로 결과 모름 토스트를 함께 닫는다
  useEffect(
    () => () => {
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    },
    [hideToast]
  );

  const now = getKstNow();
  const schemaParams: MeetingSchemaParams = {
    now,
    clubType,
    maxMemberCount,
    attendeeCount: props.variant === 'update' ? props.meeting.attendeeCount : undefined,
    initial: initialMeetingRequest,
  };
  const values = toMeetingFormValues(form, clubType);
  const parsed = getMeetingSchema(schemaParams).safeParse(values);
  const formFieldErrors: MeetingFieldErrorMessages = parsed.success ? {} : getMeetingFieldErrorMessages(parsed.error);

  const visibleFieldErrors: MeetingFieldErrorMessages = {};
  for (const key of FIELD_ERROR_KEY_ORDER) {
    const message = serverFieldErrors[key] ?? (touched[key] ? formFieldErrors[key] : undefined);
    if (message !== undefined) visibleFieldErrors[key] = message;
  }

  // 예정 회차 목록에는 지금 준비하는 회차도 들어 있다
  const ownMeetingId = props.variant === 'openRsvp' ? props.meetingId : null;
  const sameTmMeetingNo =
    props.variant !== 'update' && values.startDtm !== null
      ? (meetingForm.upcomingMeetingList.find(
          ({ meetingId, startDtm }) => meetingId !== ownMeetingId && startDtm === values.startDtm
        )?.meetingNo ?? null)
      : null;

  const topCandidateBook = props.variant === 'update' ? null : props.topCandidateBook;
  const voteQuestion =
    topCandidateBook !== null && isSameBook(form.book, topCandidateBook.book) ? topCandidateBook.voteQuestion : null;

  const mutation =
    props.variant === 'update'
      ? props.updateMutation
      : props.variant === 'register'
        ? props.registerMutation
        : props.openRsvpMutation;
  const isSubmitting = mutation.isPending || mutation.isSuccess;
  const isUnknownResult = unknownResultMeetingReq !== null;
  const isInputDisabled = isSubmitting || isUnknownResult;
  const invalidFieldReason =
    props.variant === 'openRsvp' && form.book === null
      ? MEETING_FORM_TEXT.OPEN_RSVP_BOOK_REQUIRED
      : (FIELD_ERROR_KEY_ORDER.map((key) => formFieldErrors[key]).find((message) => message !== undefined) ?? null);
  const submitReason = isUnknownResult ? null : invalidFieldReason;

  const isLeaveWarningDisabled = props.variant === 'openRsvp' && props.isLeaveWarningDisabled;
  const { disableLeaveWarning } = useLeaveWarning(!isLeaveWarningDisabled && isMeetingFormStateChanged(form, initial));

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  // 900004 는 화면을 연 뒤 시각이 지난 경우에 주로 온다. 보낸 본문을 지금 한국 시각으로 다시 검사해 칸 문구를 고른다
  const showFieldErrorsAtNow = (body: MeetingUpdateRequest): boolean => {
    const recheck = getMeetingSchema({ ...schemaParams, now: getKstNow() }).safeParse(body);
    const messages = recheck.success ? {} : getMeetingFieldErrorMessages(recheck.error);
    if (Object.keys(messages).length === 0) return false;
    setServerFieldErrors(messages);
    return true;
  };

  const handleSaveError = (error: unknown, body: MeetingUpdateRequest) => {
    if (isClubMemberRequiredError(error) || isForbiddenError(error)) return onForbidden();
    const isBadRequest = isBadRequestError(error);
    if (isBadRequest && showFieldErrorsAtNow(body)) return;
    showToast({ message: getClubClosedMessage(error) ?? MEETING_FORM_TEXT.SUBMIT_FAILED[props.variant] });
    // 900004 가 칸 검사로 설명되지 않으면 그 사이 발제자 후보가 떠났을 수 있다
    if (isBadRequest) onMeetingFormStale();
  };

  const submitRegister = (body: MeetingRegisterRequest, isFirstOneTimeMeeting: boolean) => {
    if (props.variant === 'update') return;
    const registerMutation = props.variant === 'register' ? props.registerMutation : props.openRsvpMutation;
    registerMutation.mutate(body, {
      onSuccess: ({ meetingId }) => {
        disableLeaveWarning();
        hideUnknownResultToast();
        if (isFirstOneTimeMeeting) saveInviteShareClubId(clubId);
        router.push(ROUTES.MEETING(clubId, meetingId));
      },
      onError: (error) => {
        if (isUnknownResultError(error)) {
          setUnknownResultMeetingReq({ body, isFirstOneTimeMeeting });
          hideUnknownResultToast();
          unknownResultToastIdRef.current = showToast({
            variant: 'unknownResult',
            onRetry: () => submitRegister(body, isFirstOneTimeMeeting),
          });
          return;
        }
        // 봉투를 받았으면 서버가 판정을 끝낸 것이라 입력을 풀고 같은 번호로 다시 낼 수 있다
        setUnknownResultMeetingReq(null);
        hideUnknownResultToast();
        if (getErrorCode(error) === CLUB_ERROR_CODE.ONE_TIME_CLUB_MEETING_ALREADY_EXISTS) {
          showToast({ message: MEETING_FORM_TEXT.ONE_TIME_CLUB_MEETING_ALREADY_EXISTS });
          return;
        }
        if (props.variant === 'openRsvp') {
          if (isMeetingNotFoundError(error)) return props.onMeetingNotFound();
          if (isMeetingNotPreparingError(error)) return props.onMeetingNotPreparing();
          if (isClubClosedError(error)) return props.onClubClosed();
        }
        handleSaveError(error, body);
      },
    });
  };

  const submitUpdate = (body: MeetingUpdateRequest) => {
    if (props.variant !== 'update') return;
    const { meeting, refetchMeeting, onMeetingNotFound, onMeetingNotUpdatable } = props;
    const showAttendeeCountError = (attendeeCount: number) =>
      setServerFieldErrors((current) => ({
        ...current,
        maxAttendeeCount: MEETING_FIELD_ERROR_MESSAGE.MAX_ATTENDEE_COUNT_BELOW_ATTENDEE_COUNT(attendeeCount),
      }));
    props.updateMutation.mutate(body, {
      onSuccess: () => {
        disableLeaveWarning();
        router.push(ROUTES.MEETING(clubId, meeting.meetingId));
      },
      onError: (error) => {
        if (isMeetingNotFoundError(error)) return onMeetingNotFound();
        if (isMeetingNotUpdatableError(error)) return onMeetingNotUpdatable();
        // 화면을 연 뒤 참석자가 늘었을 수 있어 열 때의 참석 수가 아니라 다시 받은 참석 수로 문구를 채운다
        if (getErrorCode(error) === CLUB_ERROR_CODE.MAX_ATTENDEE_COUNT_BELOW_ATTENDEE_COUNT) {
          void refetchMeeting().then(
            (latestMeeting) => showAttendeeCountError((latestMeeting ?? meeting).attendeeCount),
            () => showAttendeeCountError(meeting.attendeeCount)
          );
          return;
        }
        handleSaveError(error, body);
      },
    });
  };

  const handleSubmit = () => {
    if (isSubmitting) return;
    if (unknownResultMeetingReq !== null) {
      return submitRegister(unknownResultMeetingReq.body, unknownResultMeetingReq.isFirstOneTimeMeeting);
    }
    if (!parsed.success) return;
    if (props.variant === 'update') return submitUpdate(parsed.data);
    submitRegister(
      { meetingRegisterReqId: props.meetingRegisterReqId, ...parsed.data },
      clubType === 'ONE_TIME' && meetingForm.nextMeetingNo === 1
    );
  };

  const handleFieldTouch = (fieldKey: MeetingFieldErrorKey) =>
    setTouched((current) => (current[fieldKey] ? current : { ...current, [fieldKey]: true }));

  // 만들기와 준비 화면은 날짜나 시작을 바꿀 때마다 응답 마감 기본값을 다시 채운다. 수정 화면은 바꾸지 않은 응답 마감을 그대로 둔다
  const handleFormChange = (patch: Partial<MeetingFormState>) => {
    const next = { ...form, ...patch };
    const changedKeyList = Object.keys(patch) as (keyof MeetingFormState)[];
    const isStartChanged = changedKeyList.includes('dt') || changedKeyList.includes('startTm');
    const startDtm = toDtm(next.dt, next.startTm);
    if (props.variant !== 'update' && isStartChanged && startDtm !== null) {
      const rsvpDeadline = splitDtm(getDefaultRsvpDeadlineDtm(startDtm, getKstNow()));
      next.rsvpDeadlineDt = rsvpDeadline.dt;
      next.rsvpDeadlineTm = rsvpDeadline.tm;
      handleFieldTouch('rsvpDeadlineDtm');
    }
    setForm(next);
    const clearedKeyList = changedKeyList.flatMap((key) => FORM_KEY_TO_FIELD_ERROR_KEY_LIST[key] ?? []);
    if (clearedKeyList.some((key) => serverFieldErrors[key] !== undefined)) {
      setServerFieldErrors((current) => {
        const nextErrors = { ...current };
        for (const key of clearedKeyList) delete nextErrors[key];
        return nextErrors;
      });
    }
  };

  const handleBookSelect = (book: BookItemResponse) => {
    handleFormChange({ book });
    setIsBookSearchDialogOpen(false);
  };

  const handleBookSearchDialogClose = () => {
    setIsBookSearchDialogOpen(false);
    handleFieldTouch('bookTitle');
  };

  return (
    <>
      <MeetingFormView
        title={title}
        variant={props.variant}
        form={form}
        clubType={clubType}
        maxMemberCount={maxMemberCount}
        presenterCandidateList={meetingForm.presenterCandidateList}
        today={now.slice(0, 10)}
        fieldErrors={visibleFieldErrors}
        sameTmMeetingNo={sameTmMeetingNo}
        voteQuestion={voteQuestion}
        isInputDisabled={isInputDisabled}
        isSubmittable={!isSubmitting && (isUnknownResult || parsed.success)}
        isSubmitting={isSubmitting}
        submitReason={submitReason}
        cancelHref={cancelHref}
        footer={footer}
        onFormChange={handleFormChange}
        onFieldTouch={handleFieldTouch}
        onBookSearchClick={() => setIsBookSearchDialogOpen(true)}
        onSubmit={handleSubmit}
      />
      {isBookSearchDialogOpen && (
        <BookSearchDialog onSelect={handleBookSelect} onClose={handleBookSearchDialogClose} />
      )}
    </>
  );
}
