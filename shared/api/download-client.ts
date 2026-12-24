import { sendRequest, type RequestConfig } from './http-client';

export interface DownloadedFile {
  blob: Blob;
  fileName: string | null;
}

const EXTENDED_FILE_NAME_PATTERN = /;\s*filename\*\s*=\s*UTF-8'[^']*'([^;\s]+)/i;
const FILE_NAME_PATTERN = /;\s*filename\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;\s]+))/i;

// 한글 이름은 filename* 에만 온전하게 실릴 수 있어 먼저 읽는다
function toFileName(contentDisposition: string | null): string | null {
  if (contentDisposition === null) return null;
  const extendedFileName = EXTENDED_FILE_NAME_PATTERN.exec(contentDisposition)?.[1];
  if (extendedFileName !== undefined) {
    try {
      return decodeURIComponent(extendedFileName);
    } catch {
      // 퍼센트 인코딩이 깨졌으면 filename 을 읽는다
    }
  }
  const match = FILE_NAME_PATTERN.exec(contentDisposition);
  return match?.[1]?.replace(/\\(.)/g, '$1') ?? match?.[2] ?? null;
}

async function download(path: string, config?: RequestConfig): Promise<DownloadedFile> {
  const res = await sendRequest('GET', path, undefined, config);
  return { blob: await res.blob(), fileName: toFileName(res.headers.get('Content-Disposition')) };
}

export const downloadClient = { download };
