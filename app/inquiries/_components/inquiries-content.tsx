'use client';

import { SideMenuFrame } from '@/components/common/side-menu/side-menu-frame';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { SessionGuard, useHasSession } from '@/features/auth';
import { INQUIRY_EMAIL } from '@/services/inquiry';

import { INQUIRIES_TEXT, INQUIRY_EMAIL_MESSAGE_BOX_TEXT } from '../constants';
import type { InquiriesContentProps } from '../types';
import { InquiryEmailMessageBox } from './inquiry-email-message-box';
import { MyInquiriesContent } from './my-inquiries-content';

export function InquiriesContent({ hasSessionMarker }: InquiriesContentProps) {
  const hasSession = useHasSession(hasSessionMarker);
  const { showToast } = useToast();

  if (hasSession) {
    return (
      <SessionGuard>
        <MyInquiriesContent />
      </SessionGuard>
    );
  }

  const handleEmailCopy = async () => {
    // 보안 연결이 아니면 navigator.clipboard 가 없어 부르는 줄에서 바로 던진다
    try {
      await navigator.clipboard.writeText(INQUIRY_EMAIL);
      showToast({ message: INQUIRY_EMAIL_MESSAGE_BOX_TEXT.COPIED });
    } catch {
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    }
  };

  return (
    <SideMenuFrame title={INQUIRIES_TEXT.TITLE} hasSession={false}>
      <InquiryEmailMessageBox onCopy={() => void handleEmailCopy()} />
    </SideMenuFrame>
  );
}
