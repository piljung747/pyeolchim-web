import { clearAccessToken, getAccessToken, getSessionChangeCount, markSessionUnauthorized } from './access-token';
import { COMMON_ERROR_CODE } from './error-code';
import type { FieldErrorDetail } from './types';

// 서버가 200 으로 주면서 봉투 code 로 실패를 알리는 경우도 이 오류로 던진다
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly errors?: FieldErrorDetail[],
    readonly data?: unknown
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export interface RequestConfig {
  params?: Record<string, string | number | boolean | readonly string[] | undefined>;
  signal?: AbortSignal;
  skipRefresh?: boolean;
}

export interface SessionHandlers {
  refresh: () => Promise<void>;
  onSessionEnd: () => void;
}

interface RawApiResponse {
  code?: unknown;
  message?: unknown;
  errors?: unknown;
  data?: unknown;
}

export const API_BASE_URI = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
const SUCCESS_CODE = '000000';

let sessionHandlers: SessionHandlers | null = null;
let refreshPromise: Promise<boolean> | null = null;

// 리프레시 경로는 services/auth 가 알고 라우터·쿼리 캐시는 React 트리가 쥐고 있어서, 전송 계층은 등록받은 함수만 부른다
export function registerSessionHandlers(handlers: SessionHandlers): () => void {
  sessionHandlers = handlers;
  return () => {
    if (sessionHandlers === handlers) sessionHandlers = null;
  };
}

// 동시 401 이 각자 리프레시를 부르면 회전 정책에서 먼저 끝난 하나 말고는 전부 폐기된 리프레시 쿠키로 실패한다
// 기다리는 사이 로그인하거나 종료했으면 성공해도 false 다 — 다시 보내면 앞 계정의 쓰기가 새 계정의 토큰으로 나간다
function refreshOnce(handlers: SessionHandlers): Promise<boolean> {
  const sentSessionChangeCount = getSessionChangeCount();
  refreshPromise ??= handlers
    .refresh()
    .then(
      () => getSessionChangeCount() === sentSessionChangeCount,
      (error: unknown) => {
        // 네트워크 실패로는 종료하지 않는다 — 쿠키가 남은 채 로그인으로 보내면 middleware 가 되돌려 보낸다
        if (error instanceof HttpError && error.status === 401) {
          // 앞 세션의 늦은 401 로 새 세션을 끝내지 않는다
          if (getSessionChangeCount() !== sentSessionChangeCount) return false;
          clearAccessToken();
          handlers.onSessionEnd();
          return false;
        }
        throw error;
      }
    )
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

// httpClient 밖에서 나간 요청(TUS 업로드)도 같은 뮤텍스를 거쳐야 동시 갱신이 서로의 리프레시 쿠키를 폐기하지 않는다
export function refreshAccessTokenOnce(): Promise<boolean> {
  const handlers = sessionHandlers;
  return handlers ? refreshOnce(handlers) : Promise.resolve(false);
}

// rejectedValue 는 비밀번호도 그대로 실려 와 버리고, 모양이 다른 항목은 화면이 칸을 못 찾아 조용히 사라지므로 버린다
function toFieldErrors(raw: unknown): FieldErrorDetail[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const errors: FieldErrorDetail[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const { field, reason } = item as { field?: unknown; reason?: unknown };
    if (typeof field !== 'string' || typeof reason !== 'string') continue;
    errors.push({ field, reason });
  }
  return errors.length > 0 ? errors : undefined;
}

function toQuery(params: RequestConfig['params']): string {
  if (!params) return '';
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    // 목록 질의는 서버가 같은 키의 반복(k=a&k=b)으로 받는다
    if (Array.isArray(v)) v.forEach((item) => q.append(k, item));
    else q.append(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

// 게이트웨이가 봉투 없이 돌려주는 502·504 같은 실패 본문은 상태 코드만으로 다룬다
function toRawApiResponse(text: string): RawApiResponse | null {
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null ? (parsed as RawApiResponse) : null;
  } catch {
    return null;
  }
}

export function toHttpError(status: number, statusText: string, text: string): HttpError {
  const apiResponse = toRawApiResponse(text);
  return new HttpError(
    status,
    typeof apiResponse?.code === 'string' ? apiResponse.code : String(status),
    typeof apiResponse?.message === 'string' ? apiResponse.message : statusText,
    toFieldErrors(apiResponse?.errors),
    apiResponse?.data ?? undefined
  );
}

export function isRefreshTrigger(error: HttpError, config?: RequestConfig): boolean {
  // 로그인 실패(100007)도 401 이라 상태 코드만 보면 로그인 화면이 종료 절차로 튕긴다
  return !config?.skipRefresh && error.status === 401 && error.code === COMMON_ERROR_CODE.UNAUTHORIZED;
}

// 성공 본문은 JSON 과 파일 바이트로 갈려서 읽지 않고 넘긴다
export async function sendRequest(
  method: string,
  path: string,
  body?: unknown,
  config?: RequestConfig,
  isRetry = false
): Promise<Response> {
  const sentToken = getAccessToken();
  const sentSessionChangeCount = getSessionChangeCount();
  const res = await fetch(`${API_BASE_URI}${path}${toQuery(config?.params)}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      // 쿠키로 대상을 찾는 상태 변경 요청을 다른 사이트의 폼이 흉내 내지 못하게 서버가 이 헤더를 확인한다
      'X-Requested-With': 'XMLHttpRequest',
      ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : {}),
    },
    credentials: 'include',
    ...(config?.signal ? { signal: config.signal } : {}),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (res.ok) return res;

  const error = toHttpError(res.status, res.statusText, await res.text());

  const handlers = sessionHandlers;
  const hasSessionChangedSinceSent = getSessionChangeCount() !== sentSessionChangeCount;
  if (!isRetry && handlers && !hasSessionChangedSinceSent && isRefreshTrigger(error, config)) {
    const currentToken = getAccessToken();
    // 이 요청이 나간 사이 다른 요청이 이미 갱신했으면 리프레시 없이 새 토큰으로 다시 보낸다
    const refreshed = currentToken !== null && currentToken !== sentToken ? true : await refreshOnce(handlers);
    if (refreshed) return sendRequest(method, path, body, config, true);
  }
  if (isRetry && isRefreshTrigger(error, config)) markSessionUnauthorized(sentSessionChangeCount);
  throw error;
}

// 봉투째 돌려준다 — 여기서 벗기면 호출부가 code·errors 에 접근할 수 없다
async function request<T>(method: string, path: string, body?: unknown, config?: RequestConfig): Promise<T> {
  const res = await sendRequest(method, path, body, config);
  const text = await res.text();
  // 성공 응답의 해석 실패는 처리 여부를 모르는 상태라 HttpError 로 바꾸지 않고 그대로 던진다
  const payload: unknown = text ? JSON.parse(text) : null;
  const apiResponse = typeof payload === 'object' && payload !== null ? (payload as RawApiResponse) : null;
  if (apiResponse && typeof apiResponse.code === 'string' && apiResponse.code !== SUCCESS_CODE) {
    throw new HttpError(
      res.status,
      apiResponse.code,
      typeof apiResponse.message === 'string' ? apiResponse.message : '요청을 처리하지 못했습니다.',
      toFieldErrors(apiResponse.errors),
      apiResponse.data ?? undefined
    );
  }
  return payload as T;
}

export const httpClient = {
  get: <T>(path: string, config?: RequestConfig) => request<T>('GET', path, undefined, config),
  post: <T>(path: string, body?: unknown, config?: RequestConfig) => request<T>('POST', path, body, config),
  put: <T>(path: string, body?: unknown, config?: RequestConfig) => request<T>('PUT', path, body, config),
  delete: <T>(path: string, config?: RequestConfig) => request<T>('DELETE', path, undefined, config),
};
