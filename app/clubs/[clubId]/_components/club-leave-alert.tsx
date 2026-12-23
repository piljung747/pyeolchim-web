'use client';

import { useRouter } from 'next/navigation';
import { useRef } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useLeaveMyClub } from '@/hooks/queries/club/use-club-setting-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isLeaderLeaveNotAllowedError } from '@/services/club';

import { CLUB_LEAVE_ALERT_TEXT } from '../constants';
import type { ClubLeaveAlertProps } from '../types';
import { ClubAlertFrame } from './club-alert-frame';

export function ClubLeaveAlert({ clubId, isOpen, onClose, onFocusReturn }: ClubLeaveAlertProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const leaveMutation = useLeaveMyClub(clubId);
  // isPending 은 다음 렌더에야 버튼을 잠그므로, 그 사이의 둘째 클릭은 동기로 막는다
  const isLeaveStartedRef = useRef(false);
  // 나간 뒤 내 모임으로 옮겨 가는 동안에도 다시 누를 수 없게 처리 중으로 둔다
  const isLeaving = leaveMutation.isPending || leaveMutation.isSuccess;

  const handleLeaveError = (error: unknown) => {
    if (isUnauthorizedError(error)) return;
    if (isLeaderLeaveNotAllowedError(error)) {
      onClose();
      showToast({ message: CLUB_LEAVE_ALERT_TEXT.LEADER_LEAVE_NOT_ALLOWED });
      return;
    }
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const handleConfirm = () => {
    if (isLeaveStartedRef.current) return;
    isLeaveStartedRef.current = true;
    leaveMutation.mutate(undefined, {
      onSuccess: () => {
        router.replace(ROUTES.MY_CLUBS);
        showToast({ message: CLUB_LEAVE_ALERT_TEXT.LEFT });
      },
      onError: (error) => {
        isLeaveStartedRef.current = false;
        handleLeaveError(error);
      },
    });
  };

  return (
    <ClubAlertFrame
      isOpen={isOpen}
      isPending={isLeaving}
      title={CLUB_LEAVE_ALERT_TEXT.TITLE}
      description={CLUB_LEAVE_ALERT_TEXT.DESCRIPTION}
      confirmLabel={CLUB_LEAVE_ALERT_TEXT.CONFIRM}
      onClose={onClose}
      onConfirm={handleConfirm}
      onFocusReturn={onFocusReturn}
    />
  );
}
