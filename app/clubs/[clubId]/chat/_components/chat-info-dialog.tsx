import { useRef } from 'react';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { CHAT_ID, CHAT_MEMBER_TEXT, CHAT_TEXT } from '../constants';
import type { ChatInfoDialogProps } from '../types';
import { ChatMemberSection } from './chat-member-section';
import { ChatSettingCard } from './chat-setting-card';

const styles = {
  title: 'text-label-18-bold',
  guide: 'text-label-13-regular text-text-tertiary',
} as const;

export function ChatInfoDialog({ chat, onNotificationEnabledChange, onLeaveClick, onClose }: ChatInfoDialogProps) {
  const isAlertOpeningRef = useRef(false);

  const handleLeaveClick = () => {
    isAlertOpeningRef.current = true;
    onClose();
    onLeaveClick();
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!isAlertOpeningRef.current) document.getElementById(CHAT_ID.INFO)?.focus({ preventScroll: true });
        }}
      >
        <DialogHeader closeLabel={CHAT_TEXT.INFO_CLOSE}>
          <DialogTitle className={styles.title}>{CHAT_MEMBER_TEXT.TITLE(chat.memberList.length)}</DialogTitle>
        </DialogHeader>
        <ChatMemberSection myAccountId={chat.myAccountId} memberList={chat.memberList} isTitleHidden />
        {!chat.chatLeft && (
          <ChatSettingCard
            notificationEnabled={chat.notificationEnabled}
            onNotificationEnabledChange={onNotificationEnabledChange}
            onLeaveClick={handleLeaveClick}
          />
        )}
        <p className={styles.guide}>{CHAT_TEXT.GUIDE}</p>
      </DialogContent>
    </Dialog>
  );
}
