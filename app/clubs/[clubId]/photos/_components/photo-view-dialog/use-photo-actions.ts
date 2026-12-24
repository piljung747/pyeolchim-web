import { useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import {
  useCleanUpDeletedPhoto,
  useDeletePhoto,
  useRefetchPhotoAlbum,
  useSavePhotoToDevice,
  useUpdatePhotoHidden,
} from '@/hooks/queries/photo/use-photo-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_ERROR_CODE,
  isClubMemberRequiredError,
  isMyMemberRoleChangedError,
  isUnknownResultError,
} from '@/services/club';
import { isPhotoNotFoundError, PHOTO_ERROR_MESSAGE, type PhotoResponse } from '@/services/photo';

import { PHOTO_VIEW_DIALOG_TEXT } from './constants';
import type { PendingPhotoAction, PhotoFileTarget, UnknownResultPhotoAction, UsePhotoActionsParams } from './types';

// 로그인 화면과 모임원 전용 화면이 이유를 보인다
const isPhotoInaccessibleError = (error: unknown): boolean =>
  isUnauthorizedError(error) || isClubMemberRequiredError(error);

// 사진을 넘기거나 사진 보기를 닫아도 결과를 알리려고 mutate 의 콜백 대신 약속을 기다린다
export const usePhotoActions = ({
  clubId,
  meetingId,
  onPhotoExclude,
  onDeleteAlertClose,
  requestFocus,
}: UsePhotoActionsParams) => {
  const { showToast } = useToast();
  const { mutateAsync: savePhotoToDevice } = useSavePhotoToDevice();
  const { mutateAsync: updatePhotoHidden } = useUpdatePhotoHidden(clubId);
  const { mutateAsync: deletePhoto } = useDeletePhoto(clubId);
  const refetchPhotoAlbum = useRefetchPhotoAlbum(clubId);
  const cleanUpDeletedPhoto = useCleanUpDeletedPhoto(clubId);
  const [savingPhotoIdList, setSavingPhotoIdList] = useState<readonly number[]>([]);
  const [pendingAction, setPendingAction] = useState<PendingPhotoAction | null>(null);
  const [unknownResultAction, setUnknownResultAction] = useState<UnknownResultPhotoAction | null>(null);
  const deleteUnknownPhotoIdRef = useRef<number | null>(null);

  // 지웠는지 모르던 사진이 없어졌으면 내가 지운 것이다
  const getPhotoExcludeMessage = (photoId: number): string =>
    deleteUnknownPhotoIdRef.current === photoId
      ? PHOTO_VIEW_DIALOG_TEXT.DELETED
      : PHOTO_ERROR_MESSAGE[CLUB_ERROR_CODE.PHOTO_NOT_FOUND];

  const showPhotoErrorToast = (error: unknown) => {
    if (!isPhotoInaccessibleError(error)) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const handleSave = async ({ photoId, originalFileId }: PhotoResponse) => {
    setSavingPhotoIdList((photoIdList) => [...photoIdList, photoId]);
    try {
      await savePhotoToDevice(originalFileId);
      showToast({ message: PHOTO_VIEW_DIALOG_TEXT.SAVED });
    } catch (error) {
      if (!isUnauthorizedError(error)) showToast({ message: PHOTO_VIEW_DIALOG_TEXT.SAVE_FAILED });
    }
    setSavingPhotoIdList((photoIdList) => photoIdList.filter((savingPhotoId) => savingPhotoId !== photoId));
  };

  const handleHiddenUpdate = async ({ photoId, previewFileId }: PhotoFileTarget, hidden: boolean) => {
    setUnknownResultAction(null);
    setPendingAction({ action: 'updateHidden', photoId });
    try {
      await updatePhotoHidden({ photoId, previewFileId, meetingId, hidden });
      showToast({ message: hidden ? PHOTO_VIEW_DIALOG_TEXT.HIDDEN : PHOTO_VIEW_DIALOG_TEXT.UNHIDDEN });
    } catch (error) {
      if (isPhotoNotFoundError(error)) onPhotoExclude(photoId, getPhotoExcludeMessage(photoId));
      else if (isUnknownResultError(error)) {
        setUnknownResultAction({
          photoId,
          onRetry: () => void handleHiddenUpdate({ photoId, previewFileId }, hidden),
        });
      } else showPhotoErrorToast(error);
    }
    setPendingAction(null);
    requestFocus();
  };

  const changeToDeleteUnknownResult = (photo: PhotoFileTarget) =>
    setUnknownResultAction({ photoId: photo.photoId, onRetry: () => void refetchOnDeleteUnknownResult(photo) });

  const refetchOnDeleteUnknownResult = async (photo: PhotoFileTarget) => {
    const { photoId, previewFileId } = photo;
    setUnknownResultAction(null);
    setPendingAction({ action: 'delete', photoId });
    try {
      const { photoGroupList } = await refetchPhotoAlbum();
      const isDeleted = !photoGroupList.some(({ photoList }) => photoList.some((item) => item.photoId === photoId));
      if (isDeleted) {
        cleanUpDeletedPhoto({ previewFileId, meetingId });
        onPhotoExclude(photoId, PHOTO_VIEW_DIALOG_TEXT.DELETED);
      } else deleteUnknownPhotoIdRef.current = null;
    } catch (error) {
      if (!isPhotoInaccessibleError(error)) changeToDeleteUnknownResult(photo);
    }
    setPendingAction(null);
  };

  const handleDelete = async (photo: PhotoFileTarget) => {
    const { photoId, previewFileId } = photo;
    setUnknownResultAction(null);
    setPendingAction({ action: 'delete', photoId });
    try {
      await deletePhoto({ photoId, previewFileId, meetingId });
      onPhotoExclude(photoId, PHOTO_VIEW_DIALOG_TEXT.DELETED);
    } catch (error) {
      if (isPhotoNotFoundError(error)) onPhotoExclude(photoId, getPhotoExcludeMessage(photoId));
      else if (isUnknownResultError(error)) {
        deleteUnknownPhotoIdRef.current = photoId;
        changeToDeleteUnknownResult(photo);
      } else {
        if (isMyMemberRoleChangedError(error)) onDeleteAlertClose();
        showPhotoErrorToast(error);
      }
    }
    setPendingAction(null);
  };

  return {
    savingPhotoIdList,
    pendingAction,
    unknownResultAction,
    getPhotoExcludeMessage,
    handleSave,
    handleHiddenUpdate,
    handleDelete,
  };
};
