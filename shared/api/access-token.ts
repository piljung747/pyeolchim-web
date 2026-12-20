// 브라우저 저장소에 두면 XSS 한 번에 읽히므로 메모리에만 둔다 — 새로고침으로 사라지면 리프레시 쿠키로 다시 받는다
let accessToken: string | null = null;
// 종료 전에 나간 요청의 늦은 401 이 리프레시를 다시 부르지 않게, 참·거짓이 아니라 횟수로 요청이 나간 시점을 가른다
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
