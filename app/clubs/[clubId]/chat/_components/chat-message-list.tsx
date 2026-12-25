import { Fragment } from 'react';

import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { useIsMobile } from '@/hooks/use-is-mobile';
import type { ChatMessageResponse } from '@/services/chat';
import { toMemberNickname } from '@/services/club';

import { CHAT_ID, CHAT_MESSAGE_LIST_TEXT } from '../constants';
import type { ChatMessageListProps } from '../types';
import { ChatDtDivider } from './chat-dt-divider';
import { ChatMessageRow } from './chat-message-row';
import { countUnseenMessages } from './chat-message-state';
import { UnsentChatMessageRow } from './unsent-chat-message-row';
import { useChatScroll } from './use-chat-scroll';
import { useToday } from './use-today';

const styles = {
  root: 'relative flex min-h-0 flex-1 flex-col',
  scroller:
    'relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-7 py-6 outline-none [overflow-anchor:none] focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset max-md:px-4 max-md:py-3',
  scrollerWithPrevious: 'max-md:pt-6',
  messageList: '@container mt-auto flex w-full shrink-0 flex-col gap-5 max-md:gap-2.5',
  previous: 'absolute inset-x-0 top-0 flex h-6 items-center justify-center gap-2.5',
  previousSpinner: 'size-4 animate-spin rounded-full border-2 border-current border-t-transparent text-text-tertiary',
  previousFailed: 'text-label-13-regular text-text-tertiary',
  previousRetry:
    'relative rounded-sm text-label-13-semibold text-text-secondary outline-none before:absolute before:-inset-x-2 before:-top-1 before:-bottom-6 focus-visible:ring-2 focus-visible:ring-border-focus',
  unseen:
    'absolute inset-x-0 bottom-0 flex h-10 items-center justify-center gap-1 bg-bg-brand-subtle text-label-14-medium text-text-brand outline-none before:absolute before:inset-x-0 before:-top-1 before:bottom-0 focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset',
} as const;

const DT_LENGTH = 10;

const toDt = (dtm: string): string => dtm.slice(0, DT_LENGTH);

export function ChatMessageList({
  chatRoomType,
  messageList,
  unsentMessageList,
  hasPrevious,
  previousMessageListStat,
  myAccountId,
  memberList,
  empty,
  deletingMessageIdList,
  onPreviousLoad,
  onDelete,
  onReport,
  onResend,
  onUnsentRemove,
}: ChatMessageListProps) {
  const today = useToday();
  const isMobile = useIsMobile();
  const lastMessage = messageList.at(-1);
  const { scrollerRef, contentRef, seenMessageList, scrollToBottom, handleScroll } = useChatScroll({
    messageList,
    unsentMessageCount: unsentMessageList.length,
    onTopReach: () => {
      if (previousMessageListStat === 'IDLE') onPreviousLoad();
    },
  });
  const unseenMessageCount = countUnseenMessages(messageList, { seenMessageList, myAccountId });
  const memberById = new Map(memberList.map((member) => [member.accountId, member]));
  // 스트림이 읽지 못한 닉네임은 이 방을 보는 사람의 목록이나 같은 사람의 다른 메시지에서 찾는다
  const nicknameById = new Map(messageList.map(({ accountId, nickname }) => [accountId, nickname]));
  for (const { accountId, nickname } of [...messageList, ...memberList]) {
    if (nickname !== null) nicknameById.set(accountId, nickname);
  }
  // 관리자 톡방의 목록에는 모임 관리자가 모두 있다. 거기 없으면 해제됐거나 모임을 떠난 사람이라 메시지가 가진 앞의 역할을 쓰지 않는다
  const getMemberRole = ({ accountId, memberRole }: ChatMessageResponse) =>
    memberById.get(accountId)?.memberRole ?? (chatRoomType === 'MANAGER' ? null : memberRole);
  const isPreviousVisible = hasPrevious && previousMessageListStat !== 'IDLE';

  // 누른 띠와 버튼이 사라지므로 초점을 대화 영역에 둔다
  const focusScroller = () => scrollerRef.current?.focus({ preventScroll: true });

  const handleUnseenClick = () => {
    scrollToBottom();
    focusScroller();
  };

  const handlePreviousRetry = () => {
    onPreviousLoad();
    focusScroller();
  };

  return (
    <div className={styles.root}>
      <div
        ref={scrollerRef}
        id={CHAT_ID.MESSAGE_LIST}
        role="region"
        aria-label={CHAT_MESSAGE_LIST_TEXT.LABEL}
        tabIndex={0}
        className={hasPrevious ? `${styles.scroller} ${styles.scrollerWithPrevious}` : styles.scroller}
        onScroll={handleScroll}
      >
        {isPreviousVisible && (
          <div className={styles.previous}>
            {previousMessageListStat === 'PENDING' ? (
              <span
                role="status"
                aria-label={CHAT_MESSAGE_LIST_TEXT.PREVIOUS_SPINNER_LABEL}
                className={styles.previousSpinner}
              />
            ) : (
              <>
                <span role="alert" className={styles.previousFailed}>
                  {CHAT_MESSAGE_LIST_TEXT.PREVIOUS_REQ_FAILED}
                </span>
                <button type="button" className={styles.previousRetry} onClick={handlePreviousRetry}>
                  {CHAT_MESSAGE_LIST_TEXT.PREVIOUS_RETRY}
                </button>
              </>
            )}
          </div>
        )}
        {messageList.length === 0 && unsentMessageList.length === 0 && empty}
        <ul ref={contentRef} className={styles.messageList}>
          {messageList.map((chatMessage, index) => {
            const { messageId, accountId } = chatMessage;
            const dt = toDt(chatMessage.sendDtm);
            const isDtChanged = index === 0 || toDt(messageList[index - 1].sendDtm) !== dt;
            return (
              <Fragment key={messageId}>
                {isDtChanged && <ChatDtDivider dt={dt} today={today} />}
                <ChatMessageRow
                  chatMessage={chatMessage}
                  isMyMessage={accountId === myAccountId}
                  nickname={toMemberNickname(nicknameById.get(accountId) ?? null)}
                  memberRole={getMemberRole(chatMessage)}
                  isMobile={isMobile}
                  isDeleting={deletingMessageIdList.includes(messageId)}
                  onDelete={onDelete}
                  onReport={onReport}
                />
              </Fragment>
            );
          })}
          {unsentMessageList.length > 0 && (lastMessage === undefined || toDt(lastMessage.sendDtm) !== today) && (
            <ChatDtDivider dt={today} today={today} />
          )}
          {unsentMessageList.map((unsentMessage) => (
            <UnsentChatMessageRow
              key={unsentMessage.messageRegisterReqId}
              unsentMessage={unsentMessage}
              onResend={onResend}
              onRemove={onUnsentRemove}
            />
          ))}
        </ul>
      </div>
      <div aria-live="polite">
        {unseenMessageCount > 0 && (
          <button type="button" className={styles.unseen} onClick={handleUnseenClick}>
            {CHAT_MESSAGE_LIST_TEXT.UNSEEN_MESSAGE_COUNT(unseenMessageCount)}
            <ChevronDownIcon />
          </button>
        )}
      </div>
    </div>
  );
}
