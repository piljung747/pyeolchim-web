import type { DetailedError } from 'tus-js-client';

import { getAccessToken, getSessionChangeCount } from './access-token';
import { COMMON_ERROR_CODE } from './error-code';
import { API_BASE_URI, refreshAccessTokenOnce, toHttpError } from './http-client';

export interface UploadRequest {
  path: string;
  file: Blob;
  metadata: Record<string, string>;
}

// 끊긴 업로드를 다시 보내지 않으므로 401 도 갱신만 한 번 거치고 이 업로드는 실패로 끝낸다
async function toUploadError(error: Error, sentToken: string | null, sentSessionChangeCount: number): Promise<Error> {
  const response = 'originalResponse' in error ? (error as DetailedError).originalResponse : null;
  if (!response) return error;
  const httpError = toHttpError(response.getStatus(), '', response.getBody() ?? '');
  const isRefreshTrigger = httpError.status === 401 && httpError.code === COMMON_ERROR_CODE.UNAUTHORIZED;
  const currentToken = getAccessToken();
  const hasRefreshedSinceSent = currentToken !== null && currentToken !== sentToken;
  if (isRefreshTrigger && !hasRefreshedSinceSent && getSessionChangeCount() === sentSessionChangeCount) {
    await refreshAccessTokenOnce().catch(() => false);
  }
  return httpError;
}

// 성공하면 업로드 주소(생성 응답 Location 을 엔드포인트 기준으로 푼 절대 주소)를 돌려준다
async function upload({ path, file, metadata }: UploadRequest): Promise<string> {
  // 브라우저 전용 라이브러리라 모듈 최상단에서 import 하면 서버 렌더링과 첫 화면 번들에 들어간다
  const { Upload } = await import('tus-js-client');
  const sentSessionChangeCount = getSessionChangeCount();
  let sentToken: string | null = null;

  return new Promise<string>((resolve, reject) => {
    const tusUpload = new Upload(file, {
      endpoint: `${API_BASE_URI}${path}`,
      metadata,
      retryDelays: null,
      // 켜 두면 이어 올리기 주소가 localStorage 에 남는다
      storeFingerprintForResuming: false,
      onBeforeRequest: (req) => {
        sentToken = getAccessToken();
        if (sentToken) req.setHeader('Authorization', `Bearer ${sentToken}`);
      },
      onSuccess: () => {
        if (tusUpload.url) resolve(tusUpload.url);
        else reject(new Error('업로드 주소를 받지 못했다'));
      },
      onError: (error) => {
        void toUploadError(error, sentToken, sentSessionChangeCount).then(reject);
      },
    });
    tusUpload.start();
  });
}

export const uploadClient = { upload };
