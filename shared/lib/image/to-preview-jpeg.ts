import { canvasToJpeg } from './canvas-to-jpeg';
import { decodeImageFile } from './decode-image-file';

export interface PreviewJpeg {
  blob: Blob;
  widthPx: number;
  heightPx: number;
}

// 큰 사진 한 장을 풀면 메모리를 수백 MB 쓰므로 부르는 쪽은 한 장씩 차례로 부른다
export async function toPreviewJpeg(file: File, maxLongSidePx: number): Promise<PreviewJpeg> {
  const bitmap = await decodeImageFile(file);
  const canvas = document.createElement('canvas');
  try {
    const scale = Math.min(1, maxLongSidePx / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas 2d 컨텍스트를 얻지 못했다');
    // JPEG 는 투명을 담지 못해 칠하지 않으면 PNG 의 투명한 곳이 검게 나온다
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }
  return { blob: await canvasToJpeg(canvas), widthPx: canvas.width, heightPx: canvas.height };
}
