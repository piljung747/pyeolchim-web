'use client';

import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from 'react';

import { ImageOption } from '@/components/common/image-option/image-option';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useToast } from '@/components/common/toast/use-toast';
import { Button } from '@/components/ui/button';
import { RadioGroup } from '@/components/ui/radio-group';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useCleanUpDeletedPhoto, usePhotoAlbum, usePhotoFile } from '@/hooks/queries/photo/use-photo-queries';
import { usePhotoThumbnailUri } from '@/hooks/use-photo-thumbnail-uri';
import { isUnauthorizedError } from '@/services/auth';
import { CLUB_ERROR_CODE, type ClubImageFieldKey } from '@/services/club';
import { isFileNotFoundError } from '@/services/file';
import {
  PHOTO_ERROR_MESSAGE,
  toPhotoAltText,
  type PhotoAlbumResponse,
  type PhotoGroupResponse,
  type PhotoResponse,
} from '@/services/photo';

import { CLUB_IMAGE_DIALOG_TEXT } from '../../constants';
import type { ImageCrop } from '../../use-image-crop';
import { ImageCropPanel } from '../image-crop-panel/image-crop-panel';

type PhotoOptionItem = PhotoResponse & Pick<PhotoGroupResponse, 'meetingId'>;

export interface PhotoSelection {
  photo: PhotoOptionItem;
  isPending: boolean;
}

export interface ClubImagePhotoPanelProps {
  clubId: number;
  fieldKey: ClubImageFieldKey;
  clubName: string;
  crop: ImageCrop;
  // 사진을 다시 고르러 격자로 돌아와도 앞에서 고른 사진이 남는다
  selection: PhotoSelection | null;
  isDisabled: boolean;
  isUploadFailed: boolean;
  onSelectionChange: (selection: PhotoSelection | null) => void;
}

// 스크롤 막대를 팝업 안쪽 여백에 두고, 막대가 있어도 칸이 줄지 않게 격자 폭을 바깥 상자에 맞춘다
const styles = {
  gridArea: '@container flex flex-col gap-2',
  gridBox: '-my-1 -mr-5 -ml-1 max-h-126.5 overflow-y-auto py-1 pl-1 md:-mr-6',
  grid: 'w-[100cqw] grid-cols-3 gap-2 md:gap-4',
  option: 'aspect-square w-full',
  empty: 'py-10 text-center text-body-14-regular text-text-secondary',
  photoSelect: 'self-start before:absolute before:inset-x-0 before:-inset-y-1.75',
  spinnerArea: 'flex aspect-[592/300] w-full items-center justify-center rounded-md bg-bg-muted',
  spinner: 'size-6 animate-spin rounded-full border-2 border-current border-t-transparent text-text-tertiary',
  danger: 'text-label-13-regular text-text-danger',
};

const toPhotoOptionList = ({ photoGroupList }: PhotoAlbumResponse): PhotoOptionItem[] =>
  photoGroupList
    .flatMap(({ meetingId, photoList }) => photoList.map((photo) => ({ ...photo, meetingId })))
    .filter(({ hidden }) => !hidden)
    .sort((a, b) => b.photoId - a.photoId);

interface PhotoOptionProps {
  photo: PhotoOptionItem;
  onSelect: (photo: PhotoOptionItem) => void;
}

function PhotoOption({ photo, onSelect }: PhotoOptionProps) {
  const { setTarget, blobUri } = usePhotoThumbnailUri(photo.previewFileId);

  // 라디오는 화살표 키로 옮기기만 해도 스스로 click() 을 부르고, 이미 고른 칸을 누르면 알리지 않는다. 사람이 누른 때만 고른다
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (event.isTrusted) onSelect(photo);
  };

  return (
    <ImageOption
      ref={setTarget}
      value={String(photo.photoId)}
      src={blobUri}
      alt={toPhotoAltText(photo)}
      sizes="187px"
      className={styles.option}
      onClick={handleClick}
    />
  );
}

interface PhotoSpinnerProps {
  previewFileId: string;
  onLoad: (bitmap: ImageBitmap) => void;
  onLoadFail: (error: unknown) => void;
}

function PhotoSpinner({ previewFileId, onLoad, onLoadFail }: PhotoSpinnerProps) {
  const { data: blob, error, isFetching } = usePhotoFile(previewFileId);
  const handleLoad = useEffectEvent(onLoad);
  const handleLoadFail = useEffectEvent(onLoadFail);

  // 받아 둔 그림이 있어도 그새 지워졌는지 다시 확인한 뒤에 쓴다
  useEffect(() => {
    if (isFetching) return;
    if (error) return handleLoadFail(error);
    if (!blob) return;
    let isCancelled = false;
    createImageBitmap(blob).then(
      (bitmap) => (isCancelled ? bitmap.close() : handleLoad(bitmap)),
      (decodeError: unknown) => {
        if (!isCancelled) handleLoadFail(decodeError);
      }
    );
    return () => {
      isCancelled = true;
    };
  }, [blob, error, isFetching]);

  return (
    <div role="status" aria-label={CLUB_IMAGE_DIALOG_TEXT.PHOTO_SPINNER_LABEL} className={styles.spinnerArea}>
      <span className={styles.spinner} />
    </div>
  );
}

export function ClubImagePhotoPanel({
  clubId,
  fieldKey,
  clubName,
  crop,
  selection,
  isDisabled,
  isUploadFailed,
  onSelectionChange,
}: ClubImagePhotoPanelProps) {
  const { showToast } = useToast();
  const { data: photoAlbum, error, isPending, refetch } = usePhotoAlbum(clubId);
  const cleanUpDeletedPhoto = useCleanUpDeletedPhoto(clubId);
  // 사진첩을 다시 받기 전에도, 다시 받지 못해도 지워진 사진을 격자에서 뺀다
  const [deletedPhotoIdList, setDeletedPhotoIdList] = useState<readonly number[]>([]);
  const gridBoxRef = useRef<HTMLDivElement>(null);
  const photoSelectButtonRef = useRef<HTMLButtonElement>(null);
  const isGridVisible = crop.bitmap === null && !selection?.isPending;
  const wasGridVisibleRef = useRef(isGridVisible);

  // 누른 칸이나 버튼이 화면에서 빠지면 초점이 대화상자로 가므로 바뀐 화면의 자리로 옮긴다
  useEffect(() => {
    if (wasGridVisibleRef.current === isGridVisible) return;
    wasGridVisibleRef.current = isGridVisible;
    if (!isGridVisible) return photoSelectButtonRef.current?.focus({ preventScroll: true });
    const gridBox = gridBoxRef.current;
    const option =
      gridBox?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ??
      gridBox?.querySelector<HTMLElement>('[role="radio"]');
    option?.focus();
  }, [isGridVisible]);

  const showGrid = () => {
    crop.changeBitmap(null);
    if (selection) onSelectionChange({ ...selection, isPending: false });
  };

  const handlePhotoLoad = (bitmap: ImageBitmap) => {
    crop.changeBitmap(bitmap);
    if (selection) onSelectionChange({ ...selection, isPending: false });
  };

  const handlePhotoLoadFail = (loadError: unknown) => {
    if (selection && isFileNotFoundError(loadError)) {
      const { photoId, previewFileId, meetingId } = selection.photo;
      setDeletedPhotoIdList((current) => [...current, photoId]);
      onSelectionChange(null);
      cleanUpDeletedPhoto({ previewFileId, meetingId });
      showToast({ message: PHOTO_ERROR_MESSAGE[CLUB_ERROR_CODE.PHOTO_NOT_FOUND] });
      return;
    }
    showGrid();
    if (!isUnauthorizedError(loadError)) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const renderGrid = () => {
    if (!photoAlbum) {
      return isPending || isUnauthorizedError(error) ? (
        <SectionSkeleton variant="imageOption" />
      ) : (
        <SectionFailed onRetry={() => void refetch()} />
      );
    }
    const photoOptionList = toPhotoOptionList(photoAlbum).filter(({ photoId }) => !deletedPhotoIdList.includes(photoId));
    if (photoOptionList.length === 0) return <p className={styles.empty}>{CLUB_IMAGE_DIALOG_TEXT.PHOTO_EMPTY}</p>;
    return (
      <div ref={gridBoxRef} className={styles.gridBox}>
        <RadioGroup
          value={selection ? String(selection.photo.photoId) : ''}
          aria-label={CLUB_IMAGE_DIALOG_TEXT.TAB_PHOTO}
          className={styles.grid}
        >
          {photoOptionList.map((photo) => (
            <PhotoOption
              key={photo.photoId}
              photo={photo}
              onSelect={(selectedPhoto) => onSelectionChange({ photo: selectedPhoto, isPending: true })}
            />
          ))}
        </RadioGroup>
      </div>
    );
  };

  if (isGridVisible) {
    return (
      <div className={styles.gridArea}>
        {renderGrid()}
        {isUploadFailed && (
          <p role="alert" className={styles.danger}>
            {CLUB_IMAGE_DIALOG_TEXT.IMAGE_UPLOAD_FAILED}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <Button
        ref={photoSelectButtonRef}
        type="button"
        variant="secondary"
        size="sm"
        disabled={isDisabled}
        className={styles.photoSelect}
        onClick={showGrid}
      >
        {CLUB_IMAGE_DIALOG_TEXT.PHOTO_SELECT}
      </Button>
      {crop.bitmap ? (
        <ImageCropPanel crop={crop} bitmap={crop.bitmap} fieldKey={fieldKey} clubName={clubName} isDisabled={isDisabled} />
      ) : (
        selection && (
          <PhotoSpinner
            key={selection.photo.photoId}
            previewFileId={selection.photo.previewFileId}
            onLoad={handlePhotoLoad}
            onLoadFail={handlePhotoLoadFail}
          />
        )
      )}
    </>
  );
}
