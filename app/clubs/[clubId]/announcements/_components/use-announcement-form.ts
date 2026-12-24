import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import {
  useAnnouncementChange,
  useIsAnnouncementsInvalidated,
  useRegisterAnnouncement,
  useUpdateAnnouncement,
} from '@/hooks/queries/club/use-announcement-queries';
import { useSingleRequest } from '@/hooks/use-single-request';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import {
  isAnnouncementRegisterRejectedError,
  isUnknownResultError,
  type AnnouncementRegisterRequest,
  type AnnouncementUpdateRequest,
} from '@/services/club';

import { ANNOUNCEMENT_ID, CLUB_ANNOUNCEMENTS_TEXT } from '../constants';
import type {
  AnnouncementFormProps,
  AnnouncementFormState,
  AnnouncementFormTarget,
  UseAnnouncementFormParams,
} from '../types';
import {
  getAnnouncementItemList,
  getRegisterFormState,
  getUpdateFormState,
  isAnnouncementFormChanged,
} from './announcement-form-state';
import { useAnnouncementErrorToast } from './use-announcement-error-toast';

export const useAnnouncementForm = ({
  clubId,
  data,
  fetchStatus,
  refetch,
  requestFocus,
  setFocusTarget,
}: UseAnnouncementFormParams) => {
  const { showToast } = useToast();
  const showAnnouncementErrorToast = useAnnouncementErrorToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const registerMutation = useRegisterAnnouncement(clubId);
  const updateMutation = useUpdateAnnouncement(clubId);
  const singleRequest = useSingleRequest();
  const isAnnouncementsInvalidated = useIsAnnouncementsInvalidated(clubId);
  const { isAnnouncementChanging, waitForAnnouncementChange } = useAnnouncementChange(clubId);
  const [form, setForm] = useState<AnnouncementFormState | null>(null);
  // 알럿에서 [나가기] 를 누른 뒤 열 상자다. 닫기만 하면 target 이 null 이다
  const [cancelAlert, setCancelAlert] = useState<{ target: AnnouncementFormTarget | null } | null>(null);
  // 목록을 다시 받은 뒤 상자를 열 공지다. 그 사이 다른 상자를 열거나 화면을 떠나면 비운다
  const openingAnnouncementIdRef = useRef<number | null>(null);

  const cancelFormOpening = () => {
    openingAnnouncementIdRef.current = null;
  };

  useEffect(
    () => () => {
      openingAnnouncementIdRef.current = null;
    },
    []
  );

  const isChanged = form !== null && isAnnouncementFormChanged(form);
  const isSubmitting = registerMutation.isPending || updateMutation.isPending;

  const patchForm = (patch: Partial<AnnouncementFormState>) =>
    setForm((current) => (current === null ? null : { ...current, ...patch }));

  const replaceForm = (nextForm: AnnouncementFormState | null) => {
    hideUnknownResultToast();
    setCancelAlert(null);
    setForm(nextForm);
  };

  const openUpdateForm = (announcementId: number, announcements: typeof data) => {
    const item =
      announcements &&
      getAnnouncementItemList(announcements.pinnedAnnouncement, announcements.announcementList, null).find(
        ({ announcement }) => announcement.announcementId === announcementId && announcement.writable
      );
    replaceForm(item === undefined ? null : getUpdateFormState(item));
    requestFocus(item === undefined ? [] : [ANNOUNCEMENT_ID.FORM_TITLE]);
  };

  // 저장됐을 수 있는 공지를 옛 값으로 열면, 다시 저장할 때 서버의 새 글이나 새 고정을 덮는다
  const openUpdateFormAfterRefetch = async (announcementId: number) => {
    openingAnnouncementIdRef.current = announcementId;
    replaceForm(null);
    requestFocus([ANNOUNCEMENT_ID.UPDATE(announcementId)]);
    await waitForAnnouncementChange();
    if (openingAnnouncementIdRef.current !== announcementId) return;
    const refetched = await refetch({ cancelRefetch: false });
    if (openingAnnouncementIdRef.current !== announcementId) return;
    cancelFormOpening();
    if (isAnnouncementsInvalidated()) return showAnnouncementErrorToast(refetched.error);
    openUpdateForm(announcementId, refetched.data);
  };

  const leaveForm = (target: AnnouncementFormTarget | null) => {
    cancelFormOpening();
    const isInvalidated = isAnnouncementsInvalidated();
    if (typeof target === 'number') {
      const isRefetchRequired = isInvalidated || fetchStatus !== 'idle' || isAnnouncementChanging();
      return isRefetchRequired ? void openUpdateFormAfterRefetch(target) : openUpdateForm(target, data);
    }
    if (isInvalidated) void refetch({ cancelRefetch: false });
    replaceForm(target === null ? null : getRegisterFormState());
    if (target !== null) return requestFocus([ANNOUNCEMENT_ID.FORM_TITLE]);
    const announcementId = form?.announcement?.announcementId;
    requestFocus(announcementId === undefined ? [] : [ANNOUNCEMENT_ID.UPDATE(announcementId)]);
  };

  const requestLeave = (target: AnnouncementFormTarget | null) => {
    if (isSubmitting) return;
    if (!isChanged) return leaveForm(target);
    setFocusTarget([ANNOUNCEMENT_ID.FORM_CANCEL]);
    setCancelAlert({ target });
  };

  const submitRegister = (body: AnnouncementRegisterRequest) => {
    if (!singleRequest.start()) return;
    hideUnknownResultToast();
    registerMutation.mutate(body, {
      onSuccess: ({ announcementId }) => {
        replaceForm(null);
        showToast({ message: CLUB_ANNOUNCEMENTS_TEXT.REGISTERED });
        requestFocus([ANNOUNCEMENT_ID.TOGGLE(announcementId), ANNOUNCEMENT_ID.ROW(announcementId)]);
      },
      onError: (error) => {
        requestFocus([ANNOUNCEMENT_ID.FORM_SUBMIT]);
        if (isUnknownResultError(error)) {
          patchForm({ unknownResultBody: body, hasUnknownResult: true });
          showUnknownResultToast(() => submitRegister(body));
          return;
        }
        if (isAnnouncementRegisterRejectedError(error)) patchForm({ unknownResultBody: null });
        showAnnouncementErrorToast(error);
      },
      onSettled: singleRequest.finish,
    });
  };

  const submitUpdate = (announcementId: number, body: AnnouncementUpdateRequest) => {
    if (!singleRequest.start()) return;
    updateMutation.mutate(
      { announcementId, ...body },
      {
        onSuccess: () => {
          replaceForm(null);
          showToast({ message: CLUB_ANNOUNCEMENTS_TEXT.UPDATED });
          requestFocus([ANNOUNCEMENT_ID.UPDATE(announcementId)]);
        },
        onError: (error) => {
          requestFocus([ANNOUNCEMENT_ID.FORM_SUBMIT]);
          if (isUnknownResultError(error)) patchForm({ hasUnknownResult: true });
          showAnnouncementErrorToast(error);
        },
        onSettled: singleRequest.finish,
      }
    );
  };

  const handleSubmit = (body: AnnouncementUpdateRequest) => {
    if (form === null) return;
    const { announcement, announcementRegisterReqId, unknownResultBody, hasUnknownResult } = form;
    if (announcement === null) {
      return submitRegister(unknownResultBody ?? { announcementRegisterReqId, ...body });
    }
    // 앞의 저장이 됐는지 모르면 처음 글로 되돌린 것도 서버에는 바꾼 것일 수 있다
    if (!isChanged && !hasUnknownResult) return leaveForm(null);
    submitUpdate(announcement.announcementId, body);
  };

  const formProps: AnnouncementFormProps | null = form && {
    variant: form.announcement === null ? 'register' : 'update',
    values: form.values,
    isPinnedGuideVisible: !form.announcement?.pinNotificationSent,
    isInputDisabled: isSubmitting || form.unknownResultBody !== null,
    isSubmitting,
    onValuesChange: (patch) =>
      setForm((current) => (current === null ? null : { ...current, values: { ...current.values, ...patch } })),
    onSubmit: handleSubmit,
    onCancel: () => requestLeave(null),
  };

  return {
    form,
    formProps,
    isChanged,
    isSubmitting,
    openForm: requestLeave,
    cancelFormOpening,
    cancelAlertProps: {
      isOpen: cancelAlert !== null,
      isPending: isSubmitting,
      onClose: () => setCancelAlert(null),
      onConfirm: () => leaveForm(cancelAlert?.target ?? null),
    },
  };
};
