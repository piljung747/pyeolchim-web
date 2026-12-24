'use client';

import { useRef } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { Toast, TOAST_TEXT } from '@/components/common/toast/toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { PHOTO_UPLOAD_DIALOG_TEXT, PHOTO_UPLOAD_ID } from './constants';
import { PhotoUploadForm } from './photo-upload-form';
import type { PhotoUploadDialogProps } from './types';
import { usePhotoUpload } from './use-photo-upload';

const styles = {
  content: 'w-140 overflow-hidden shadow-dialog',
  fixed: 'shrink-0',
  reason: 'mt-2 text-center text-label-13-regular text-text-tertiary',
} as const;

export function PhotoUploadDialog({
  clubId,
  defaultMeetingId,
  onUploaded,
  onClose,
  onFocusReturn,
}: PhotoUploadDialogProps) {
  const isUploadedRef = useRef(false);
  const {
    formProps,
    isFormFailed,
    isDialogDisabled,
    isSubmittable,
    reasonText,
    onFormRetry,
    onSubmit,
    onUnknownResultRetry,
  } = usePhotoUpload({
    clubId,
    defaultMeetingId,
    onUploaded: (uploadedPhotos) => {
      isUploadedRef.current = !uploadedPhotos.hasExcludedPhoto;
      onUploaded(uploadedPhotos);
    },
    onClose,
  });

  // [사진 고르기] 는 회차를 받은 뒤에 누를 수 있으므로 그때까지 상자에 둔다
  const handleOpenAutoFocus = (event: Event) => {
    event.preventDefault();
    document.getElementById(PHOTO_UPLOAD_ID.CONTENT)?.focus({ preventScroll: true });
  };

  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault();
    // 모두 올라간 뒤의 초점은 새 사진으로 가므로 연 버튼으로 되돌리지 않는다
    if (!isUploadedRef.current) onFocusReturn();
  };

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && !isDialogDisabled) onClose();
        }}
      >
        <DialogContent
          id={PHOTO_UPLOAD_ID.CONTENT}
          aria-describedby={undefined}
          className={styles.content}
          onOpenAutoFocus={handleOpenAutoFocus}
          onCloseAutoFocus={handleCloseAutoFocus}
        >
          <DialogHeader
            closeLabel={PHOTO_UPLOAD_DIALOG_TEXT.CLOSE}
            isCloseDisabled={isDialogDisabled}
            className={styles.fixed}
          >
            <DialogTitle>{PHOTO_UPLOAD_DIALOG_TEXT.TITLE}</DialogTitle>
          </DialogHeader>
          {isFormFailed ? <SectionFailed onRetry={onFormRetry} /> : <PhotoUploadForm {...formProps} />}
          <div className={styles.fixed}>
            <DialogFooter>
              <Button
                id={PHOTO_UPLOAD_ID.CANCEL}
                type="button"
                variant="secondary"
                size="lg"
                disabled={isDialogDisabled}
                onClick={onClose}
              >
                {PHOTO_UPLOAD_DIALOG_TEXT.CANCEL}
              </Button>
              <Button
                type="button"
                size="lg"
                disabled={!isSubmittable}
                isPending={formProps.state.isUploading}
                aria-describedby={reasonText === null ? undefined : PHOTO_UPLOAD_ID.REASON}
                onClick={onSubmit}
              >
                {PHOTO_UPLOAD_DIALOG_TEXT.SUBMIT}
              </Button>
            </DialogFooter>
            {reasonText !== null && (
              <p id={PHOTO_UPLOAD_ID.REASON} className={styles.reason}>
                {reasonText}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
      {/* 한 번에 하나만 두는 공통 토스트에 띄우면 늦게 온 다른 토스트가 [다시 확인] 을 덮어 팝업에서 나갈 수 없다 */}
      {formProps.state.hasUnknownResult && (
        <Toast
          variant="unknownResult"
          message={TOAST_TEXT.UNKNOWN_RESULT_MESSAGE}
          onRetry={onUnknownResultRetry}
          onOpenChange={() => {}}
        />
      )}
    </>
  );
}
