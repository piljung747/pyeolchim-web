import { ADMIN_MENU_ID } from './constants';

// 미등록(fail-open)과 달리 권한 검사 없이 연다고 결정한 선언이라 fe-check 가 등록으로 인정한다
export const PUBLIC = 'PUBLIC' as const;

interface RoutePermissionRule {
  pattern: RegExp;
  menuId: number | typeof PUBLIC;
}

// 더 구체적인 규칙을 앞에 둔다 — 미등록 라우트는 fail-open 이고, 메뉴 ID 를 모르면 지어내지 말고 fe-check FAIL 을 남긴다
const ROUTE_PERMISSION_RULES: readonly RoutePermissionRule[] = [
  { pattern: /^\/dashboard\/?$/, menuId: ADMIN_MENU_ID.DASHBOARD },
];

export function resolveRouteMenuId(pathname: string): number | null {
  const normalized = pathname.endsWith('/') && pathname !== '/' ? pathname.slice(0, -1) : pathname;
  const menuId = ROUTE_PERMISSION_RULES.find((rule) => rule.pattern.test(normalized))?.menuId;
  return menuId === undefined || menuId === PUBLIC ? null : menuId;
}

export function hasPermission(
  perm: Record<string, number> | null,
  menuId: number,
  action: number
): boolean {
  if (!perm) return false;
  return ((perm[String(menuId)] ?? 0) & action) === action;
}
