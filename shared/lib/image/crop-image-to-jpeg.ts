import type { CropRect } from './crop-rect';

const JPEG_TYPE = 'image/jpeg';

interface CropImageToJpegParams {
  source: ImageBitmap;
  cropRect: CropRect;
  ratio: { width: number; height: number };
  maxLongSidePx: number;
}

function toOutputSize({ cropRect, ratio, maxLongSidePx }: CropImageToJpegParams): { width: number; height: number } {
  if (ratio.width >= ratio.height) {
    const width = Math.max(1, Math.min(maxLongSidePx, Math.round(cropRect.width)));
    return { width, height: Math.max(1, Math.round((width * ratio.height) / ratio.width)) };
  }
  const height = Math.max(1, Math.min(maxLongSidePx, Math.round(cropRect.height)));
  return { width: Math.max(1, Math.round((height * ratio.width) / ratio.height)), height };
}

// canvas 로 다시 그려 인코딩하므로 원본의 촬영 위치 같은 메타데이터가 실리지 않는다. 품질 인자는 주지 않고 브라우저 기본값을 쓴다
export function cropImageToJpeg(params: CropImageToJpegParams): Promise<Blob> {
  const { source, cropRect } = params;
  const { width, height } = toOutputSize(params);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new Error('canvas 2d 컨텍스트를 얻지 못했다'));
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, cropRect.x, cropRect.y, cropRect.width, cropRect.height, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('JPEG 로 인코딩하지 못했다'))), JPEG_TYPE);
  });
}
