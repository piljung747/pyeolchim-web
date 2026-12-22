'use client';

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

import { JOIN_REQUEST_CANCEL_ALERT_TEXT } from '../../constants';

export interface JoinRequestCancelAlertProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onConfirm: () => void;
}

// 공통 알럿은 화면 높이의 362/1117 지점에 서지만 이 알럿은 세로 가운데에 둔다
const styles = {
  content: 'top-1/2 max-h-[calc(100dvh-48px)] max-w-[calc(100%-32px)] -translate-y-1/2 max-md:p-5',
  action: 'flex-1',
} as const;

// 데이터를 부르지 않는 표시 전용 알럿이다. 취소 요청과 결과 처리는 띄운 화면이 onConfirm 에서 한다
export function JoinRequestCancelAlert({ open, onOpenChange, isSubmitting, onConfirm }: JoinRequestCancelAlertProps) {
  // 취소 요청 중에 닫히면 결과를 받을 자리가 사라지므로 Esc 도 [돌아가기] 도 받지 않는다
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isSubmitting) return;
    onOpenChange(nextOpen);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent variant="titled" className={styles.content}>
        <AlertDialogHeader>
          <AlertDialogTitle>{JOIN_REQUEST_CANCEL_ALERT_TEXT.TITLE}</AlertDialogTitle>
          <AlertDialogDescription>{JOIN_REQUEST_CANCEL_ALERT_TEXT.DESCRIPTION}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className={styles.action} disabled={isSubmitting}>
            {JOIN_REQUEST_CANCEL_ALERT_TEXT.BACK}
          </AlertDialogCancel>
          <Button type="button" size="lg" className={styles.action} isPending={isSubmitting} onClick={onConfirm}>
            {JOIN_REQUEST_CANCEL_ALERT_TEXT.CONFIRM}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
