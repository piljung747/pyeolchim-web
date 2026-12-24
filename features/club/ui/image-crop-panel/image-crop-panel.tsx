'use client';

import { useEffect, useRef } from 'react';

import { MinusIcon } from '@/components/common/icons/minus-icon';
import { PlusIcon } from '@/components/common/icons/plus-icon';
import { Slider } from '@/components/ui/slider';
import type { ClubImageFieldKey } from '@/services/club';

import { CLUB_IMAGE_DIALOG_TEXT, ZOOM_PERCENT } from '../../constants';
import type { ImageCrop } from '../../use-image-crop';
import { ClubImagePreview } from '../club-image-preview/club-image-preview';
import { ImageCropArea } from '../image-crop-area/image-crop-area';

export interface ImageCropPanelProps {
  crop: ImageCrop;
  bitmap: ImageBitmap;
  fieldKey: ClubImageFieldKey;
  clubName: string;
  isDisabled: boolean;
}

const styles = {
  canvas: 'absolute inset-0 size-full',
  zoomRow: 'flex items-center gap-3',
  zoomIcon: 'shrink-0 text-text-secondary',
  zoomValue: 'shrink-0 text-label-13-medium text-text-secondary',
  caption: 'text-label-13-regular text-text-tertiary',
};

export function ImageCropPanel({ crop, bitmap, fieldKey, clubName, isDisabled }: ImageCropPanelProps) {
  const { zoomPercent, offset, cropRect, isSmall, changeZoom, changeOffset } = crop;
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !cropRect) return;
    const { width, height } = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, cropRect.x, cropRect.y, cropRect.width, cropRect.height, 0, 0, canvas.width, canvas.height);
  }, [bitmap, cropRect?.x, cropRect?.y, cropRect?.width, cropRect?.height]);

  return (
    <>
      <ImageCropArea
        bitmap={bitmap}
        fieldKey={fieldKey}
        zoom={zoomPercent / 100}
        offset={offset}
        onOffsetChange={changeOffset}
      />
      <div className={styles.zoomRow}>
        <MinusIcon className={styles.zoomIcon} aria-hidden="true" />
        <Slider
          min={ZOOM_PERCENT.MIN}
          max={ZOOM_PERCENT.MAX}
          step={ZOOM_PERCENT.STEP}
          value={[zoomPercent]}
          onValueChange={([value]) => changeZoom(value)}
          disabled={isDisabled}
          aria-label={CLUB_IMAGE_DIALOG_TEXT.ZOOM_LABEL}
        />
        <PlusIcon className={styles.zoomIcon} aria-hidden="true" />
        <span className={styles.zoomValue}>{CLUB_IMAGE_DIALOG_TEXT.ZOOM_VALUE(zoomPercent)}</span>
      </div>
      {isSmall && <p className={styles.caption}>{CLUB_IMAGE_DIALOG_TEXT.SMALL_IMAGE}</p>}
      <p className={styles.caption}>{CLUB_IMAGE_DIALOG_TEXT.FACE_GUIDE}</p>
      <ClubImagePreview fieldKey={fieldKey} clubName={clubName}>
        <canvas ref={previewCanvasRef} className={styles.canvas} aria-hidden="true" />
      </ClubImagePreview>
    </>
  );
}
