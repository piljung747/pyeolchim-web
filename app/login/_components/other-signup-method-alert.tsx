import { useEffect, useState } from 'react';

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
import { cn } from '@/lib/utils';
import { SIGNUP_METHOD_TEXT } from '@/services/auth';

import { LOGIN_TEXT } from '../constants';
import type { OtherSignupMethodAlertProps } from '../types';
import { SocialLoginButton } from './social-login-button';

const styles = {
  action: 'flex-1',
  hiddenFocusRing: 'focus-visible:ring-0 focus-visible:ring-offset-0',
};

// 이 알럿은 버튼으로만 닫는다. 바깥 클릭은 radix AlertDialog 가 이미 막으므로 ESC 만 막는다
const preventEscapeClose = (event: KeyboardEvent) => event.preventDefault();

export function OtherSignupMethodAlert({ signupMethod, onClose, onEmailLogin, onSocialLogin }: OtherSignupMethodAlertProps) {
  const signupMethodText = signupMethod === null ? '' : SIGNUP_METHOD_TEXT[signupMethod];
  const isOpen = signupMethod !== null;
  // 알럿은 콜백 화면에서 넘어와 사용자 입력 없이 열린다. radix 가 [닫기] 에 주는 프로그램 포커스에
  // Chromium 이 focus-visible 을 켜므로, 열린 뒤 키 입력이 있기 전까지 [닫기] 의 링을 숨긴다.
  // 덮개를 클릭하면 포커스가 body 로 빠져 다음 Tab 이 알럿 밖에서 눌리므로 문서 전체에서 키 입력을 본다
  const [hasKeyboardInput, setHasKeyboardInput] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const markKeyboardInput = () => setHasKeyboardInput(true);
    document.addEventListener('keydown', markKeyboardInput);
    return () => document.removeEventListener('keydown', markKeyboardInput);
  }, [isOpen]);

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent onEscapeKeyDown={preventEscapeClose} onOpenAutoFocus={() => setHasKeyboardInput(false)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{LOGIN_TEXT.OTHER_SIGNUP_METHOD_TITLE(signupMethodText)}</AlertDialogTitle>
          <AlertDialogDescription>{LOGIN_TEXT.OTHER_SIGNUP_METHOD_DESCRIPTION(signupMethodText)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className={cn(styles.action, !hasKeyboardInput && styles.hiddenFocusRing)}>
            {LOGIN_TEXT.OTHER_SIGNUP_METHOD_CLOSE}
          </AlertDialogCancel>
          {signupMethod === 'EMAIL' && (
            <Button type="button" size="lg" className={styles.action} onClick={onEmailLogin}>
              {LOGIN_TEXT.EMAIL_LOGIN}
            </Button>
          )}
          {signupMethod !== null && signupMethod !== 'EMAIL' && (
            <SocialLoginButton
              provider={signupMethod}
              isPending={false}
              disabled={false}
              className={styles.action}
              onClick={onSocialLogin}
            />
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
