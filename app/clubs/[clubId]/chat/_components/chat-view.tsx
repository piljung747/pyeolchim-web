import { useIsOnline } from '@/hooks/use-is-online';
import { cn } from '@/lib/utils';

import { ClubFrameMobileHeader } from '../../_components/club-frame';
import { ClubTabs } from '../../_components/club-tabs';
import { CHAT_ID, CHAT_ROOM_TEXT } from '../constants';
import type { ChatViewProps } from '../types';
import { ChatInfoDialog } from './chat-info-dialog';
import { ChatMemberSection } from './chat-member-section';
import { ChatMobileHeader } from './chat-mobile-header';
import { ChatSettingCard } from './chat-setting-card';

// 361 은 상자 위(337)와 아래 여백(24)이다. 화면이 낮으면 입력줄이 밖으로 덜 나가게 상자를 줄인다
const styles = {
  root: 'max-md:flex max-md:h-dvh max-md:flex-col',
  rootOffline: 'max-md:h-[calc(100dvh-40px)]',
  mobileTabs: 'flex h-11 shrink-0 items-end border-b border-border-default px-5 *:min-w-0 *:flex-1 md:hidden',
  columns:
    'max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col md:grid md:gap-6 md:pt-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start',
  box: 'flex min-h-0 flex-col overflow-hidden bg-bg-surface max-md:flex-1 max-md:bg-bg-page md:h-[clamp(480px,calc(100dvh-361px),760px)] md:rounded-lg md:border md:border-border-default',
  aside: 'flex flex-col gap-5 max-md:hidden',
  card: 'rounded-lg border border-border-default px-6 py-5',
  guide: 'text-label-13-regular text-text-tertiary',
} as const;

export function ChatView({
  club,
  chatRoomType,
  chat,
  chatUnreadCountList,
  firstMessageListStat,
  isInfoDialogOpen,
  onInfoDialogOpenChange,
  onNotificationEnabledChange,
  onLeaveClick,
  children,
}: ChatViewProps) {
  // 768 미만은 화면 자체가 스크롤되지 않게 위에 붙은 띠만큼 줄인다
  const isOnline = useIsOnline();

  return (
    <div className={cn(styles.root, !isOnline && styles.rootOffline)}>
      {chat && firstMessageListStat === 'RECEIVED' ? (
        <ChatMobileHeader
          chatRoomType={chatRoomType}
          clubId={club.clubId}
          clubName={club.clubName}
          onInfoClick={() => onInfoDialogOpenChange(true)}
        />
      ) : (
        <ClubFrameMobileHeader clubId={club.clubId} />
      )}
      <div className={styles.mobileTabs}>
        <ClubTabs
          club={club}
          selectedTab={chatRoomType === 'MANAGER' ? 'manager-chat' : 'chat'}
          chatUnreadCountList={chatUnreadCountList}
        />
      </div>
      <div className={styles.columns}>
        <div className={styles.box}>{children}</div>
        {chat && firstMessageListStat !== 'PENDING' && (
          <aside className={styles.aside}>
            <ChatMemberSection
              chatRoomType={chatRoomType}
              myAccountId={chat.myAccountId}
              memberList={chat.memberList}
              className={styles.card}
            />
            {!chat.chatLeft && (
              <ChatSettingCard
                chatRoomType={chatRoomType}
                notificationEnabled={chat.notificationEnabled}
                onNotificationEnabledChange={onNotificationEnabledChange}
                onLeaveClick={onLeaveClick}
                leaveButtonId={CHAT_ID.LEAVE}
                className={styles.card}
              />
            )}
            <p className={styles.guide}>{CHAT_ROOM_TEXT[chatRoomType].GUIDE}</p>
          </aside>
        )}
      </div>
      {chat && isInfoDialogOpen && (
        <ChatInfoDialog
          chatRoomType={chatRoomType}
          chat={chat}
          onNotificationEnabledChange={onNotificationEnabledChange}
          onLeaveClick={onLeaveClick}
          onClose={() => onInfoDialogOpenChange(false)}
        />
      )}
    </div>
  );
}
