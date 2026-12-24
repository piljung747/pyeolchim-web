'use client';

import Image from 'next/image';

import { usePhotoThumbnailUri } from '@/hooks/use-photo-thumbnail-uri';
import { cn } from '@/lib/utils';
import { HIDDEN_PHOTO_TEXT } from '@/services/photo';

import type { PhotoThumbnailProps } from '../types';

const styles = {
  root: 'relative block aspect-square overflow-hidden bg-bg-muted',
  image: 'object-cover',
  hiddenOverlay: 'absolute inset-0 bg-overlay-white/60',
  hiddenLabel:
    'absolute top-2 left-2 rounded-sm bg-text-primary px-2 py-1 text-caption-12-semibold whitespace-nowrap text-text-on-brand',
} as const;

// 그림을 받지 못하면 깨진 그림 대신 빈 칸으로 남긴다
export function PhotoThumbnail({ previewFileId, alt, isHidden = false, className }: PhotoThumbnailProps) {
  const { setTarget, blobUri } = usePhotoThumbnailUri(previewFileId);

  return (
    <span
      ref={setTarget}
      role={alt === undefined ? undefined : 'img'}
      aria-label={alt}
      className={cn(styles.root, className)}
    >
      {blobUri !== null && <Image src={blobUri} alt="" fill unoptimized className={styles.image} />}
      {isHidden && (
        <>
          <span className={styles.hiddenOverlay} />
          <span className={styles.hiddenLabel}>{HIDDEN_PHOTO_TEXT}</span>
        </>
      )}
    </span>
  );
}
