const HEIC_TYPE = 'image/heic';
const HEIC_EXTENSION = '.heic';

function isHeicFile(file: File): boolean {
  return file.type === HEIC_TYPE || (!file.type && file.name.toLowerCase().endsWith(HEIC_EXTENSION));
}

// Chrome·Edge 는 HEIC 를 그리지 못해 디코더가 필요하다. 디코더는 약 3MB 라 HEIC 를 고른 때만 내려받는다
export async function decodeImageFile(file: File): Promise<ImageBitmap> {
  if (isHeicFile(file)) {
    const { heicTo } = await import('heic-to/csp');
    return heicTo({ blob: file, type: 'bitmap' });
  }
  return createImageBitmap(file, { imageOrientation: 'from-image' });
}
