'use client';

import { useRouter } from 'next/navigation';
import { useId, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ROUTES } from '@/constants/routes';
import { isUnauthorizedError } from '@/services/auth';
import {
  isClubClosedError,
  isMeetingNotFoundError,
  isMeetingNotPreparingError,
  isMyMemberRoleChangedError,
  toDtText,
} from '@/services/club';

import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { PREPARING_MEETING_DELETE_ALERT_TEXT } from '../constants';
import type { PreparingMeetingDeleteAlertProps } from '../types';

const styles = {
  option: 'relative flex flex-col gap-1 rounded-[10px] border border-border-default px-4 py-3',
  optionRow: 'flex items-center gap-2',
  optionCheckbox: 'disabled:opacity-45',
  // 상자 전체를 눌러 켜고 끌 수 있게 이름표의 누르는 영역을 상자에 펼친다
  optionLabel: 'text-label-15-medium before:absolute before:inset-0',
  optionDescription: 'text-label-13-regular text-text-tertiary',
} as const;

export function PreparingMeetingDeleteAlert({
  meeting: { clubId, startDtm },
  deleteMutation,
  isLeavingToClubHome,
  isOpen,
  onClose,
  onForbidden,
  onClubClosed,
  onMeetingNotPreparing,
  onFocusReturn,
}: PreparingMeetingDeleteAlertProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const checkboxId = useId();
  const descriptionId = useId();
  const [deleteRegularSchedule, setDeleteRegularSchedule] = useState(false);
  // isPending 은 다음 렌더에야 버튼을 잠그므로, 그 사이의 둘째 클릭은 동기로 막는다
  const isDeleteStartedRef = useRef(false);
  const isLocked = deleteMutation.isDeleting || isLeavingToClubHome;
  const startDtText = toDtText(startDtm);

  const handleClose = () => {
    setDeleteRegularSchedule(false);
    onClose();
  };

  // 뒤로 가기가 지운 화면으로 바로 돌아오지 않게 한다. 준비 화면에서 지우면 그 앞의 상세 주소는 기록에 남는다
  const leaveToMeetings = (message: string) => {
    router.replace(ROUTES.MEETINGS(clubId));
    showToast({ message });
  };

  const handleDeleteError = (error: unknown) => {
    if (isMeetingNotFoundError(error)) {
      return leaveToMeetings(PREPARING_MEETING_DELETE_ALERT_TEXT.DELETED(startDtText));
    }
    if (isClubClosedError(error)) return onClubClosed();
    isDeleteStartedRef.current = false;
    if (isUnauthorizedError(error)) return;
    if (isMyMemberRoleChangedError(error)) {
      handleClose();
      onForbidden();
      return;
    }
    if (isMeetingNotPreparingError(error)) {
      handleClose();
      showToast({ message: PREPARING_MEETING_DELETE_ALERT_TEXT.MEETING_NOT_PREPARING });
      onMeetingNotPreparing?.();
      return;
    }
    showToast({ message: PREPARING_MEETING_DELETE_ALERT_TEXT.DELETE_FAILED });
  };

  const handleConfirm = () => {
    if (isDeleteStartedRef.current) return;
    isDeleteStartedRef.current = true;
    deleteMutation.mutate(
      { deleteRegularSchedule },
      {
        onSuccess: () =>
          leaveToMeetings(
            deleteRegularSchedule
              ? PREPARING_MEETING_DELETE_ALERT_TEXT.REGULAR_SCHEDULE_DELETED
              : PREPARING_MEETING_DELETE_ALERT_TEXT.DELETED(startDtText)
          ),
        onError: handleDeleteError,
      }
    );
  };

  return (
    <ClubAlertFrame
      isOpen={isOpen}
      isPending={isLocked}
      title={PREPARING_MEETING_DELETE_ALERT_TEXT.TITLE(startDtText)}
      description={PREPARING_MEETING_DELETE_ALERT_TEXT.DESCRIPTION}
      confirmLabel={PREPARING_MEETING_DELETE_ALERT_TEXT.CONFIRM}
      onClose={handleClose}
      onConfirm={handleConfirm}
      onFocusReturn={onFocusReturn}
    >
      <div className={styles.option}>
        <div className={styles.optionRow}>
          <Checkbox
            id={checkboxId}
            className={styles.optionCheckbox}
            aria-describedby={descriptionId}
            checked={deleteRegularSchedule}
            disabled={isLocked}
            onCheckedChange={(checked) => setDeleteRegularSchedule(checked === true)}
          />
          <Label htmlFor={checkboxId} className={styles.optionLabel}>
            {PREPARING_MEETING_DELETE_ALERT_TEXT.REGULAR_SCHEDULE_DELETE}
          </Label>
        </div>
        <p id={descriptionId} className={styles.optionDescription}>
          {PREPARING_MEETING_DELETE_ALERT_TEXT.REGULAR_SCHEDULE_DELETE_DESCRIPTION}
        </p>
      </div>
    </ClubAlertFrame>
  );
}
