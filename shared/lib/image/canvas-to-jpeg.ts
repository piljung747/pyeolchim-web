const JPEG_TYPE = 'image/jpeg';

// 품질 인자는 주지 않고 브라우저 기본값을 쓴다
export function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('JPEG 로 인코딩하지 못했다'))), JPEG_TYPE);
  });
}
