// 메뉴 ID 는 서버 권한 맵의 키라 지어내지 않는다 — 틀린 번호는 그 화면만 조용히 403 이 되거나 검사를 통과시킨다
export const ADMIN_MENU_ID = {
  DASHBOARD: 1,
} as const;

export const PERMISSION_ACTION = {
  READ: 1,
  WRITE: 2,
} as const;
