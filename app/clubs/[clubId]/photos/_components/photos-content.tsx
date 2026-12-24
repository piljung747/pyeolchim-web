'use client';

import { useEffect, useRef, useState } from 'react';

import { usePhotoAlbum } from '@/hooks/queries/photo/use-photo-queries';
import { focusFirst } from '@/hooks/use-focus-after-render';
import { isFocusLost } from '@/hooks/use-return-focus';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';
import type { PhotoAlbumResponse, PhotoGroupResponse } from '@/services/photo';

import { NotFoundView } from '../../../../_components/not-found-view';
import { ClubFrame } from '../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../constants';
import { PHOTOS_ID } from '../constants';
import type { PhotosContentProps, PhotosFocusTarget, ViewingPhoto } from '../types';
import { PhotoUploadDialog } from './photo-upload-dialog/photo-upload-dialog';
import type { UploadedPhotos } from './photo-upload-dialog/types';
import { PhotoViewDialog } from './photo-view-dialog/photo-view-dialog';
import { PhotosView } from './photos-view';

// 묶음이 사라지면 제목으로, 마지막 사진까지 사라져 제목도 없으면 빈 상태로, 사진첩을 받지 못했으면 그 안내로 물러난다
const FALLBACK_ID_LIST: readonly string[] = [PHOTOS_ID.PHOTO_COUNT, PHOTOS_ID.UPLOAD, PHOTOS_ID.ALBUM];

const focusFirstById = (idList: readonly string[]) =>
  focusFirst([...idList, ...FALLBACK_ID_LIST].map((id) => document.getElementById(id)));

const scrollToPhotoGroup = (meetingId: PhotoGroupResponse['meetingId']) =>
  document.getElementById(PHOTOS_ID.GROUP(meetingId))?.scrollIntoView({ block: 'start' });

// 다시 시도하는 동안에는 누른 버튼이 사라져 초점을 본문 상자에 두므로, 상자의 초점도 잃은 것으로 본다
const isAlbumFocusLost = (): boolean => isFocusLost() || document.activeElement?.id === PHOTOS_ID.ALBUM;

const findPhotoGroup = (
  photoAlbum: PhotoAlbumResponse | undefined,
  meetingId: PhotoGroupResponse['meetingId']
): PhotoGroupResponse | undefined =>
  photoAlbum?.photoGroupList.find((photoGroup) => photoGroup.meetingId === meetingId);

export function PhotosContent({ clubId, initialMeetingId, initialPhotoId }: PhotosContentProps) {
  const { data, error, isError, isSuccess, isFetching, isStale, refetch } = usePhotoAlbum(clubId);
  // 다시 받은 사진첩에서 누른 버튼이 사라져도 팝업이 닫히지 않게, 버튼이 아니라 여기에 둔다
  const [uploadTarget, setUploadTarget] = useState<{ meetingId?: number } | null>(null);
  const [viewingPhoto, setViewingPhoto] = useState<ViewingPhoto | null>(null);
  const [focusTarget, setFocusTarget] = useState<PhotosFocusTarget | null>(null);
  // 사진을 올린 뒤의 사진첩을 받을 때까지 참이다. 앞의 사진첩에 올린 사진이 빠진 것을 알 수 없으므로 감춘다
  const [isAlbumOutdated, setIsAlbumOutdated] = useState(false);
  const isInitialTargetOpenedRef = useRef(false);

  // 받는 도중에 끊긴 조회는 앞의 성공으로 돌아가지만, 올리기가 남긴 낡음 표시는 새로 받아야 지워진다
  if (isAlbumOutdated && isSuccess && !isStale) setIsAlbumOutdated(false);

  const isOutdatedAlbumFetching = isAlbumOutdated && isFetching;

  // 닫힌 팝업과 다시 받은 사진첩이 그려진 뒤에 옮긴다. 그 사이 사람이 다른 곳으로 갔으면 옮기지 않는다
  useEffect(() => {
    if (focusTarget === null || !isAlbumFocusLost()) return;
    focusFirstById(focusTarget.idList);
    const { scrollMeetingId } = focusTarget;
    if (scrollMeetingId === undefined || isAlbumOutdated) {
      document.activeElement?.scrollIntoView({ block: 'nearest' });
    } else scrollToPhotoGroup(scrollMeetingId);
  }, [focusTarget, isAlbumOutdated, isOutdatedAlbumFetching]);

  if (isClubMemberRequiredError(error)) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;

  const openInitialTarget = () => {
    if (isInitialTargetOpenedRef.current) return;
    isInitialTargetOpenedRef.current = true;
    if (uploadTarget !== null || viewingPhoto !== null) return;
    const initialPhotoGroup = data?.photoGroupList.find(({ photoList }) =>
      photoList.some(({ photoId }) => photoId === initialPhotoId)
    );
    if (initialPhotoGroup !== undefined && initialPhotoId !== null) {
      setViewingPhoto({ photoGroup: initialPhotoGroup, photoId: initialPhotoId });
      return;
    }
    if (initialMeetingId === null || findPhotoGroup(data, initialMeetingId) === undefined) return;
    // 사진첩을 받는 동안 사람이 먼저 움직였으면 화면을 옮기지 않는다
    if (!isFocusLost()) return;
    scrollToPhotoGroup(initialMeetingId);
    focusFirstById([PHOTOS_ID.GROUP_LINK(initialMeetingId)]);
  };

  const handleUploaded = ({ meetingId, photoIdList, hasExcludedPhoto }: UploadedPhotos) => {
    if (!hasExcludedPhoto) setUploadTarget(null);
    setIsAlbumOutdated(true);
    const latestPhotoIdList = [...photoIdList].sort((a, b) => b - a);
    setFocusTarget({
      idList: [...latestPhotoIdList.map(PHOTOS_ID.PHOTO), PHOTOS_ID.GROUP_MORE(meetingId)],
      scrollMeetingId: meetingId,
    });
  };

  const closePhotoViewDialog = async (
    { photoGroup: { meetingId } }: ViewingPhoto,
    lastPhotoId: number | null
  ): Promise<void> => {
    setViewingPhoto(null);
    if (lastPhotoId !== null) {
      setFocusTarget({ idList: [PHOTOS_ID.PHOTO(lastPhotoId), PHOTOS_ID.GROUP_MORE(meetingId)] });
      // 숨기거나 지운 결과를 모르면 낡음 표시만 있다. 오래 본 뒤에 닫을 때도 그새 바뀐 것을 함께 받는다
      if (isStale) void refetch({ cancelRefetch: false });
      return;
    }
    // 지금 사진첩에는 없어진 사진이 아직 있어, 다시 받은 뒤에 남은 마지막 사진을 고른다
    const { data: photoAlbum } = await refetch({ cancelRefetch: false });
    const lastPhoto = findPhotoGroup(photoAlbum, meetingId)?.photoList.at(-1);
    setFocusTarget({
      idList: lastPhoto === undefined ? [] : [PHOTOS_ID.PHOTO(lastPhoto.photoId), PHOTOS_ID.GROUP_MORE(meetingId)],
    });
  };

  return (
    <>
      <ClubFrame clubId={clubId} selectedTab="photos">
        {() => (
          <PhotosView
            clubId={clubId}
            photoAlbum={isAlbumOutdated ? null : (data ?? null)}
            isFailed={(isAlbumOutdated ? !isFetching : isError) && !isUnauthorizedError(error)}
            isFetching={isFetching}
            onRetry={() => void refetch()}
            onAlbumReady={openInitialTarget}
            onUpload={(meetingId) => setUploadTarget({ meetingId })}
            onPhotoClick={setViewingPhoto}
          />
        )}
      </ClubFrame>
      {uploadTarget !== null && (
        <PhotoUploadDialog
          clubId={clubId}
          defaultMeetingId={uploadTarget.meetingId}
          onUploaded={handleUploaded}
          onClose={() => setUploadTarget(null)}
          onFocusReturn={() =>
            focusFirstById([
              ...(uploadTarget.meetingId === undefined ? [] : [PHOTOS_ID.GROUP_UPLOAD(uploadTarget.meetingId)]),
              PHOTOS_ID.UPLOAD,
            ])
          }
        />
      )}
      {viewingPhoto !== null && data !== undefined && (
        <PhotoViewDialog
          clubId={clubId}
          // 다른 사람이 묶음을 비우면 빈 묶음을 주어, 보던 사진이 지워진 때와 같이 닫게 한다
          photoGroup={
            findPhotoGroup(data, viewingPhoto.photoGroup.meetingId) ?? { ...viewingPhoto.photoGroup, photoList: [] }
          }
          photoId={viewingPhoto.photoId}
          photoHideable={data.photoHideable}
          onPhotoChange={(photoId) => setViewingPhoto({ ...viewingPhoto, photoId })}
          onClose={(lastPhotoId) => void closePhotoViewDialog(viewingPhoto, lastPhotoId)}
        />
      )}
    </>
  );
}
