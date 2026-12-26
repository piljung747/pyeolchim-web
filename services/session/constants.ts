export const SESSION_API = {
  ME: '/v1/session/me',
} as const;

// 이 답을 기다리는 동안 화면의 모든 요청이 멈춘다. 넘기면 쓰던 글을 잃으므로 넉넉히 둔다
export const MAX_ACCOUNT_ID_REQ_DURATION_MS = 10_000;
