// 브라우저 저장소에 두면 XSS 한 번에 읽히므로 메모리에만 둔다 — 새로고침으로 사라지면 리프레시 쿠키로 다시 받는다
let accessToken: string | null = null;
// 로그인·종료 전에 시작한 요청과 갱신의 늦은 응답이 지금 세션에 섞이지 않게, 참·거짓이 아니라 횟수로 시작한 시점을 가른다
let sessionChangeCount = 0;
let sessionStat: 'UNKNOWN' | 'ACTIVE' | 'UNAUTHORIZED' | 'ENDED' = 'UNKNOWN';
const sessionListenerSet = new Set<() => void>();

const updateSessionStat = (nextSessionStat: typeof sessionStat): void => {
  sessionStat = nextSessionStat;
  for (const listener of sessionListenerSet) listener();
};

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string): void {
  accessToken = token;
  // 갱신한 토큰도 401 을 받은 세션은 또 갱신해도 같으므로, 되풀이하지 않게 다시 로그인하거나 종료를 거치기 전에는 갱신 성공으로 풀지 않는다
  if (sessionStat !== 'UNAUTHORIZED') updateSessionStat('ACTIVE');
}

export function markSessionStarted(token: string): void {
  accessToken = token;
  sessionChangeCount += 1;
  updateSessionStat('ACTIVE');
}

export function clearAccessToken(): void {
  accessToken = null;
  sessionChangeCount += 1;
  updateSessionStat('ENDED');
}

// 다시 로그인하기 전에 나간 요청의 늦은 401 은 새 세션의 것이 아니다
export function markSessionUnauthorized(sentSessionChangeCount: number): void {
  if (sessionStat === 'ACTIVE' && sentSessionChangeCount === sessionChangeCount) updateSessionStat('UNAUTHORIZED');
}

export function getSessionChangeCount(): number {
  return sessionChangeCount;
}

export function getHasSession(): boolean | null {
  return sessionStat === 'UNKNOWN' ? null : sessionStat === 'ACTIVE';
}

export function subscribeHasSession(listener: () => void): () => void {
  sessionListenerSet.add(listener);
  return () => {
    sessionListenerSet.delete(listener);
  };
}
