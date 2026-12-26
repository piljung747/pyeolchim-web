import {
  COMMON_ERROR_CODE,
  HttpError,
  httpClient,
  markSessionStarted,
  type ApiResponse,
  type RequestConfig,
} from '@/shared/api';

import {
  AUTH_API,
  AUTH_ERROR_CODE,
  AUTH_FIELD_ERROR_MESSAGE,
  SIGNUP_METHOD_TEXT,
  SOCIAL_PROVIDER_SEGMENT,
  type AuthFieldErrorKey,
} from './constants';
import type {
  EmailRegisteredWithOtherSignupMethodResponse,
  LoginRequest,
  LoginResponse,
  PasswordResetRequest,
  SignupMethod,
  SignupRequest,
  SocialAuthorizationResponse,
  SocialLoginRequest,
  SocialProvider,
  SocialSignupRequest,
  SocialSignupRequiredResponse,
  SocialUnlinkResponse,
  VerificationCodeConfirmRequest,
  VerificationCodeIssueRequest,
  VerificationCodeIssueResponse,
  VerificationCodeResendWaitResponse,
} from './types';

export * from './constants';
export * from './schema';
export type * from './types';
export {
  clearSession,
  finishSessionReplace,
  getHasSession,
  getSessionChangeCount,
  getSessionStartCount,
  markSessionReplaced,
  refreshAccessTokenOnce,
  registerSessionHandlers,
  subscribeHasSession,
} from '@/shared/api';

// 이 설정을 쓰는 엔드포인트 자신의 401(로그인 실패 100007, 리프레시 실패)은 리프레시 신호가 아니다. 로그아웃은 Bearer 엔드포인트라 리프레시를 탄다
const WITHOUT_REFRESH: RequestConfig = { skipRefresh: true };
const GATEWAY_FAILURE_STATUSES: readonly number[] = [502, 504];
const WEB_URI_PROTOCOLS: readonly string[] = ['https:', 'http:'];
const SIGNUP_REJECTED_ERROR_CODE_LIST: readonly string[] = [
  ...Object.values(AUTH_ERROR_CODE),
  COMMON_ERROR_CODE.DUPLICATE_RESOURCE,
  COMMON_ERROR_CODE.BAD_REQUEST,
];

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

export const issuePasswordResetVerificationCode = async (
  body: VerificationCodeIssueRequest
): Promise<VerificationCodeIssueResponse> => {
  const response = await httpClient.post<ApiResponse<VerificationCodeIssueResponse>>(
    AUTH_API.PASSWORD_RESETS_EMAIL_VERIFICATIONS,
    body,
    WITHOUT_REFRESH
  );
  return response.data;
};

export const confirmPasswordResetVerificationCode = async (body: VerificationCodeConfirmRequest): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(AUTH_API.PASSWORD_RESETS_EMAIL_VERIFICATIONS_CONFIRM, body, WITHOUT_REFRESH);
};

export const resetPassword = async (body: PasswordResetRequest): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(AUTH_API.PASSWORD_RESETS, body, WITHOUT_REFRESH);
};

export const signup = async (body: SignupRequest): Promise<LoginResponse> => {
  const response = await httpClient.post<ApiResponse<LoginResponse>>(AUTH_API.SIGNUP, body, WITHOUT_REFRESH);
  markSessionStarted(response.data.accessToken, response.data.sessionId);
  return response.data;
};

export const login = async (body: LoginRequest): Promise<LoginResponse> => {
  const response = await httpClient.post<ApiResponse<LoginResponse>>(AUTH_API.LOGIN, body, WITHOUT_REFRESH);
  markSessionStarted(response.data.accessToken, response.data.sessionId);
  return response.data;
};

// 토큰은 여기서 심지 않는다 — 같은 세션인지 견주고 심는 일은 묶인 갱신 통로 한 곳이 맡는다
export const refreshAccessToken = async (): Promise<LoginResponse> => {
  const response = await httpClient.post<ApiResponse<LoginResponse>>(AUTH_API.REFRESH, undefined, WITHOUT_REFRESH);
  return response.data;
};

// 토큰과 세션 캐시는 여기서 비우지 않는다 — 정리와 이동은 세션 종료 절차 한 곳이 맡는다
export const logout = async (): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(AUTH_API.LOGOUT);
};

const isWebUri = (value: string): boolean => {
  try {
    return WEB_URI_PROTOCOLS.includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

// 받은 주소를 그대로 location 에 넣으므로 javascript: 같은 주소가 이 화면에서 실행되지 않게 웹 주소만 받는다
const requireWebAuthorizationUri = (response: SocialAuthorizationResponse): SocialAuthorizationResponse => {
  if (!isWebUri(response.authorizationUri)) throw new Error('제공자 인가 주소가 웹 주소가 아니다');
  return response;
};

export const issueSocialAuthorization = async (provider: SocialProvider): Promise<SocialAuthorizationResponse> => {
  const response = await httpClient.post<ApiResponse<SocialAuthorizationResponse>>(
    AUTH_API.SOCIAL_AUTHORIZATION(SOCIAL_PROVIDER_SEGMENT[provider]),
    undefined,
    WITHOUT_REFRESH
  );
  return requireWebAuthorizationUri(response.data);
};

export const socialLogin = async ({
  provider,
  ...body
}: SocialLoginRequest & { provider: SocialProvider }): Promise<LoginResponse> => {
  const response = await httpClient.post<ApiResponse<LoginResponse>>(
    AUTH_API.SOCIAL_LOGIN(SOCIAL_PROVIDER_SEGMENT[provider]),
    body,
    WITHOUT_REFRESH
  );
  markSessionStarted(response.data.accessToken, response.data.sessionId);
  return response.data;
};

export const issueSocialLinkAuthorization = async (provider: SocialProvider): Promise<SocialAuthorizationResponse> => {
  const response = await httpClient.post<ApiResponse<SocialAuthorizationResponse>>(
    AUTH_API.SOCIAL_LINK_AUTHORIZATION(SOCIAL_PROVIDER_SEGMENT[provider])
  );
  return requireWebAuthorizationUri(response.data);
};

export const linkSocial = async ({
  provider,
  ...body
}: SocialLoginRequest & { provider: SocialProvider }): Promise<void> => {
  await httpClient.post<ApiResponse<null>>(AUTH_API.SOCIAL_LINK(SOCIAL_PROVIDER_SEGMENT[provider]), body);
};

export const unlinkSocial = async (provider: SocialProvider): Promise<SocialUnlinkResponse> => {
  const response = await httpClient.delete<ApiResponse<SocialUnlinkResponse>>(
    AUTH_API.SOCIAL_LINK(SOCIAL_PROVIDER_SEGMENT[provider])
  );
  return response.data;
};

export const socialSignup = async (body: SocialSignupRequest): Promise<LoginResponse> => {
  const response = await httpClient.post<ApiResponse<LoginResponse>>(AUTH_API.SOCIAL_SIGNUP, body, WITHOUT_REFRESH);
  markSessionStarted(response.data.accessToken, response.data.sessionId);
  return response.data;
};

export const isSocialProvider = (value: unknown): value is SocialProvider =>
  typeof value === 'string' && Object.hasOwn(SOCIAL_PROVIDER_SEGMENT, value);

export const isSignupMethod = (value: unknown): value is SignupMethod =>
  typeof value === 'string' && Object.hasOwn(SIGNUP_METHOD_TEXT, value);

export const resolveSocialProvider = (raw: string | string[] | undefined): SocialProvider | null => {
  const matched = Object.entries(SOCIAL_PROVIDER_SEGMENT).find(([, segment]) => segment === raw)?.[0];
  return isSocialProvider(matched) ? matched : null;
};

// 화면은 전송 계층의 HttpError 를 모른다. 봉투 없는 HTTP 실패는 상태 숫자 문자열('502')이고, 응답이 없으면 null 이다
export const getErrorCode = (error: unknown): string | null =>
  error instanceof HttpError ? error.code : null;

// 봉투 code 를 받았으면 서버가 판정을 끝낸 것이라 결과 모름이 아니다
export const isUnknownResultError = (error: unknown): boolean => {
  if (!(error instanceof HttpError)) return true;
  return GATEWAY_FAILURE_STATUSES.includes(error.status) && error.code === String(error.status);
};

// 서버가 가입을 판정해 거부한 응답만 참이다. 5xx 봉투는 계정이 이미 만들어졌는지 말하지 않으므로 들지 않는다
export const isSignupRejectedError = (error: unknown): boolean =>
  error instanceof HttpError && SIGNUP_REJECTED_ERROR_CODE_LIST.includes(error.code);

export const isUnauthorizedError = (error: unknown): boolean =>
  error instanceof HttpError && error.status === 401 && error.code === COMMON_ERROR_CODE.UNAUTHORIZED;

export const isLastLoginMethodUnlinkNotAllowedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === AUTH_ERROR_CODE.LAST_LOGIN_METHOD_UNLINK_NOT_ALLOWED;

export const isLeaderWithdrawalNotAllowedError = (error: unknown): boolean =>
  error instanceof HttpError && error.code === AUTH_ERROR_CODE.LEADER_WITHDRAWAL_NOT_ALLOWED;

export const toProviderUnlinkMessage = (provider: SocialProvider): string =>
  `${SIGNUP_METHOD_TEXT[provider]} 연결은 ${SIGNUP_METHOD_TEXT[provider]} 설정에서 끊을 수 있어요`;

export const getResendAvailableInSeconds = (error: unknown): number | null => {
  if (!(error instanceof HttpError) || error.code !== AUTH_ERROR_CODE.VERIFICATION_CODE_RESEND_TOO_SOON) return null;
  const value = (error.data as Partial<VerificationCodeResendWaitResponse> | undefined)?.resendAvailableInSeconds;
  return typeof value === 'number' ? value : null;
};

// 100014 는 HTTP 200 이지만 봉투 code 가 실패라 전송 계층이 HttpError 로 던진다. 그래서 가입 갈래도 오류 쪽에서 고른다
export const getSocialSignupRequired = (error: unknown): SocialSignupRequiredResponse | null => {
  if (!(error instanceof HttpError) || error.code !== AUTH_ERROR_CODE.SOCIAL_SIGNUP_REQUIRED) return null;
  const nickname = (error.data as Partial<SocialSignupRequiredResponse> | undefined)?.nickname;
  return { nickname: typeof nickname === 'string' ? nickname : null };
};

export const getEmailRegisteredWithOtherSignupMethod = (
  error: unknown
): EmailRegisteredWithOtherSignupMethodResponse | null => {
  if (!(error instanceof HttpError) || error.code !== AUTH_ERROR_CODE.EMAIL_REGISTERED_WITH_OTHER_SIGNUP_METHOD) {
    return null;
  }
  const data = error.data as Partial<EmailRegisteredWithOtherSignupMethodResponse> | undefined;
  if (!isSignupMethod(data?.signupMethod)) return null;
  return { signupMethod: data.signupMethod, email: typeof data.email === 'string' ? data.email : null };
};

const isAuthFieldErrorKey = (field: string): field is AuthFieldErrorKey =>
  Object.hasOwn(AUTH_FIELD_ERROR_MESSAGE, field);

export const getAuthFieldErrorMessages = (error: unknown): Partial<Record<AuthFieldErrorKey, string>> => {
  if (!(error instanceof HttpError) || error.code !== COMMON_ERROR_CODE.BAD_REQUEST) return {};
  const messages: Partial<Record<AuthFieldErrorKey, string>> = {};
  for (const { field } of error.errors ?? []) {
    if (isAuthFieldErrorKey(field)) messages[field] = AUTH_FIELD_ERROR_MESSAGE[field];
  }
  return messages;
};
