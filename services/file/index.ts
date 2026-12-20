import { API_BASE_URI, uploadClient } from '@/shared/api';

import { FILE_API } from './constants';
import type { FilePurpose } from './types';

export * from './constants';
export * from './schema';
export type * from './types';

function toLastPathSegment(uri: string): string | undefined {
  return uri.split(/[?#]/)[0].split('/').filter(Boolean).pop();
}

// 파일 ID 는 업로드 주소의 마지막 마디다. 마지막 PATCH 가 성공했을 때만 uploadClient 가 주소를 돌려준다
export const uploadFile = async ({
  file,
  filename,
  filePurpose,
}: {
  file: Blob;
  filename: string;
  filePurpose: FilePurpose;
}): Promise<string> => {
  const uploadUri = await uploadClient.upload({
    path: FILE_API.TUS,
    file,
    metadata: { filePurpose, filename, filetype: file.type },
  });
  const fileId = toLastPathSegment(uploadUri);
  if (!fileId) throw new Error('업로드 주소에서 파일 ID 를 읽지 못했다');
  return fileId;
};

export const toPublicFileUri = (fileId: string): string => `${API_BASE_URI}${FILE_API.PUBLIC(fileId)}`;
