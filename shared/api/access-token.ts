// 브라우저 저장소에 두면 XSS 한 번에 읽히므로 메모리에만 둔다 — 새로고침으로 사라지면 리프레시 쿠키로 다시 받는다
let accessToken: string | null = null;
// 갱신 응답의 것과 견주어 다른 탭에서 다시 로그인한 것을 안다. 새로고침 뒤처럼 모르면 null 이고, 그때의 첫 갱신은 견주지 않는다
let sessionId: string | null = null;
// 다시 로그인한 것이 같은 계정인지 견준다. 로그인·갱신 응답에는 없어, 세션 조회가 답하기 전에는 null 이다
let accountId: string | null = null;
// 로그인·종료 전에 시작한 요청과 갱신의 늦은 응답이 지금 세션에 섞이지 않게, 참·거짓이 아니라 횟수로 시작한 시점을 가른다
let sessionChangeCount = 0;
// 종료까지 세는 횟수로는 이 탭에서 새로 로그인했는지 알 수 없어 로그인만 따로 센다
let sessionStartCount = 0;
let replacedSessionChangeCount = 0;
let isReplacing = false;
let sessionStat: 'UNKNOWN' | 'ACTIVE' | 'UNAUTHORIZED' | 'ENDED' = 'UNKNOWN';
const sessionListenerSet = new Set<() => void>();

const updateSessionStat = (nextSessionStat: typeof sessionStat): void => {
  sessionStat = nextSessionStat;
  for (const listener of sessionListenerSet) listener();
};

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string, refreshedSessionId: string): void {
  // 갱신한 토큰도 401 을 받은 세션은 또 갱신해도 같으므로, 되풀이하지 않게 다시 로그인하거나 종료를 거치기 전에는 갱신 성공으로 풀지 않는다
  const isStillUnauthorized = sessionStat === 'UNAUTHORIZED' && !isOtherSession(refreshedSessionId);
  accessToken = token;
  sessionId = refreshedSessionId;
  if (!isStillUnauthorized) updateSessionStat('ACTIVE');
}

export function markSessionStarted(token: string, startedSessionId: string): void {
  accessToken = token;
  sessionId = startedSessionId;
  accountId = null;
  sessionStartCount += 1;
  sessionChangeCount += 1;
  updateSessionStat('ACTIVE');
}

export function isOtherSession(refreshedSessionId: string): boolean {
  return sessionId !== null && sessionId !== refreshedSessionId;
}

// 세션 ID 와 계정 ID 는 남긴다. 회원 탈퇴 화면이 종료를 미룬 동안에도 앞 계정의 화면이 살아 있어, 새 계정의 갱신을 알아봐야 한다
export function clearAccessToken(): void {
  accessToken = null;
  sessionChangeCount += 1;
  updateSessionStat('ENDED');
}

export function clearSession(): void {
  clearAccessToken();
  sessionId = null;
  accountId = null;
}

export function getSessionAccountId(): string | null {
  return accountId;
}

// 다시 로그인하기 전에 나간 세션 조회가 늦게 답하면 앞 계정의 것이다
export function setSessionAccountId(resSessionId: string, resAccountId: string): void {
  if (resSessionId === sessionId) accountId = resAccountId;
}

export function markSessionReplaced(): void {
  replacedSessionChangeCount = sessionChangeCount;
  isReplacing = true;
}

export function finishSessionReplace(): void {
  isReplacing = false;
}

export function isSessionReplacing(): boolean {
  return isReplacing;
}

export function isSentBeforeSessionReplaced(sentSessionChangeCount: number): boolean {
  return sentSessionChangeCount < replacedSessionChangeCount;
}

// 다시 로그인하기 전에 나간 요청의 늦은 401 은 새 세션의 것이 아니다. 같은 계정으로 이어 가면 횟수가 그대로라 토큰으로 가른다
export function markSessionUnauthorized(sentToken: string | null): void {
  if (sessionStat === 'ACTIVE' && sentToken === accessToken) updateSessionStat('UNAUTHORIZED');
}

export function getSessionChangeCount(): number {
  return sessionChangeCount;
}

export function getSessionStartCount(): number {
  return sessionStartCount;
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
