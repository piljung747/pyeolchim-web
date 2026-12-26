import type { DetailedError } from 'tus-js-client';

import { getAccessToken, getSessionChangeCount, isSessionReplacing, markSessionUnauthorized } from './access-token';
import {
  API_BASE_URI,
  HttpError,
  isRefreshTrigger,
  neverSettle,
  refreshAccessTokenOnce,
  throwSessionChanged,
  throwUnlessSessionReplaced,
  toHttpError,
} from './http-client';

export interface UploadProgress {
  uploadedSizeBytes: number;
}

export interface UploadRequest {
  path: string;
  file: Blob;
  metadata: Record<string, string>;
  // 갱신한 뒤 처음부터 다시 올리면 0 부터 다시 부른다
  onProgress?: (progress: UploadProgress) => void;
  // 끊긴 업로드는 다시 보내지 않지만, 401 은 저장된 바이트가 없어 처음부터 한 번 더 보낼 수 있다
  isRetriedAfterRefresh?: boolean;
  // 올리기 전에 파일을 만드는 화면은 그동안 바뀐 계정으로 올리지 않게 시작한 때의 것을 준다
  openedSessionChangeCount?: number;
}

function toUploadError(error: Error): Error {
  const response = 'originalResponse' in error ? (error as DetailedError).originalResponse : null;
  return response ? toHttpError(response.getStatus(), '', response.getBody() ?? '') : error;
}

async function hasRefreshedAfterUnauthorized(sentToken: string | null): Promise<boolean> {
  const currentToken = getAccessToken();
  if (currentToken !== null && currentToken !== sentToken) return true;
  return refreshAccessTokenOnce().catch(() => false);
}

// 성공하면 업로드 주소(생성 응답 Location 을 엔드포인트 기준으로 푼 절대 주소)를 돌려준다
async function upload(request: UploadRequest, isRetry = false): Promise<string> {
  if (isSessionReplacing()) return neverSettle();
  const { path, file, metadata, onProgress, isRetriedAfterRefresh = false } = request;
  const sentSessionChangeCount = request.openedSessionChangeCount ?? getSessionChangeCount();
  // 브라우저 전용 라이브러리라 모듈 최상단에서 import 하면 서버 렌더링과 첫 화면 번들에 들어간다
  const { Upload } = await import('tus-js-client');
  const hasSessionChanged = () => getSessionChangeCount() !== sentSessionChangeCount;
  let sentToken: string | null = null;

  try {
    const uploadUri = await new Promise<string>((resolve, reject) => {
      const tusUpload = new Upload(file, {
        endpoint: `${API_BASE_URI}${path}`,
        metadata,
        retryDelays: null,
        // 켜 두면 이어 올리기 주소가 localStorage 에 남는다
        storeFingerprintForResuming: false,
        onBeforeRequest: (req) => {
          // 생성과 본문 사이에 계정이 바뀌면 앞 계정의 파일이 새 계정의 토큰으로 나간다
          if (hasSessionChanged()) throw new Error('업로드를 시작한 세션이 아니다');
          sentToken = getAccessToken();
          if (sentToken) req.setHeader('Authorization', `Bearer ${sentToken}`);
        },
        onProgress: (uploadedSizeBytes) => onProgress?.({ uploadedSizeBytes }),
        onSuccess: () => {
          if (tusUpload.url) resolve(tusUpload.url);
          else reject(new Error('업로드 주소를 받지 못했다'));
        },
        onError: (error) => reject(toUploadError(error)),
      });
      tusUpload.start();
    });
    if (!hasSessionChanged()) return uploadUri;
  } catch (error) {
    if (!hasSessionChanged()) {
      if (!(error instanceof HttpError) || !isRefreshTrigger(error)) throw error;
      if (isRetry) {
        markSessionUnauthorized(sentToken);
        throw error;
      }
      const hasRefreshed = await hasRefreshedAfterUnauthorized(sentToken);
      if (!hasRefreshed || !isRetriedAfterRefresh) return throwUnlessSessionReplaced(error, sentSessionChangeCount);
      return upload({ ...request, openedSessionChangeCount: sentSessionChangeCount }, true);
    }
  }
  // 올린 파일을 저장하는 다음 요청이 새 계정의 토큰으로 나가지 않게 성공도 알리지 않는다
  return throwSessionChanged(sentSessionChangeCount);
}

export const uploadClient = { upload: (request: UploadRequest): Promise<string> => upload(request) };
