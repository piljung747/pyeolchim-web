'use client';

import { useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useUpdateCoverImage, useUpdateRepresentativeImage } from '@/hooks/queries/club/use-club-setting-queries';
import { useUploadFile } from '@/hooks/queries/file/use-file-queries';
import { getSessionChangeCount, isUnauthorizedError } from '@/services/auth';
import {
  isClubClosedError,
  isClubMemberRequiredError,
  isForbiddenError,
  toClubImageProps,
  type ClubImage,
  type ClubImageFieldKey,
} from '@/services/club';

import { CLUB_CLOSED_MESSAGE, CLUB_IMAGE_FIELD_RULE, CLUB_IMAGE_UPDATED_MESSAGE } from '../../constants';
import { ClubImageDialog } from '../club-image-dialog/club-image-dialog';

export interface ClubImageUpdateDialogProps {
  clubId: number;
  fieldKey: ClubImageFieldKey;
  clubImage: ClubImage;
  clubName: string;
  photoSelectable: boolean;
  onClose: () => void;
  // 팝업이 닫힌 뒤에 불린다. 여는 화면이 연 버튼으로 초점을 옮긴다
  onFocusReturn: () => void;
}

export function ClubImageUpdateDialog({
  clubId,
  fieldKey,
  clubImage,
  clubName,
  photoSelectable,
  onClose,
  onFocusReturn,
}: ClubImageUpdateDialogProps) {
  const { showToast } = useToast();
  const { mutateAsync: uploadFile } = useUploadFile();
  const { mutateAsync: updateRepresentativeImage } = useUpdateRepresentativeImage(clubId);
  const { mutateAsync: updateCoverImage } = useUpdateCoverImage(clubId);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadFailedCount, setUploadFailedCount] = useState(0);
  // 자르는 동안 다른 탭에서 계정이 바뀌면 앞 계정의 사진이 새 계정으로 올라간다
  const [openedSessionChangeCount] = useState(getSessionChangeCount);
  const updateClubImage = fieldKey === 'coverImage' ? updateCoverImage : updateRepresentativeImage;

  const handleUploadFail = () => setUploadFailedCount((current) => current + 1);

  const handleSaveError = (error: unknown, isUpload: boolean) => {
    if (isUnauthorizedError(error)) return;
    if (isClubMemberRequiredError(error)) return onClose();
    if (isForbiddenError(error)) {
      onClose();
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      return;
    }
    if (isClubClosedError(error)) {
      onClose();
      showToast({ message: CLUB_CLOSED_MESSAGE });
      return;
    }
    if (isUpload) return handleUploadFail();
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  // 권한이 바뀌거나 모임이 끝나면 다시 받은 모임 조회가 이 팝업을 먼저 내릴 수 있어, 내려가면 불리지 않는 mutate 콜백 대신 결과를 기다린다
  const saveClubImage = async (getClubImage: () => ClubImage | Promise<ClubImage>, isUpload: boolean) => {
    setIsSaving(true);
    try {
      await updateClubImage({ clubImage: await getClubImage() });
      onClose();
      showToast({ message: CLUB_IMAGE_UPDATED_MESSAGE[fieldKey] });
    } catch (error) {
      handleSaveError(error, isUpload);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDefaultImageSave = (defaultImageId: number) =>
    void saveClubImage(() => ({ defaultImageId, fileId: null }), false);

  const handleUploadSave = (file: Blob, filename: string) =>
    void saveClubImage(
      async () => ({
        defaultImageId: null,
        fileId: await uploadFile({
          file,
          filename,
          filePurpose: CLUB_IMAGE_FIELD_RULE[fieldKey].filePurpose,
          openedSessionChangeCount,
        }),
      }),
      true
    );

  return (
    <ClubImageDialog
      fieldKey={fieldKey}
      clubImage={clubImage}
      previewUri={toClubImageProps(clubImage, fieldKey)?.src ?? ''}
      clubName={clubName}
      clubId={clubId}
      photoSelectable={photoSelectable}
      isSaving={isSaving}
      uploadFailedCount={uploadFailedCount}
      onDefaultImageSave={handleDefaultImageSave}
      onUploadSave={handleUploadSave}
      onUploadFail={handleUploadFail}
      onClose={onClose}
      onFocusReturn={onFocusReturn}
    />
  );
}
