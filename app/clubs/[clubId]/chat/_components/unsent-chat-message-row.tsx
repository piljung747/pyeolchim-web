import { cn } from '@/lib/utils';

import { UNSENT_CHAT_MESSAGE_TEXT } from '../constants';
import type { UnsentChatMessageRowProps } from '../types';
import { CHAT_MESSAGE_BUBBLE_CLASS_NAME } from './chat-message-bubble';

// 버튼의 누름 영역은 아래로는 이웃 메시지와의 간격 반까지만 넓히고, 768 미만의 위로는 말풍선의 글자를 덮지 않게 그 안쪽 여백까지만 넓힌다
const styles = {
  root: 'isolate flex items-end justify-end gap-2 max-md:flex-col-reverse max-md:gap-1',
  bubble: 'opacity-50',
  failure: 'flex shrink-0 items-center gap-2.5 max-md:z-1 max-md:self-end',
  failureText: 'text-label-13-regular text-text-danger',
  button:
    'relative rounded-sm text-label-13-semibold outline-none before:absolute before:-inset-x-1 before:-top-5 before:-bottom-2 max-md:before:-top-3.25 max-md:before:-bottom-1.25 focus-visible:ring-2 focus-visible:ring-border-focus',
  resend: 'text-text-primary',
  remove: 'text-text-secondary before:-right-1.5',
} as const;

export function UnsentChatMessageRow({ unsentMessage, onResend, onRemove }: UnsentChatMessageRowProps) {
  const { messageRegisterReqId, messageText, unsentChatMessageStat } = unsentMessage;

  return (
    <li className={styles.root}>
      {unsentChatMessageStat === 'SEND_FAILED' && (
        <div className={styles.failure}>
          <span role="alert" className={styles.failureText}>
            {UNSENT_CHAT_MESSAGE_TEXT.SEND_FAILED}
          </span>
          <button type="button" className={cn(styles.button, styles.resend)} onClick={() => onResend(unsentMessage)}>
            {UNSENT_CHAT_MESSAGE_TEXT.RESEND}
          </button>
          <button
            type="button"
            className={cn(styles.button, styles.remove)}
            onClick={() => onRemove(messageRegisterReqId)}
          >
            {UNSENT_CHAT_MESSAGE_TEXT.REMOVE}
          </button>
        </div>
      )}
      <p
        className={cn(
          CHAT_MESSAGE_BUBBLE_CLASS_NAME.root,
          CHAT_MESSAGE_BUBBLE_CLASS_NAME.mine,
          CHAT_MESSAGE_BUBBLE_CLASS_NAME.mineColor,
          styles.bubble
        )}
      >
        {messageText}
      </p>
    </li>
  );
}
