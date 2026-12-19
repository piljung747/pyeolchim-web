'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { PERMISSION_ACTION } from '@/features/auth/constants';
import { hasPermission, resolveRouteMenuId } from '@/features/auth/route-permission';

// 미등록 경로는 통과시킨다(fail-open) — route-permission.ts 에 등록해야 막힌다
export function PermissionGuard({
  children,
  perm,
}: {
  children: ReactNode;
  perm: Record<string, number> | null;
}) {
  const pathname = usePathname();
  const menuId = resolveRouteMenuId(pathname);

  if (menuId !== null && !hasPermission(perm, menuId, PERMISSION_ACTION.READ)) {
    return <div role="alert">이 화면에 접근할 권한이 없습니다.</div>;
  }
  return <>{children}</>;
}
