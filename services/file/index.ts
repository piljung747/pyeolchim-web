import {
  API_BASE_URI,
  downloadClient,
  HttpError,
  uploadClient,
  type DownloadedFile,
  type UploadProgress,
} from '@/shared/api';

import { FILE_API, FILE_ERROR_CODE } from './constants';
import type { FilePurpose } from './types';

export * from './constants';
export * from './schema';
export type * from './types';

function toLastPathSegment(uri: string): string | undefined {
  return uri.split(/[?#]/)[0].split('/').filter(Boolean).pop();
}

// 사진첩은 여러 장을 이어 올리는 사이에 토큰이 만료될 수 있고, 프로필 사진은 고르면 바로 올라가 다시 누를 [저장] 이 없다
const REFRESH_RETRY_FILE_PURPOSE_LIST: readonly FilePurpose[] = [
  'CLUB_PHOTO_ORIGINAL',
  'CLUB_PHOTO_PREVIEW',
  'PROFILE_IMAGE',
];

// 파일 ID 는 업로드 주소의 마지막 마디다. 마지막 PATCH 가 성공했을 때만 uploadClient 가 주소를 돌려준다
export const uploadFile = async ({
  file,
  filename,
  filePurpose,
  onProgress,
  openedSessionChangeCount,
}: {
  file: Blob;
  filename: string;
  filePurpose: FilePurpose;
  onProgress?: (progress: UploadProgress) => void;
  openedSessionChangeCount?: number;
}): Promise<string> => {
  const uploadUri = await uploadClient.upload({
    path: FILE_API.TUS,
    file,
    metadata: { filePurpose, filename, filetype: file.type },
    onProgress,
    openedSessionChangeCount,
    isRetriedAfterRefresh: REFRESH_RETRY_FILE_PURPOSE_LIST.includes(filePurpose),
  });
  const fileId = toLastPathSegment(uploadUri);
  if (!fileId) throw new Error('업로드 주소에서 파일 ID 를 읽지 못했다');
  return fileId;
};

// 원본 ID 와 보기용 ID 를 모두 받는다. 원본에만 파일 이름이 실린다
export const getPhotoFile = (fileId: string, signal?: AbortSignal): Promise<DownloadedFile> =>
  downloadClient.download(FILE_API.PHOTO(fileId), { signal });

export const getPhotoThumbnail = (previewFileId: string, signal?: AbortSignal): Promise<DownloadedFile> =>
  downloadClient.download(FILE_API.PHOTO_THUMBNAIL(previewFileId), { signal });

// 지웠거나 숨겨서 내가 볼 수 없는 사진의 파일이다
export const isFileNotFoundError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === FILE_ERROR_CODE.FILE_NOT_FOUND;

export const toPublicFileUri = (fileId: string): string => `${API_BASE_URI}${FILE_API.PUBLIC(fileId)}`;
