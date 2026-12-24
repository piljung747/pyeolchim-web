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
import { useCloseOnToastEscape } from '@/hooks/use-close-on-toast-escape';
import { useReturnFocus } from '@/hooks/use-return-focus';

import { CLUB_ALERT_FRAME_TEXT } from '../constants';
import type { ClubAlertFrameProps } from '../types';

// 공통 알럿은 화면 높이의 362/1117 지점에 서지만 이 알럿은 세로 가운데에 둔다
const styles = {
  content: 'top-1/2 max-h-[calc(100dvh-48px)] max-w-[calc(100%-32px)] -translate-y-1/2 break-keep wrap-break-word',
  description: 'whitespace-pre-line',
  action: 'flex-1',
} as const;

export function ClubAlertFrame({
  isOpen,
  isPending,
  title,
  description,
  confirmLabel,
  cancelLabel = CLUB_ALERT_FRAME_TEXT.BACK,
  onClose,
  onConfirm,
  onFocusReturn,
  overlayClassName,
  children,
}: ClubAlertFrameProps) {
  // 저장이 실패하면 알럿이 남으므로 누른 버튼으로 되돌린다. 닫힌 뒤의 초점은 onFocusReturn 이 맡는다
  const rememberConfirmButton = useReturnFocus(isPending, () => {});

  // 요청 중에 닫히면 결과를 받을 자리가 사라지므로 ESC 도 왼쪽 버튼도 받지 않는다
  const handleOpenChange = (open: boolean) => {
    if (!open && !isPending) onClose();
  };
  const escapeHandlers = useCloseOnToastEscape(() => handleOpenChange(false));

  // 라디오와 토글, 모임 머리 메뉴도 여는 알럿이라 초점을 되돌릴 트리거가 없다
  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault();
    onFocusReturn();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        className={styles.content}
        overlayClassName={overlayClassName}
        {...escapeHandlers}
        onCloseAutoFocus={handleCloseAutoFocus}
        {...(description === undefined && { 'aria-describedby': undefined })}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description !== undefined && (
            <AlertDialogDescription className={styles.description}>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel className={styles.action} disabled={isPending}>
            {cancelLabel}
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
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
