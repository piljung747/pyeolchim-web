import type { FieldErrorDetail } from './types';

// 서버가 200 으로 주면서 봉투 code 로 실패를 알리는 경우도 이 오류로 던진다
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly errors?: FieldErrorDetail[]
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export interface RequestConfig {
  params?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
}

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
const SUCCESS_CODE = '000000';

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
    if (v !== undefined) q.append(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

// 봉투째 돌려준다 — 여기서 벗기면 호출부가 code·errors 에 접근할 수 없다
async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  config?: RequestConfig
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}${toQuery(config?.params)}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...(config?.signal ? { signal: config.signal } : {}),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const text = await res.text();
  const payload: unknown = text ? JSON.parse(text) : null;
  const envelope = payload as { code?: string; message?: string; errors?: unknown } | null;
  const errors = toFieldErrors(envelope?.errors);

  if (!res.ok) {
    throw new HttpError(res.status, envelope?.code ?? String(res.status), envelope?.message ?? res.statusText, errors);
  }
  if (envelope?.code !== undefined && envelope.code !== SUCCESS_CODE) {
    throw new HttpError(res.status, envelope.code, envelope.message ?? '요청을 처리하지 못했습니다.', errors);
  }
  return payload as T;
}

export const httpClient = {
  get: <T>(path: string, config?: RequestConfig) => request<T>('GET', path, undefined, config),
  post: <T>(path: string, body?: unknown, config?: RequestConfig) => request<T>('POST', path, body, config),
  put: <T>(path: string, body?: unknown, config?: RequestConfig) => request<T>('PUT', path, body, config),
  delete: <T>(path: string, config?: RequestConfig) => request<T>('DELETE', path, undefined, config),
};
