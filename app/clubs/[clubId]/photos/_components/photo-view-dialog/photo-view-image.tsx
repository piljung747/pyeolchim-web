import Image from 'next/image';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toPhotoAltText } from '@/services/photo';

import { CLUB_FRAME_TEXT } from '../../../constants';
import { PHOTO_VIEW_DIALOG_TEXT } from './constants';
import type { PhotoViewImageProps } from './types';

const styles = {
  root: 'grid w-full place-items-center [container-type:size] *:col-start-1 *:row-start-1 md:w-[min(1080px,calc(100%-192px))]',
  image: 'relative overflow-hidden rounded-sm max-md:rounded-none',
  imageEmpty: 'bg-overlay-white/14',
  spinner: 'size-6 animate-spin rounded-full border-2 border-current border-t-transparent text-text-on-brand',
  failed: 'z-10 flex flex-col items-center gap-4',
  failedMessage: 'text-center text-label-16-semibold text-text-on-brand',
} as const;

// 불러오는 동안의 회색 자리와 그림이 같은 크기여야 다 받았을 때 화면이 움직이지 않는다
const toImageStyle = (widthPx: number, heightPx: number) => ({
  width: `min(100cqw, ${widthPx}px, ${(100 * widthPx) / heightPx}cqh)`,
  aspectRatio: `${widthPx} / ${heightPx}`,
});

export function PhotoViewImage({ photo, blobUri, isPending, isFailed, onRetry }: PhotoViewImageProps) {
  return (
    <div className={styles.root}>
      <div
        className={cn(styles.image, blobUri === null && styles.imageEmpty)}
        style={toImageStyle(photo.previewWidthPx, photo.previewHeightPx)}
      >
        {blobUri !== null && (
          <Image src={blobUri} alt={toPhotoAltText(photo)} fill unoptimized className="object-contain" />
        )}
      </div>
      {isPending && <span role="status" aria-label={CLUB_FRAME_TEXT.SPINNER_LABEL} className={styles.spinner} />}
      {isFailed && (
        <div className={styles.failed}>
          <p role="alert" className={styles.failedMessage}>
            {PHOTO_VIEW_DIALOG_TEXT.REQ_FAILED}
          </p>
          <Button type="button" variant="secondary" onClick={onRetry}>
            {PHOTO_VIEW_DIALOG_TEXT.RETRY}
          </Button>
        </div>
      )}
    </div>
  );
}
