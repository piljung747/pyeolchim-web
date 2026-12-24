import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import {
  useIsMeetingNoteOutdated,
  useRefetchMeetingNote,
  useUpdateMeetingNoteSummary,
} from '@/hooks/queries/record/use-record-queries';
import { focusFirst, useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { isFocusLost, useReturnFocus } from '@/hooks/use-return-focus';
import { useSingleRequest } from '@/hooks/use-single-request';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError, isMeetingNotFoundError, isUnknownResultError } from '@/services/club';
import { getRecordErrorMessage, type MeetingNoteSummaryUpdateRequest } from '@/services/record';
import { isBlankText } from '@/shared/lib/blank-text';

import { MEETING_NOTE_ID, MEETING_NOTE_SUMMARY_TEXT } from '../constants';
import type {
  MeetingNoteSummaryFormProps,
  MeetingNoteSummaryFormState,
  UseMeetingNoteSummaryFormParams,
} from '../types';
import {
  isMeetingNoteSummaryFormChanged,
  isNoteSummarySaved,
  toMeetingNoteSummaryFormState,
} from './meeting-note-summary-form-state';

// 입력칸이 닫히면 [저장] 이 없어 여는 버튼으로 물러난다. 끝난 모임에는 여는 버튼도 없다
const getFocusElementList = () =>
  [
    MEETING_NOTE_ID.SUMMARY_SUBMIT,
    MEETING_NOTE_ID.SUMMARY_UPDATE,
    MEETING_NOTE_ID.SUMMARY_REGISTER,
    MEETING_NOTE_ID.CONTENT,
  ].map((id) => document.getElementById(id));

const focusAfterCancelAlert = () =>
  focusFirst([document.getElementById(MEETING_NOTE_ID.SUMMARY_CANCEL), ...getFocusElementList()]);

// 로그인 화면·모임원 전용 화면·없는 페이지 화면이 이유를 보이는 오류에는 토스트를 띄우지 않는다
const isMeetingNoteInaccessibleError = (error: unknown): boolean =>
  isUnauthorizedError(error) || isClubMemberRequiredError(error) || isMeetingNotFoundError(error);

export const useMeetingNoteSummaryForm = ({
  clubId,
  meetingId,
  meetingNote,
  refetch,
}: UseMeetingNoteSummaryFormParams) => {
  const { showToast } = useToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const isMeetingNoteOutdated = useIsMeetingNoteOutdated(clubId, meetingId);
  const refetchMeetingNote = useRefetchMeetingNote(clubId, meetingId);
  const singleRequest = useSingleRequest();
  const [openedForm, setOpenedForm] = useState<MeetingNoteSummaryFormState | null>(null);
  const [isCancelAlertOpen, setIsCancelAlertOpen] = useState(false);
  const [isCheckingSaved, setIsCheckingSaved] = useState(false);
  const isUnmountedRef = useRef(false);

  const patchForm = (patch: Partial<MeetingNoteSummaryFormState>) =>
    setOpenedForm((current) => (current === null ? null : { ...current, ...patch }));

  const updateMutation = useUpdateMeetingNoteSummary(clubId, meetingId, {
    onSaved: () => patchForm({ isSaved: true }),
  });

  // 끝난 모임이 되거나 모임 관리자가 아니게 되면 다시 받은 노트가 입력칸을 치운다
  const form = meetingNote?.noteSummaryWritable ? openedForm : null;
  const isFormOpen = form !== null;
  const isFormBlocked = openedForm !== null && meetingNote?.noteSummaryWritable === false;
  const isChanged = form !== null && !form.isSaved && isMeetingNoteSummaryFormChanged(form);
  const isSubmitting = updateMutation.isPending || isCheckingSaved;

  const rememberSubmitButton = useReturnFocus(isSubmitting, () => {});
  const requestFocus = useFocusAfterRender(getFocusElementList);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  // 저장과 취소뿐 아니라 다시 받은 노트가 치울 때도 닫히므로, 닫히는 때를 한 곳에서 본다
  useEffect(() => {
    if (!isFormOpen) return;
    return () => {
      if (isFocusLost()) focusFirst(getFocusElementList());
    };
  }, [isFormOpen]);

  const closeForm = () => {
    hideUnknownResultToast();
    setIsCancelAlertOpen(false);
    setOpenedForm(null);
  };

  // 가리기만 하면 권한이 돌아왔을 때 쓰던 글과 함께 저절로 열린다
  const closeBlockedForm = useEffectEvent(closeForm);

  useEffect(() => {
    if (isFormBlocked) closeBlockedForm();
  }, [isFormBlocked]);

  // 저장됐을 수 있는 정리를 옛 글로 열면, 다시 저장할 때 서버의 새 글을 덮는다
  const openFormAfterRefetch = async (): Promise<void> => {
    if (!singleRequest.start()) return;
    try {
      const { noteSummary, noteSummaryWritable } = await refetchMeetingNote();
      if (isUnmountedRef.current || !noteSummaryWritable) return;
      setOpenedForm(toMeetingNoteSummaryFormState(noteSummary));
    } catch (error) {
      if (isUnmountedRef.current || isMeetingNoteInaccessibleError(error)) return;
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    } finally {
      singleRequest.finish();
    }
  };

  const openForm = () => {
    closeForm();
    if (isMeetingNoteOutdated()) return void openFormAfterRefetch();
    setOpenedForm(toMeetingNoteSummaryFormState(meetingNote?.noteSummary ?? null));
  };

  const finishSave = () => {
    closeForm();
    showToast({ message: MEETING_NOTE_SUMMARY_TEXT.SAVED });
  };

  // 저장을 다시 내면 그 사이 다른 모임 관리자가 고친 정리를 말없이 덮으므로 조회로만 확인한다
  const checkSaved = async (body: MeetingNoteSummaryUpdateRequest): Promise<void> => {
    if (!singleRequest.start()) return;
    hideUnknownResultToast();
    setIsCheckingSaved(true);
    try {
      const { noteSummary } = await refetchMeetingNote();
      if (isUnmountedRef.current) return;
      if (isNoteSummarySaved(body, noteSummary)) return finishSave();
      patchForm({ unknownResultBody: null });
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      requestFocus();
    } catch (error) {
      if (isUnmountedRef.current || isMeetingNoteInaccessibleError(error)) return;
      showUnknownResultToast(() => void checkSaved(body));
      requestFocus();
    } finally {
      singleRequest.finish();
      setIsCheckingSaved(false);
    }
  };

  const handleSubmit = (body: MeetingNoteSummaryUpdateRequest, event: MouseEvent<HTMLButtonElement>) => {
    if (form === null) return;
    rememberSubmitButton(event);
    // 다른 토스트가 [다시 확인] 을 밀어냈어도 이 버튼으로 확인할 수 있다
    if (form.unknownResultBody !== null) return void checkSaved(form.unknownResultBody);
    // 앞의 저장이 됐는지 모르면 처음 글로 되돌린 것도 서버에는 바꾼 것일 수 있다
    if (!isChanged && !form.hasUnknownResult) return closeForm();
    if (!singleRequest.start()) return;
    updateMutation.mutate(body, {
      onSuccess: finishSave,
      onError: (error) => {
        if (isUnknownResultError(error)) {
          patchForm({ unknownResultBody: body, hasUnknownResult: true });
          return showUnknownResultToast(() => void checkSaved(body));
        }
        if (isMeetingNoteInaccessibleError(error)) return;
        showToast({ message: getRecordErrorMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
      },
      onSettled: singleRequest.finish,
    });
  };

  const leaveForm = () => {
    closeForm();
    if (form?.hasUnknownResult) void refetch();
  };

  const summaryFormProps: MeetingNoteSummaryFormProps | null = form && {
    summaryText: form.summaryText,
    isInputDisabled: isSubmitting || form.unknownResultBody !== null,
    // 이미 쓴 정리를 비우는 것은 지우는 저장이라 막지 않는다
    isSubmitDisabled: form.initialSummaryText === '' && isBlankText(form.summaryText),
    isSubmitting,
    onSummaryTextChange: (summaryText) => patchForm({ summaryText }),
    onSubmit: handleSubmit,
    onCancel: () => (isChanged ? setIsCancelAlertOpen(true) : leaveForm()),
  };

  return {
    summaryFormProps,
    isChanged,
    openForm,
    cancelAlertProps: {
      isOpen: isCancelAlertOpen && isFormOpen,
      isPending: isSubmitting,
      onClose: () => setIsCancelAlertOpen(false),
      onConfirm: leaveForm,
      onFocusReturn: focusAfterCancelAlert,
    },
  };
};
