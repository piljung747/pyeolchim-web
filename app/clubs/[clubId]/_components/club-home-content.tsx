'use client';

import { notFound } from 'next/navigation';
import { useEffect } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isClubNotFoundError } from '@/services/club';

import type { ClubHomeContentProps } from '../types';
import { ClubHomeView } from './club-home-view';

export function ClubHomeContent({ clubId }: ClubHomeContentProps) {
  const club = useClub(clubId);
  const { showToast } = useToast();
  const isNotFound = club.isError && isClubNotFoundError(club.error);
  const failedDtm =
    club.isError && !isNotFound && !isUnauthorizedError(club.error) && club.data === undefined ? club.errorUpdatedAt : 0;

  useEffect(() => {
    if (failedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [failedDtm, showToast]);

  if (isNotFound) notFound();
  if (!club.data) return null;

  return <ClubHomeView club={club.data} />;
}
