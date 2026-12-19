// 브라우저 저장소에 두면 XSS 한 번에 읽히므로 메모리에만 둔다 — 새로고침으로 사라지면 리프레시 쿠키로 다시 받는다
let accessToken: string | null = null;
// 종료 전에 나간 요청의 늦은 401 은 다시 리프레시하면 안 되고, 종료 뒤에 나간 요청은 다른 탭이 되살린 쿠키로 리프레시해야 해서
// 참·거짓 표시가 아니라 종료 횟수로 요청이 나간 시점을 가른다
let sessionEndCount = 0;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}

export function markSessionEnded(): void {
  accessToken = null;
  sessionEndCount += 1;
}

export function getSessionEndCount(): number {
  return sessionEndCount;
}
