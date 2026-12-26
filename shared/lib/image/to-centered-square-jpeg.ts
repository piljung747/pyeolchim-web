import { cropImageToJpeg } from './crop-image-to-jpeg';
import { toCenteredSquareCropRect } from './crop-rect';
import { decodeImageFile } from './decode-image-file';

export async function toCenteredSquareJpeg(file: File, maxLongSidePx: number): Promise<Blob> {
  const bitmap = await decodeImageFile(file);
  try {
    return await cropImageToJpeg({
      source: bitmap,
      cropRect: toCenteredSquareCropRect(bitmap),
      ratio: { width: 1, height: 1 },
      maxLongSidePx,
      backgroundColor: '#ffffff',
    });
  } finally {
    bitmap.close();
  }
}
