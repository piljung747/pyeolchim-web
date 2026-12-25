import { useState } from 'react';

import { toMemberNickname } from '@/services/club';

import { CHAT_MEMBER_TEXT, CHAT_ROOM_TEXT } from '../constants';
import type { ChatMemberSectionProps } from '../types';
import { ChatAvatar } from './chat-avatar';

const VISIBLE_MEMBER_COUNT = 8;

const styles = {
  title: 'mb-4 text-label-15-bold text-text-primary',
  memberList: 'flex flex-col gap-1',
  member: 'flex h-11 items-center gap-2.5 [&>span:first-child]:self-center',
  nickname: 'min-w-0 truncate text-label-14-medium text-text-primary',
  more: 'relative mt-3 rounded-sm text-label-13-semibold text-text-secondary outline-none before:absolute before:-inset-x-2 before:-inset-y-3.5 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function ChatMemberSection({
  chatRoomType,
  myAccountId,
  memberList,
  isTitleHidden = false,
  className,
}: ChatMemberSectionProps) {
  // '모임원 더 보기' 는 모임 관리자의 목록에 맞지 않아 처음부터 모두 보인다
  const [isAllVisible, setIsAllVisible] = useState(chatRoomType === 'MANAGER');
  const visibleMemberList = isAllVisible ? memberList : memberList.slice(0, VISIBLE_MEMBER_COUNT);
  const hiddenMemberCount = memberList.length - visibleMemberList.length;

  return (
    <section className={className}>
      {!isTitleHidden && (
        <h2 className={styles.title}>{CHAT_ROOM_TEXT[chatRoomType].MEMBER_TITLE(memberList.length)}</h2>
      )}
      <ul className={styles.memberList}>
        {visibleMemberList.map(({ accountId, nickname, memberRole }) => (
          <li key={accountId} className={styles.member}>
            <ChatAvatar
              accountId={accountId}
              nickname={toMemberNickname(nickname)}
              memberRole={memberRole}
              variant="member"
            />
            <span className={styles.nickname}>
              {toMemberNickname(nickname)}
              {accountId === myAccountId && CHAT_MEMBER_TEXT.ME}
            </span>
          </li>
        ))}
      </ul>
      {hiddenMemberCount > 0 && (
        <button type="button" className={styles.more} onClick={() => setIsAllVisible(true)}>
          {CHAT_MEMBER_TEXT.MORE(hiddenMemberCount)}
        </button>
      )}
    </section>
  );
}
