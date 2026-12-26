import { canvasToJpeg } from './canvas-to-jpeg';
import type { CropRect } from './crop-rect';

interface CropImageToJpegParams {
  source: ImageBitmap;
  cropRect: CropRect;
  ratio: { width: number; height: number };
  maxLongSidePx: number;
  // JPEG 는 투명을 담지 못해, 주지 않으면 PNG 의 투명한 곳이 검게 나온다
  backgroundColor?: string;
}

function toOutputSize({ cropRect, ratio, maxLongSidePx }: CropImageToJpegParams): { width: number; height: number } {
  if (ratio.width >= ratio.height) {
    const width = Math.max(1, Math.min(maxLongSidePx, Math.round(cropRect.width)));
    return { width, height: Math.max(1, Math.round((width * ratio.height) / ratio.width)) };
  }
  const height = Math.max(1, Math.min(maxLongSidePx, Math.round(cropRect.height)));
  return { width: Math.max(1, Math.round((height * ratio.width) / ratio.height)), height };
}

// canvas 로 다시 그려 인코딩하므로 원본의 촬영 위치 같은 메타데이터가 실리지 않는다
export function cropImageToJpeg(params: CropImageToJpegParams): Promise<Blob> {
  const { source, cropRect, backgroundColor } = params;
  const { width, height } = toOutputSize(params);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new Error('canvas 2d 컨텍스트를 얻지 못했다'));
  if (backgroundColor !== undefined) {
    context.fillStyle = backgroundColor;
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, cropRect.x, cropRect.y, cropRect.width, cropRect.height, 0, 0, width, height);
  return canvasToJpeg(canvas);
}
