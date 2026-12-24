import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { useUploadFile } from '@/hooks/queries/file/use-file-queries';
import {
  useInvalidateAfterPhotoUpload,
  usePhotoForm,
  useRegisterPhoto,
} from '@/hooks/queries/photo/use-photo-queries';
import { focusFirst, useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { isFocusLost } from '@/hooks/use-return-focus';
import { isUnauthorizedError } from '@/services/auth';
import { CLUB_CLOSED_MESSAGE, isClubClosedError, isClubMemberRequiredError } from '@/services/club';
import { MAX_PHOTO_PREVIEW_LONG_SIDE_PX } from '@/services/file';
import { PHOTO_REGISTER_UNAVAILABLE_MESSAGE } from '@/services/photo';
import { toPreviewJpeg } from '@/shared/lib/image/to-preview-jpeg';

import { PHOTO_UPLOAD_DIALOG_TEXT, PHOTO_UPLOAD_ID } from './constants';
import { createPhotoUploadQueue, INITIAL_PHOTO_UPLOAD_STATE, isUploadFailed } from './photo-upload-queue';
import type { PhotoUploadResult, UsePhotoUploadParams } from './types';

const getElementList = (idList: readonly string[]) => idList.map((id) => document.getElementById(id));

export const usePhotoUpload = ({ clubId, defaultMeetingId, onUploaded, onClose }: UsePhotoUploadParams) => {
  const { showToast } = useToast();
  const { data: photoForm, dataUpdatedAt, error, refetch } = usePhotoForm(clubId);
  const { mutateAsync: uploadFile } = useUploadFile({ networkMode: 'always' });
  const { mutateAsync: registerPhoto } = useRegisterPhoto(clubId);
  const invalidateAfterPhotoUpload = useInvalidateAfterPhotoUpload(clubId);
  const [state, setState] = useState(INITIAL_PHOTO_UPLOAD_STATE);
  const [queue] = useState(() =>
    createPhotoUploadQueue({
      toPreviewJpeg: (file) => toPreviewJpeg(file, MAX_PHOTO_PREVIEW_LONG_SIDE_PX),
      uploadFile,
      registerPhoto,
      onStateChange: setState,
    })
  );
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>();
  const [receivedForm, setReceivedForm] = useState<{
    remainingPhotoCount: number;
    registeredPhotoCount: number;
    dataUpdatedAt: number;
  }>();
  const deleteFocusIdListRef = useRef<readonly string[]>([]);
  const requestFocusAfterRender = useFocusAfterRender(() => getElementList(deleteFocusIdListRef.current));

  // 열려 있는 동안 회차가 새로 시작해도 고른 회차가 저절로 바뀌지 않게 처음 받은 값으로 정한다
  if (selectedMeetingId === undefined && photoForm !== undefined) {
    const latestMeetingId = photoForm.meetingList[0]?.meetingId ?? null;
    setSelectedMeetingId(defaultMeetingId === undefined ? latestMeetingId : defaultMeetingId);
  }

  const isDialogDisabled = state.isUploading || state.hasUnknownResult;

  // 올리는 동안 온 값에는 등록한 사진이 얼마나 빠져 있는지 알 수 없어 쓰지 않는다. 올리기가 끝나면 finish 가 새로 받는다
  if (photoForm !== undefined && dataUpdatedAt !== receivedForm?.dataUpdatedAt) {
    const { registeredPhotoCount } = state;
    setReceivedForm(
      receivedForm !== undefined && isDialogDisabled
        ? { ...receivedForm, dataUpdatedAt }
        : { remainingPhotoCount: photoForm.remainingPhotoCount, registeredPhotoCount, dataUpdatedAt }
    );
  }

  // 올린 뒤 남은 장수를 다시 받는 동안에도 다시 고를 수 있으므로, 받은 뒤에 등록한 장수를 뺀다
  const remainingPhotoCount =
    receivedForm === undefined
      ? 0
      : receivedForm.remainingPhotoCount - (state.registeredPhotoCount - receivedForm.registeredPhotoCount);
  const isFormReady = photoForm !== undefined;
  const isClubClosed = photoForm?.photoRegisterAvailability === 'CLUB_CLOSED';
  const isFormPhotoCountExceeded = photoForm?.photoRegisterAvailability === 'PHOTO_COUNT_EXCEEDED';
  const isPhotoCountExceeded =
    state.isPhotoCountExceeded || isFormPhotoCountExceeded || (isFormReady && remainingPhotoCount <= 0);
  const isSelectable = isFormReady && !isDialogDisabled && !isPhotoCountExceeded;
  const selectedCount = state.photoList.filter((photo) => !isUploadFailed(photo)).length;
  const isStopRequired = !isDialogDisabled && (isClubClosed || isClubMemberRequiredError(error));

  useLeaveWarning(isDialogDisabled);

  useEffect(() => {
    queue.setIsClosed(false);
    return () => queue.setIsClosed(true);
  }, [queue]);

  // 올리기의 결과로 안 것이면 finish 가 다시 받는다
  const isAlbumRefetchRequired = isFormPhotoCountExceeded && !isDialogDisabled && !state.isPhotoCountExceeded;

  const refetchAlbum = useEffectEvent(() => void invalidateAfterPhotoUpload(null));

  useEffect(() => {
    if (isAlbumRefetchRequired) refetchAlbum();
  }, [isAlbumRefetchRequired]);

  const stop = useEffectEvent(() => {
    if (isClubClosed) showToast({ message: CLUB_CLOSED_MESSAGE });
    void invalidateAfterPhotoUpload(null);
    onClose();
  });

  useEffect(() => {
    if (isStopRequired) stop();
  }, [isStopRequired]);

  // 누를 것이 없는 동안에는 초점이 대화상자의 상자에 있기도 하므로 상자의 초점도 잃은 것으로 본다
  useLayoutEffect(() => {
    if (!isFormReady || isDialogDisabled) return;
    if (!isFocusLost() && document.activeElement?.id !== PHOTO_UPLOAD_ID.CONTENT) return;
    // 방금 비활성이 된 버튼은 아직 초점을 쥐고 있어 focusFirst 가 거기서 멈춘다
    focusFirst(getElementList([...(isPhotoCountExceeded ? [] : [PHOTO_UPLOAD_ID.SELECT]), PHOTO_UPLOAD_ID.CANCEL]));
  }, [isFormReady, isDialogDisabled, isPhotoCountExceeded]);

  const finish = async (result: PhotoUploadResult): Promise<void> => {
    const { meetingId, photoIdList, hasExcludedPhoto, failedCount, hasUnknownResult, stopError } = result;
    if (isUnauthorizedError(stopError)) return onClose();
    const isInvalidationRequired = photoIdList.length > 0 || hasUnknownResult || result.isPhotoCountExceeded;
    const invalidation = isInvalidationRequired ? invalidateAfterPhotoUpload(meetingId) : undefined;
    if (queue.getIsClosed()) return;
    if (stopError !== null) {
      if (isClubClosedError(stopError)) showToast({ message: CLUB_CLOSED_MESSAGE });
      return onClose();
    }
    if (!isInvalidationRequired) void refetch();
    if (hasUnknownResult) return;
    if (failedCount > 0) {
      const toFailedMessage = result.isPhotoCountExceeded
        ? PHOTO_UPLOAD_DIALOG_TEXT.PHOTO_COUNT_EXCEEDED
        : PHOTO_UPLOAD_DIALOG_TEXT.UPLOAD_FAILED;
      showToast({ message: toFailedMessage(failedCount) });
      return;
    }
    if (photoIdList.length === 0) return;
    const showUploadedToast = () => showToast({ message: PHOTO_UPLOAD_DIALOG_TEXT.UPLOADED(photoIdList.length) });
    // 팝업이 남으면 잠금이 풀려 있어, 기다리는 사이 사용자가 닫아도 토스트가 빠지지 않게 먼저 띄운다
    if (hasExcludedPhoto) showUploadedToast();
    await invalidation;
    if (!hasExcludedPhoto) {
      if (queue.getIsClosed()) return;
      showUploadedToast();
    }
    onUploaded({ meetingId, photoIdList, hasExcludedPhoto });
  };

  const handleSelect = (fileList: File[]) => {
    if (isSelectable) queue.selectFiles(fileList, remainingPhotoCount);
  };

  const handleDelete = (selectedPhotoId: number) => {
    const idList = state.photoList.map((photo) => photo.selectedPhotoId);
    const index = idList.indexOf(selectedPhotoId);
    const neighborIdList = [idList[index + 1], idList[index - 1]].filter((id) => id !== undefined);
    deleteFocusIdListRef.current = [
      ...neighborIdList.map(PHOTO_UPLOAD_ID.SELECTED_PHOTO_DELETE),
      PHOTO_UPLOAD_ID.SELECT,
      PHOTO_UPLOAD_ID.CANCEL,
    ];
    requestFocusAfterRender();
    queue.deleteSelectedPhoto(selectedPhotoId);
  };

  const isSubmittable = isSelectable && selectedCount > 0;

  const handleSubmit = () => {
    if (!isSubmittable || selectedMeetingId === undefined || queue.getIsUploading()) return;
    void queue.upload(selectedMeetingId).then(finish);
  };

  const handleUnknownResultRetry = () => {
    // [다시 확인] 에 초점이 있는 채 토스트가 닫히면 radix 가 토스트 목록으로 초점을 옮기고 다음 토스트의 시간을 멈춘다
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    void queue.retry().then(finish);
  };

  const isFormFailed = !isFormReady && error !== null && !isUnauthorizedError(error) && !isStopRequired;

  const getReasonText = (): string | null => {
    if (isDialogDisabled || isFormFailed) return null;
    if (isPhotoCountExceeded) return PHOTO_REGISTER_UNAVAILABLE_MESSAGE.PHOTO_COUNT_EXCEEDED;
    return selectedCount === 0 ? PHOTO_UPLOAD_DIALOG_TEXT.PHOTO_REQUIRED : null;
  };

  return {
    formProps: {
      state,
      selectedCount,
      meetingList: photoForm?.meetingList ?? null,
      selectedMeetingId: selectedMeetingId ?? null,
      isSelectDisabled: !isSelectable,
      isDialogDisabled,
      onSelect: handleSelect,
      onDelete: handleDelete,
      onMeetingChange: setSelectedMeetingId,
    },
    isFormFailed,
    isDialogDisabled,
    isSubmittable,
    reasonText: getReasonText(),
    onFormRetry: () => void refetch(),
    onSubmit: handleSubmit,
    onUnknownResultRetry: handleUnknownResultRetry,
  };
};
