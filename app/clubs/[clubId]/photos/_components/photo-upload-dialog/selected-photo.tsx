import Image from 'next/image';

import { CheckIcon } from '@/components/common/icons/check-icon';
import { XMarkIcon } from '@/components/common/icons/x-mark-icon';
import { useBlobUri } from '@/hooks/use-blob-uri';

import { PHOTO_UPLOAD_DIALOG_TEXT, PHOTO_UPLOAD_ID } from './constants';
import type { SelectedPhotoProps } from './types';

const styles = {
  root: 'relative aspect-square overflow-hidden rounded-md bg-bg-muted',
  image: 'object-cover',
  spinnerArea: 'absolute inset-0 flex items-center justify-center',
  spinner: 'size-4 animate-spin rounded-full border-2 border-current border-t-transparent text-text-tertiary',
  overlay: 'absolute inset-0 bg-overlay-black/55',
  progress: 'absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-[2px] bg-overlay-white/30',
  progressFill: 'block h-full bg-overlay-white',
  failed:
    'absolute top-2 left-2 rounded-sm bg-text-danger px-2 py-1 text-caption-12-semibold whitespace-nowrap text-text-on-brand max-md:top-1 max-md:left-1 max-md:px-1.5 max-md:py-0.5',
  uploaded:
    'absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-bg-brand text-text-on-brand max-md:top-1 max-md:right-1 max-md:size-5',
  // 누름 영역 44 는 칸 밖으로 나가지 않게 안쪽으로만 넓힌다
  delete:
    'absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-overlay-black/55 text-text-on-brand outline-none before:absolute before:-top-1.5 before:-right-1.5 before:-bottom-3.5 before:-left-3.5 focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-45 max-md:top-1 max-md:right-1 max-md:size-5 max-md:before:-top-1 max-md:before:-right-1 max-md:before:-bottom-5 max-md:before:-left-5',
  deleteIcon: 'max-md:size-2.5',
} as const;

export function SelectedPhoto({ photo, photoNo, isDialogDisabled, onDelete }: SelectedPhotoProps) {
  const { selectedPhotoId, previewJpeg, selectedPhotoStat, progressPercent } = photo;
  const blobUri = useBlobUri(previewJpeg?.blob);
  const isUploaded = selectedPhotoStat === 'UPLOADED';

  return (
    <li className={styles.root}>
      {blobUri !== null && <Image src={blobUri} alt="" fill unoptimized className={styles.image} />}
      {previewJpeg === null && (
        <span className={styles.spinnerArea}>
          <span className={styles.spinner} />
        </span>
      )}
      {selectedPhotoStat !== null && !isUploaded && <span className={styles.overlay} />}
      {selectedPhotoStat === 'UPLOADING' && (
        <span className={styles.progress}>
          <span className={styles.progressFill} style={{ width: `${progressPercent}%` }} />
        </span>
      )}
      {selectedPhotoStat === 'UPLOAD_FAILED' && (
        <span className={styles.failed}>{PHOTO_UPLOAD_DIALOG_TEXT.UPLOAD_FAILED_LABEL}</span>
      )}
      {isUploaded ? (
        <span className={styles.uploaded}>
          <CheckIcon variant="imageOption" />
        </span>
      ) : (
        <button
          id={PHOTO_UPLOAD_ID.SELECTED_PHOTO_DELETE(selectedPhotoId)}
          type="button"
          aria-label={PHOTO_UPLOAD_DIALOG_TEXT.SELECTED_PHOTO_DELETE(photoNo)}
          disabled={isDialogDisabled}
          className={styles.delete}
          onClick={onDelete}
        >
          <XMarkIcon variant="selectedPhoto" className={styles.deleteIcon} />
        </button>
      )}
    </li>
  );
}
