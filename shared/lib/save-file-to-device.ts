// 내려받기가 시작되기 전에 주소를 풀면 파일이 비거나 실패하는 브라우저가 있다
const BLOB_URI_RELEASE_DELAY_MS = 60_000;

export function saveFileToDevice({ blob, fileName }: { blob: Blob; fileName: string }): void {
  const blobUri = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUri;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(blobUri), BLOB_URI_RELEASE_DELAY_MS);
}
