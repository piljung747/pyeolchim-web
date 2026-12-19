'use client';

import type { ReactNode } from 'react';

import { PermissionGuard } from '@/features/auth';

export default function MainLayout({ children }: { children: ReactNode }) {
  // 로그인 연동 전이라 권한 맵이 null 이다 — 등록된 라우트는 전부 막히고 미등록 라우트는 통과한다
  return <PermissionGuard perm={null}>{children}</PermissionGuard>;
}
