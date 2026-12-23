const CLUB_SERVICE_URI = process.env.E2E_CLUB_SERVICE_URI;
const MEETING_PREPARE_PATH = '/internal/v1/clubs/meetings/prepare';

export const CLUB_SERVICE_SKIP_REASON = 'club-service 직접 주소 없음 (E2E_CLUB_SERVICE_URI 미설정)';

export function isClubServiceConfigured(): boolean {
  return Boolean(CLUB_SERVICE_URI);
}

// 내부 API 는 게이트웨이가 라우팅하지 않고 local 에서는 배치도 돌지 않아 서비스에 직접 부른다
export async function prepareMeetingsByApi(): Promise<void> {
  if (!CLUB_SERVICE_URI) throw new Error(CLUB_SERVICE_SKIP_REASON);
  const url = `${CLUB_SERVICE_URI}${MEETING_PREPARE_PATH}`;
  // 설정한 주소에 닿지 않는 것은 표본 부족이 아니라 환경 결함이라 skip 하지 않고 실패시킨다
  const response = await fetch(url, { method: 'POST' });
  if (!response.ok) throw new Error(`club-service 가 ${response.status} 를 돌려줬다: ${url} ${await response.text()}`);
}
