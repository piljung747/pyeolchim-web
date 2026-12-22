'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { saveInviteCode } from '@/features/club';
import { useConfirmInviteCode } from '@/hooks/queries/club/use-club-queries';
import { cn } from '@/lib/utils';
import { isUnauthorizedError } from '@/services/auth';
import { CLUB_ERROR_CODE, getErrorCode, getInviteCodeErrorMessage, isUnknownResultError } from '@/services/club';

import { INVITE_CODE_CONFIRM_DIALOG_TEXT, INVITE_CODE_LENGTH } from './constants';
import { InviteCodeField, type InviteCodeFieldVariant } from './invite-code-field';

interface InviteCodeConfirmDialogProps {
  onClose: () => void;
}

const ID = {
  DESCRIPTION: 'invite-code-confirm-description',
  INVITE_CODE: 'invite-code-confirm-invite-code',
  MESSAGE: 'invite-code-confirm-message',
} as const;

const styles = {
  content: 'w-110 gap-5 p-7',
  head: 'flex flex-col gap-1.5',
  description: 'text-label-15-regular text-text-secondary',
  codeGroup: 'flex flex-col gap-2',
  message: 'text-label-13-regular text-text-tertiary',
  dangerMessage: 'text-text-danger',
  footer: 'pt-1',
};

export function InviteCodeConfirmDialog({ onClose }: InviteCodeConfirmDialogProps) {
  const router = useRouter();
  const { showToast, hideToast } = useToast();
  const confirmMutation = useConfirmInviteCode();
  const [inviteCode, setInviteCode] = useState('');
  const [inviteCodeError, setInviteCodeError] = useState<unknown>(null);
  const unknownResultToastIdRef = useRef<number | null>(null);

  const isLocked = getErrorCode(inviteCodeError) === CLUB_ERROR_CODE.INVITE_CODE_LOCKED;
  const errorMessage = getInviteCodeErrorMessage(inviteCodeError);
  const fieldVariant: InviteCodeFieldVariant = isLocked ? 'locked' : errorMessage ? 'invalid' : 'default';
  const isSubmitting = confirmMutation.isPending || confirmMutation.isSuccess;
  const isSubmittable = inviteCode.length === INVITE_CODE_LENGTH && !isLocked;

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  // 팝업을 닫은 뒤의 [다시 확인] 은 결과를 보일 자리가 없으므로 토스트를 함께 닫는다
  useEffect(
    () => () => {
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    },
    [hideToast]
  );

  const handleError = (error: unknown, requestedInviteCode: string) => {
    if (isUnknownResultError(error)) {
      hideUnknownResultToast();
      unknownResultToastIdRef.current = showToast({
        variant: 'unknownResult',
        onRetry: () => confirmInviteCode(requestedInviteCode),
      });
      return;
    }
    hideUnknownResultToast();
    if (getInviteCodeErrorMessage(error) !== null) return setInviteCodeError(error);
    if (!isUnauthorizedError(error)) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const confirmInviteCode = (requestedInviteCode: string) => {
    confirmMutation.mutate(
      { inviteCode: requestedInviteCode },
      {
        onSuccess: ({ clubId, joinAvailability }) => {
          hideUnknownResultToast();
          if (joinAvailability === 'CLUB_MEMBER_ALREADY_EXISTS') return router.push(ROUTES.CLUB_HOME(clubId));
          saveInviteCode(requestedInviteCode);
          router.push(ROUTES.INVITE_CODE);
        },
        onError: (error) => handleError(error, requestedInviteCode),
      }
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isSubmittable || isSubmitting) return;
    confirmInviteCode(inviteCode);
  };

  const handleInviteCodeChange = (value: string) => {
    setInviteCode(value);
    if (inviteCodeError !== null) setInviteCodeError(null);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !isSubmitting) onClose();
  };

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent aria-describedby={ID.DESCRIPTION} className={styles.content}>
        <form className="contents" onSubmit={handleSubmit}>
          <div className={styles.head}>
            <DialogTitle>{INVITE_CODE_CONFIRM_DIALOG_TEXT.TITLE}</DialogTitle>
            <DialogDescription id={ID.DESCRIPTION} className={styles.description}>
              {INVITE_CODE_CONFIRM_DIALOG_TEXT.DESCRIPTION}
            </DialogDescription>
          </div>
          <div className={styles.codeGroup}>
            <InviteCodeField
              id={ID.INVITE_CODE}
              value={inviteCode}
              variant={fieldVariant}
              describedBy={`${ID.DESCRIPTION} ${ID.MESSAGE}`}
              onChange={handleInviteCodeChange}
            />
            <p id={ID.MESSAGE} aria-live="polite" className={cn(styles.message, errorMessage && styles.dangerMessage)}>
              {errorMessage ?? INVITE_CODE_CONFIRM_DIALOG_TEXT.HELP}
            </p>
          </div>
          <DialogFooter className={styles.footer}>
            <Button type="button" variant="secondary" size="lg" disabled={isSubmitting} onClick={onClose}>
              {INVITE_CODE_CONFIRM_DIALOG_TEXT.CANCEL}
            </Button>
            <Button type="submit" size="lg" disabled={!isSubmittable} isPending={isSubmitting}>
              {INVITE_CODE_CONFIRM_DIALOG_TEXT.SUBMIT}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
