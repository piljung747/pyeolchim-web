import { memo } from 'react';

import { cn } from '@/lib/utils';
import { toTmText } from '@/services/club';

import { CHAT_TEXT } from '../constants';
import type { ChatMessageRowProps } from '../types';
import { ChatAvatar } from './chat-avatar';
import { CHAT_MESSAGE_BUBBLE_CLASS_NAME } from './chat-message-bubble';
import { ChatMessageMenu } from './chat-message-menu';

const styles = {
  mineRoot: 'group/message flex items-end justify-end gap-2 max-md:gap-1.5',
  mineMenu: 'max-md:-mr-0.5',
  otherRoot: 'group/message flex gap-2.5 max-md:gap-2',
  otherContent: 'flex min-w-0 flex-1 flex-col gap-1.5 max-md:gap-1',
  otherHead: 'flex items-center gap-1.5',
  otherBody: 'flex items-end gap-2 max-md:gap-1.5',
  otherMenu: 'max-md:-ml-0.5',
  nickname:
    'min-w-0 truncate text-label-13-semibold text-text-primary max-md:text-caption-12-semibold max-md:text-text-secondary',
  sendDtm: 'shrink-0 text-caption-12-regular text-text-tertiary max-md:text-caption-11-regular',
} as const;

const TM_START = 11;
const TM_END = 16;

function ChatMessageRowBase({
  chatMessage,
  isMyMessage,
  nickname,
  memberRole,
  isMobile,
  isDeleting,
  onDelete,
  onReport,
}: ChatMessageRowProps) {
  const { messageId, accountId, deleted, messageText, sendDtm } = chatMessage;
  const sendTime = (
    <time dateTime={sendDtm} className={styles.sendDtm}>
      {toTmText(sendDtm.slice(TM_START, TM_END))}
    </time>
  );
  const renderBubble = (className: string, colorClassName: string) => (
    <p
      className={cn(
        CHAT_MESSAGE_BUBBLE_CLASS_NAME.root,
        className,
        deleted ? CHAT_MESSAGE_BUBBLE_CLASS_NAME.deletedColor : colorClassName
      )}
    >
      {deleted ? CHAT_TEXT.DELETED_MESSAGE : messageText}
    </p>
  );
  const renderMenu = (className: string) =>
    !deleted && (
      <ChatMessageMenu
        messageId={messageId}
        isMyMessage={isMyMessage}
        isDeleting={isDeleting}
        onDelete={onDelete}
        onReport={onReport}
        className={className}
      />
    );

  if (isMyMessage) {
    return (
      <li className={styles.mineRoot}>
        {renderMenu(styles.mineMenu)}
        {sendTime}
        {renderBubble(CHAT_MESSAGE_BUBBLE_CLASS_NAME.mine, CHAT_MESSAGE_BUBBLE_CLASS_NAME.mineColor)}
      </li>
    );
  }

  return (
    <li className={styles.otherRoot}>
      <ChatAvatar accountId={accountId} nickname={nickname} memberRole={memberRole} variant="message" />
      <div className={styles.otherContent}>
        <div className={styles.otherHead}>
          <span className={styles.nickname}>{nickname}</span>
          {!isMobile && sendTime}
        </div>
        <div className={styles.otherBody}>
          {renderBubble(CHAT_MESSAGE_BUBBLE_CLASS_NAME.other, CHAT_MESSAGE_BUBBLE_CLASS_NAME.otherColor)}
          {isMobile && sendTime}
          {renderMenu(styles.otherMenu)}
        </div>
      </div>
    </li>
  );
}

// 메시지가 하나 올 때마다 이미 있는 수백 줄을 다시 그리지 않는다
export const ChatMessageRow = memo(ChatMessageRowBase);
