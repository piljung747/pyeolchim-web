import { useEffect, useEffectEvent } from 'react';

import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';
import { PHOTO_REGISTER_UNAVAILABLE_MESSAGE } from '@/services/photo';

import { PHOTOS_ID, PHOTOS_TEXT } from '../constants';
import type { PhotosViewProps } from '../types';
import { PhotoGroupSection } from './photo-group-section';

const styles = {
  root: 'pt-6 outline-none md:pt-10',
  skeletonPhotoList: 'max-md:-mx-5',
  album: 'flex flex-col md:gap-8',
  toolbar: 'flex items-center gap-2 max-md:flex-wrap md:gap-3',
  photoCount: 'mr-auto shrink-0 text-label-18-bold text-text-primary outline-none',
  unavailable: 'text-label-13-regular text-text-tertiary max-md:order-last max-md:basis-full',
  empty: 'gap-3 py-26 *:mt-0 max-md:px-5 max-md:py-14',
  emptyAction: 'flex flex-col items-center gap-2',
  emptyUnavailable: 'text-label-13-regular text-text-tertiary',
} as const;

export function PhotosView({
  clubId,
  photoAlbum,
  isFailed,
  isFetching,
  onRetry,
  onAlbumReady,
  onUpload,
  onPhotoClick,
}: PhotosViewProps) {
  const isAlbumReady = photoAlbum !== null && !isFetching;
  const handleAlbumReady = useEffectEvent(onAlbumReady);

  // ClubFrame 이 모임 조회를 기다려 이 화면을 늦게 그리므로, 묶음이 그려졌는지는 여기서만 안다
  useEffect(() => {
    if (isAlbumReady) handleAlbumReady();
  }, [isAlbumReady]);

  if (photoAlbum === null) {
    return (
      <div id={PHOTOS_ID.ALBUM} tabIndex={-1} className={styles.root}>
        {isFailed ? (
          <SectionFailed onRetry={onRetry} />
        ) : (
          <SectionSkeleton variant="photo" itemListClassName={styles.skeletonPhotoList} />
        )}
      </div>
    );
  }

  const { photoCount, photoRegisterAvailability, photoGroupList } = photoAlbum;
  const unavailableMessage =
    photoRegisterAvailability === 'AVAILABLE' ? null : PHOTO_REGISTER_UNAVAILABLE_MESSAGE[photoRegisterAvailability];
  const isUploadDisabled = unavailableMessage !== null;

  const uploadButton = (
    <Button
      id={PHOTOS_ID.UPLOAD}
      type="button"
      disabled={isUploadDisabled}
      aria-describedby={isUploadDisabled ? PHOTOS_ID.UPLOAD_UNAVAILABLE : undefined}
      onClick={() => onUpload()}
    >
      {PHOTOS_TEXT.UPLOAD}
    </Button>
  );

  if (photoCount === 0) {
    return (
      <div id={PHOTOS_ID.ALBUM} tabIndex={-1} className={styles.root}>
        <SectionEmpty
          variant="large"
          className={styles.empty}
          title={PHOTOS_TEXT.EMPTY}
          description={isUploadDisabled ? undefined : PHOTOS_TEXT.EMPTY_GUIDE}
          action={
            <div className={styles.emptyAction}>
              {uploadButton}
              {isUploadDisabled && (
                <p id={PHOTOS_ID.UPLOAD_UNAVAILABLE} className={styles.emptyUnavailable}>
                  {unavailableMessage}
                </p>
              )}
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div id={PHOTOS_ID.ALBUM} tabIndex={-1} className={styles.root}>
      <div className={styles.album}>
        <div className={styles.toolbar}>
          <h2 id={PHOTOS_ID.PHOTO_COUNT} tabIndex={-1} className={styles.photoCount}>
            {PHOTOS_TEXT.PHOTO_COUNT(photoCount)}
          </h2>
          {isUploadDisabled && (
            <p id={PHOTOS_ID.UPLOAD_UNAVAILABLE} className={styles.unavailable}>
              {unavailableMessage}
            </p>
          )}
          {uploadButton}
        </div>
        {photoGroupList.map((photoGroup) => (
          <PhotoGroupSection
            key={photoGroup.meetingId}
            clubId={clubId}
            photoGroup={photoGroup}
            isUploadDisabled={isUploadDisabled}
            onUpload={onUpload}
            onPhotoClick={(photoId) => onPhotoClick({ photoGroup, photoId })}
          />
        ))}
      </div>
    </div>
  );
}
