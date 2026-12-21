const ROUTE_ID_PATTERN = /^\d+$/;

// 주소의 ID 조각은 사용자가 고칠 수 있는 값이라, 양의 안전 정수가 아니면 서버에 보내지 않고 없는 페이지로 보낸다
export const resolveRouteId = (rawRouteId: string): number | null => {
  const routeId = Number(rawRouteId);
  if (!ROUTE_ID_PATTERN.test(rawRouteId) || !Number.isSafeInteger(routeId) || routeId < 1) return null;
  return routeId;
};
