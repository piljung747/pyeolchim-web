import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

import { MEETING_UPDATE_TEXT } from '../constants';
import type { MeetingCancelAlertProps } from '../types';

// 공통 알럿은 화면 높이의 362/1117 지점에 서지만 이 알럿만 세로 가운데에 둔다
const styles = {
  content: 'top-1/2 max-h-[calc(100dvh-48px)] max-w-[calc(100%-32px)] -translate-y-1/2',
  action: 'flex-1',
} as const;

export function MeetingCancelAlert({ isOpen, meetingNo, rsvpCount, isPending, onClose, onConfirm }: MeetingCancelAlertProps) {
  // 취소 요청 중에 닫히면 결과를 받을 자리가 사라지므로 ESC 도 [돌아가기] 도 받지 않는다
  const handleOpenChange = (open: boolean) => {
    if (!open && !isPending) onClose();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent className={styles.content}>
        <AlertDialogHeader>
          <AlertDialogTitle>{MEETING_UPDATE_TEXT.MEETING_CANCEL_ALERT_TITLE(meetingNo)}</AlertDialogTitle>
          <AlertDialogDescription>{MEETING_UPDATE_TEXT.MEETING_CANCEL_ALERT_DESCRIPTION(rsvpCount)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className={styles.action} disabled={isPending}>
            {MEETING_UPDATE_TEXT.BACK}
          </AlertDialogCancel>
          <Button type="button" size="lg" className={styles.action} isPending={isPending} onClick={onConfirm}>
            {MEETING_UPDATE_TEXT.MEETING_CANCEL_CONFIRM}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
