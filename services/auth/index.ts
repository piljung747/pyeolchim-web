import {
  clearAccessToken,
  COMMON_ERROR_CODE,
  HttpError,
  httpClient,
  registerSessionHandlers,
  setAccessToken,
  type ApiResponse,
  type RequestConfig,
} from '@/shared/api';

import { AUTH_API, AUTH_ERROR_CODE } from './constants';
import type {
  LoginRequest,
  LoginResponse,
  SignupRequest,
  VerificationCodeConfirmRequest,
  VerificationCodeIssueRequest,
  VerificationCodeIssueResponse,
  VerificationCodeResendWaitResponse,
} from './types';

export * from './constants';
export * from './schema';
export type * from './types';

// 발급·확인·가입·로그인·리프레시 자신의 401(로그인 실패 100007, 리프레시 실패)은 리프레시 신호가 아니다. 로그아웃은 Bearer 엔드포인트라 리프레시를 탄다
const WITHOUT_REFRESH: RequestConfig = { skipRefresh: true };

export const issueVerificationCode = async (
  body: VerificationCodeIssueRequest
): Promise<VerificationCodeIssueResponse> => {
  const response = await httpClient.post<ApiResponse<VerificationCodeIssueResponse>>(
    AUTH_API.EMAIL_VERIFICATIONS,
    body,
    WITHOUT_REFRESH
  );
  return response.data;
};

export const confirmVerificationCode = async (body: VerificationCodeConfirmRequest): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(AUTH_API.EMAIL_VERIFICATIONS_CONFIRM, body, WITHOUT_REFRESH);
};

export const signup = async (body: SignupRequest): Promise<LoginResponse> => {
  const response = await httpClient.post<ApiResponse<LoginResponse>>(AUTH_API.SIGNUP, body, WITHOUT_REFRESH);
  setAccessToken(response.data.accessToken);
  return response.data;
};

export const login = async (body: LoginRequest): Promise<LoginResponse> => {
  const response = await httpClient.post<ApiResponse<LoginResponse>>(AUTH_API.LOGIN, body, WITHOUT_REFRESH);
  setAccessToken(response.data.accessToken);
  return response.data;
};

export const refreshAccessToken = async (): Promise<LoginResponse> => {
  const response = await httpClient.post<ApiResponse<LoginResponse>>(AUTH_API.REFRESH, undefined, WITHOUT_REFRESH);
  setAccessToken(response.data.accessToken);
  return response.data;
};

export const logout = async (): Promise<void> => {
  try {
    await httpClient.post<ApiResponse<null>>(AUTH_API.LOGOUT);
  } catch (error) {
    if (isUnauthorizedError(error)) clearAccessToken();
    throw error;
  }
  clearAccessToken();
};

export const registerSessionEndHandler = (onSessionEnd: () => void): (() => void) =>
  registerSessionHandlers({
    refresh: async () => {
      await refreshAccessToken();
    },
    onSessionEnd,
  });

export interface AuthErrorDetail {
  code: string | null;
  fields: string[];
  resendAvailableInSeconds: number | null;
}

function readResendAvailableInSeconds(data: unknown): number | null {
  const value = (data as Partial<VerificationCodeResendWaitResponse> | null | undefined)?.resendAvailableInSeconds;
  return typeof value === 'number' ? value : null;
}

// 화면은 전송 계층의 HttpError 를 모른다. code 가 null 이면 통신 실패다
export const parseAuthError = (error: unknown): AuthErrorDetail => {
  if (!(error instanceof HttpError)) return { code: null, fields: [], resendAvailableInSeconds: null };
  return {
    code: error.code,
    fields: error.code === COMMON_ERROR_CODE.BAD_REQUEST ? (error.errors ?? []).map((item) => item.field) : [],
    resendAvailableInSeconds:
      error.code === AUTH_ERROR_CODE.VERIFICATION_CODE_RESEND_TOO_SOON ? readResendAvailableInSeconds(error.data) : null,
  };
};

export const isUnauthorizedError = (error: unknown): boolean =>
  error instanceof HttpError && error.status === 401 && error.code === COMMON_ERROR_CODE.UNAUTHORIZED;
