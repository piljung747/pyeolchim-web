import { useEffect, useState } from 'react';

import type { ClubImageFieldKey } from '@/services/club';
import { cropImageToJpeg } from '@/shared/lib/image/crop-image-to-jpeg';
import { clampCropOffset, isSmallImage, toCropRect } from '@/shared/lib/image/crop-rect';

import { CLUB_IMAGE_FIELD_RULE, CROP_AREA, CROP_FRAME, ZOOM_PERCENT } from './constants';

const INITIAL_OFFSET = { x: 0, y: 0 };

export type ImageCrop = ReturnType<typeof useImageCrop>;

// 탭마다 따로 불러, 한 탭에서 자르던 사진이 다른 탭의 사진과 섞이지 않게 한다
export const useImageCrop = (fieldKey: ClubImageFieldKey) => {
  const { ratio, minLongSidePx, maxLongSidePx } = CLUB_IMAGE_FIELD_RULE[fieldKey];
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [zoomPercent, setZoomPercent] = useState<number>(ZOOM_PERCENT.MIN);
  const [offset, setOffset] = useState(INITIAL_OFFSET);

  useEffect(() => () => bitmap?.close(), [bitmap]);

  const cropState = bitmap
    ? {
        source: { width: bitmap.width, height: bitmap.height },
        area: CROP_AREA,
        frame: CROP_FRAME[fieldKey],
        zoom: zoomPercent / 100,
        offset,
      }
    : null;
  const cropRect = cropState ? toCropRect(cropState) : null;

  const changeBitmap = (nextBitmap: ImageBitmap | null) => {
    setBitmap(nextBitmap);
    setZoomPercent(ZOOM_PERCENT.MIN);
    setOffset(INITIAL_OFFSET);
  };

  const changeZoom = (nextZoomPercent: number) => {
    setZoomPercent(nextZoomPercent);
    if (cropState) setOffset(clampCropOffset({ ...cropState, zoom: nextZoomPercent / 100 }));
  };

  const cropToJpeg = async (): Promise<Blob> => {
    if (!bitmap || !cropRect) throw new Error('자를 사진이 없다');
    return cropImageToJpeg({ source: bitmap, cropRect, ratio, maxLongSidePx });
  };

  return {
    bitmap,
    zoomPercent,
    offset,
    cropRect,
    isSmall: cropRect !== null && isSmallImage(cropRect, minLongSidePx),
    changeBitmap,
    changeZoom,
    changeOffset: setOffset,
    cropToJpeg,
  };
};
