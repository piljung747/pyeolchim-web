'use client';

import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';

import { Toast, TOAST_TEXT } from '@/components/common/toast/toast';
import { useToast } from '@/components/common/toast/use-toast';
import {
  Dialog,
  DialogContentPrimitive,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog';
import { useCleanUpDeletedPhoto, usePhotoFile, usePrefetchPhotoFile } from '@/hooks/queries/photo/use-photo-queries';
import { useBlobUri } from '@/hooks/use-blob-uri';
import { useCloseOnToastEscape } from '@/hooks/use-close-on-toast-escape';
import { focusFirst, useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { isFileNotFoundError } from '@/services/file';
import type { PhotoResponse } from '@/services/photo';

import { PHOTO_VIEW_DIALOG_TEXT } from './constants';
import { PhotoDeleteAlert } from './photo-delete-alert';
import { PhotoView } from './photo-view';
import type { PhotoMenuAction, PhotoViewDialogProps, PrevPhotoMove } from './types';
import { usePhotoActions } from './use-photo-actions';

const styles = {
  overlay: 'bg-bg-viewer/92',
  content: 'fixed inset-0 z-50 flex flex-col items-center text-text-on-brand outline-none md:pt-6',
} as const;

export function PhotoViewDialog({
  clubId,
  photoGroup,
  photoId,
  photoHideable,
  onPhotoChange,
  onClose,
}: PhotoViewDialogProps) {
  const { meetingId, meetingNo } = photoGroup;
  const { showToast } = useToast();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [excludedPhotoIdList, setExcludedPhotoIdList] = useState<readonly number[]>([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [prevPhotoMove, setPrevPhotoMove] = useState<PrevPhotoMove | null>(null);

  // 다시 받은 묶음에서 보던 사진이 빠지면, 다음 사진을 정할 때까지 그 사진이 있던 목록으로 그린다
  const [viewedPhotoList, setViewedPhotoList] = useState(photoGroup.photoList);
  const isDropped = photoGroup.photoList.every((item) => item.photoId !== photoId);
  if (!isDropped && viewedPhotoList !== photoGroup.photoList) setViewedPhotoList(photoGroup.photoList);

  const photoList = viewedPhotoList.filter((item) => !excludedPhotoIdList.includes(item.photoId));
  const photoIndex = photoList.findIndex((item) => item.photoId === photoId);
  const photo = photoList[photoIndex];
  const isInPhotoGroup = (item: PhotoResponse) =>
    photoGroup.photoList.some((groupPhoto) => groupPhoto.photoId === item.photoId);
  const prevPhoto = photoList.slice(0, photoIndex).findLast(isInPhotoGroup) ?? null;
  const nextPhoto = photoList.slice(photoIndex + 1).find(isInPhotoGroup) ?? null;
  const startPhoto =
    photoList.find((item) => item.photoId === prevPhotoMove?.startPhotoId && isInPhotoGroup(item)) ?? null;
  const isMovingToPrev = prevPhotoMove !== null && prevPhotoMove.startPhotoId !== null;
  const photoAfterExclude = isMovingToPrev ? (prevPhoto ?? startPhoto ?? nextPhoto) : nextPhoto;

  const { data: blob, error: fileError, isFetching, refetch: refetchFile } = usePhotoFile(photo.previewFileId);
  const blobUri = useBlobUri(blob);
  const prefetchPhotoFile = usePrefetchPhotoFile();
  const cleanUpDeletedPhoto = useCleanUpDeletedPhoto(clubId);
  const requestFocus = useFocusAfterRender(() => [menuButtonRef.current, closeButtonRef.current]);

  // 요청이 끝났을 때는 누를 때와 다른 사진을 보고 있을 수 있다
  const latestViewing = { photoId, prevPhoto, photoAfterExclude, prevPhotoMove, excludedPhotoIdList };
  const viewingRef = useRef(latestViewing);
  useEffect(() => {
    viewingRef.current = latestViewing;
  });

  const isDialogClosed = () => closeButtonRef.current === null;

  const excludePhoto = (excludedPhotoId: number, message: string) => {
    const viewing = viewingRef.current;
    // 숨기는 중에 다시 받은 묶음에서 먼저 빠졌으면 이미 알렸다
    if (viewing.excludedPhotoIdList.includes(excludedPhotoId)) return;
    if (viewing.prevPhotoMove?.toastMessage !== message) showToast({ message });
    const nextExcludedPhotoIdList = [...viewing.excludedPhotoIdList, excludedPhotoId];
    setExcludedPhotoIdList(nextExcludedPhotoIdList);
    // 사진 보기가 바로 닫히면 위의 effect 가 돌지 않는다
    viewingRef.current = { ...viewing, excludedPhotoIdList: nextExcludedPhotoIdList };
    if (isDialogClosed() || viewing.photoId !== excludedPhotoId) return;
    setIsMenuOpen(false);
    setIsDeleteAlertOpen(false);
    if (viewing.photoAfterExclude === null) return onClose(null);
    const isStillMovingToPrev = viewing.photoAfterExclude === viewing.prevPhoto;
    setPrevPhotoMove(
      (move) => move && { startPhotoId: isStillMovingToPrev ? move.startPhotoId : null, toastMessage: message }
    );
    onPhotoChange(viewing.photoAfterExclude.photoId);
  };

  const {
    savingPhotoIdList,
    pendingAction,
    unknownResultAction,
    getPhotoExcludeMessage,
    handleSave,
    handleHiddenUpdate,
    handleDelete,
  } = usePhotoActions({
    clubId,
    meetingId,
    onPhotoExclude: excludePhoto,
    onDeleteAlertClose: () => setIsDeleteAlertOpen(false),
    requestFocus,
  });

  const isDeletePending = pendingAction?.action === 'delete';

  const isFileNotFound = !isFetching && isFileNotFoundError(fileError);
  const isGone = isDropped || isFileNotFound;
  const isFileFailed = blob === undefined && !isFetching && fileError !== null && !isFileNotFound;
  const excludeGonePhoto = useEffectEvent(() => {
    cleanUpDeletedPhoto({ previewFileId: photo.previewFileId, meetingId });
    excludePhoto(photoId, getPhotoExcludeMessage(photoId));
  });
  // 지우는 중이면 그 요청의 결과가 알린다
  useEffect(() => {
    if (isGone && !isDeletePending) excludeGonePhoto();
  }, [isGone, isDeletePending, photoId]);

  const hasBlob = blob !== undefined;
  if (prevPhotoMove !== null && !isFetching && !isGone) {
    if (hasBlob) setPrevPhotoMove(null);
    // 받지 못한 채 멈추면 앞의 토스트는 사라지므로, 그 뒤에 지워진 것을 알면 다시 알린다
    else if (prevPhotoMove.toastMessage !== null) setPrevPhotoMove({ ...prevPhotoMove, toastMessage: null });
  }

  const prevFileId = prevPhoto?.previewFileId;
  const nextFileId = nextPhoto?.previewFileId;
  const prefetchFile = useEffectEvent((fileId: string | undefined) => {
    if (fileId !== undefined) prefetchPhotoFile(fileId);
  });
  // 보고 있는 사진을 먼저 받는다
  useEffect(() => {
    if (!hasBlob) return;
    prefetchFile(nextFileId);
    prefetchFile(prevFileId);
  }, [hasBlob, nextFileId, prevFileId]);

  const menuActionList: PhotoMenuAction[] = [];
  if (photoHideable) menuActionList.push(photo.hidden ? 'unhide' : 'hide');
  if (photo.deletable) menuActionList.push('delete');

  // 권한이 없어져 닫힌 메뉴와 알럿이 권한이 있는 다른 사진에서 다시 열리지 않게 상태까지 끈다
  if (isMenuOpen && menuActionList.length === 0) setIsMenuOpen(false);
  if (isDeleteAlertOpen && !photo.deletable && !isDeletePending) setIsDeleteAlertOpen(false);

  const moveToPrevPhoto = () => {
    if (prevPhoto === null) return;
    setPrevPhotoMove({ startPhotoId: photoId, toastMessage: null });
    onPhotoChange(prevPhoto.photoId);
  };

  const moveToNextPhoto = () => {
    if (nextPhoto === null) return;
    setPrevPhotoMove(null);
    onPhotoChange(nextPhoto.photoId);
  };

  const handleArrowKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (isMenuOpen || isDeleteAlertOpen) return;
    // Alt 와 함께 누르면 브라우저의 뒤로 가기다
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft') moveToPrevPhoto();
    if (event.key === 'ArrowRight') moveToNextPhoto();
  });
  // 처리 중에 비활성이 된 버튼은 초점을 잃어 키 입력이 대화상자로 오지 않으므로 window 에서 받는다
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => handleArrowKeyDown(event);
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const { onEscapeKeyDown, onKeyDown } = useCloseOnToastEscape(() => onClose(photoId));
  // 메뉴의 키 입력도 React 트리를 따라 올라온다. 메뉴를 닫은 ESC 가 사진 보기까지 닫지 않게 한다
  const handleContentKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof Node && event.currentTarget.contains(event.target)) onKeyDown(event);
  };

  const handleMenuSelect = (action: PhotoMenuAction) => {
    // 이미 보고 있는 사진이므로, 지우거나 지워진 것을 알면 다음 사진으로 간다
    setPrevPhotoMove(null);
    if (action === 'delete') setIsDeleteAlertOpen(true);
    else void handleHiddenUpdate(photo, action === 'hide');
  };

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose(photoId)}>
        <DialogPortal>
          <DialogOverlay className={styles.overlay} />
          <DialogContentPrimitive
            aria-describedby={undefined}
            className={styles.content}
            onEscapeKeyDown={onEscapeKeyDown}
            onKeyDown={handleContentKeyDown}
          >
            <DialogTitle className="sr-only">{PHOTO_VIEW_DIALOG_TEXT.TITLE}</DialogTitle>
            <PhotoView
              photo={photo}
              meetingNo={meetingNo}
              photoNo={photoIndex + 1}
              photoCount={photoList.length}
              blobUri={blobUri}
              isPending={!hasBlob && !isFileFailed}
              isFailed={isFileFailed}
              isPrevDisabled={prevPhoto === null}
              isNextDisabled={nextPhoto === null}
              isSaving={savingPhotoIdList.includes(photoId)}
              closeButtonRef={closeButtonRef}
              menuProps={{
                menuActionList,
                isOpen: isMenuOpen,
                isProcessing: pendingAction?.action === 'updateHidden' && pendingAction.photoId === photoId,
                isDisabled: pendingAction !== null,
                menuButtonRef,
                onOpenChange: setIsMenuOpen,
                onSelect: handleMenuSelect,
              }}
              onRetry={() => void refetchFile()}
              onPrevClick={moveToPrevPhoto}
              onNextClick={moveToNextPhoto}
              onSave={() => void handleSave(photo)}
            />
          </DialogContentPrimitive>
        </DialogPortal>
      </Dialog>
      <PhotoDeleteAlert
        isOpen={isDeleteAlertOpen}
        isPending={isDeletePending}
        onClose={() => setIsDeleteAlertOpen(false)}
        onConfirm={() => void handleDelete(photo)}
        onFocusReturn={() => focusFirst([menuButtonRef.current, closeButtonRef.current])}
      />
      {/* 한 번에 하나만 두는 공통 토스트에 띄우면 [저장] 의 토스트가 [다시 확인] 을 덮는다. 없어진 사진은 결과를 이미 안 것이다 */}
      {unknownResultAction !== null && !excludedPhotoIdList.includes(unknownResultAction.photoId) && (
        <Toast
          variant="unknownResult"
          message={TOAST_TEXT.UNKNOWN_RESULT_MESSAGE}
          onRetry={unknownResultAction.onRetry}
          onOpenChange={() => {}}
        />
      )}
    </>
  );
}
