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
import { useReturnFocus } from '@/hooks/use-return-focus';

import { CLUB_MEMBER_REMOVE_ALERT_TEXT } from '../constants';
import type { ClubMemberAlertProps } from '../types';

// 공통 알럿은 화면 높이의 362/1117 지점에 서지만 이 알럿은 세로 가운데에 둔다
const styles = {
  content: 'top-1/2 max-h-[calc(100dvh-48px)] max-w-[calc(100%-32px)] -translate-y-1/2 break-keep wrap-break-word',
  description: 'whitespace-pre-line',
  action: 'flex-1',
} as const;

export function ClubMemberRemoveAlert({
  isOpen,
  nickname,
  isPending,
  onClose,
  onConfirm,
  onFocusReturn,
}: ClubMemberAlertProps) {
  // 저장이 실패하면 알럿이 남으므로 누른 버튼으로 되돌린다. 닫힌 뒤의 초점은 onFocusReturn 이 맡는다
  const rememberConfirmButton = useReturnFocus(isPending, () => {});

  // 요청 중에 닫히면 결과를 받을 자리가 사라지므로 ESC 도 [돌아가기] 도 받지 않는다
  const handleOpenChange = (open: boolean) => {
    if (!open && !isPending) onClose();
  };

  // 메뉴에서 연 알럿이라 초점을 되돌릴 트리거가 없다
  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault();
    onFocusReturn();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent className={styles.content} onCloseAutoFocus={handleCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{CLUB_MEMBER_REMOVE_ALERT_TEXT.TITLE(nickname)}</AlertDialogTitle>
          <AlertDialogDescription className={styles.description}>{CLUB_MEMBER_REMOVE_ALERT_TEXT.DESCRIPTION}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className={styles.action} disabled={isPending}>
            {CLUB_MEMBER_REMOVE_ALERT_TEXT.BACK}
          </AlertDialogCancel>
          <Button
            type="button"
            size="lg"
            className={styles.action}
            isPending={isPending}
            onClick={(event) => {
              rememberConfirmButton(event);
              onConfirm();
            }}
          >
            {CLUB_MEMBER_REMOVE_ALERT_TEXT.CONFIRM}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
