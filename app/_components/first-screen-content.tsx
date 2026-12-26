'use client';

import { SessionGuard, useIsHomeVisible, useIsSessionMarkerReady } from '@/features/auth';

import type { FirstScreenContentProps } from '../types';
import { HomeContent } from './home-content';
import { ServiceIntroductionContent } from './service-introduction-content';

export function FirstScreenContent({ hasSessionMarker }: FirstScreenContentProps) {
  const isHomeVisible = useIsHomeVisible(hasSessionMarker);
  const isSessionMarkerReady = useIsSessionMarkerReady(hasSessionMarker);

  if (!isSessionMarkerReady) return null;
  if (!isHomeVisible) return <ServiceIntroductionContent />;

  return (
    <SessionGuard>
      <HomeContent />
    </SessionGuard>
  );
}
