'use client';

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import {
  useChatUnreadCounts,
  useManagerChat,
  useRefetchOnChatRejected,
  useUpdateChatNotificationEnabled,
} from '@/hooks/queries/chat/use-chat-queries';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isChatAccessEndCode } from '@/services/chat';
import { CLUB_ERROR_CODE, getErrorCode, isClubNotFoundError } from '@/services/club';

import { NotFoundView } from '../../../../_components/not-found-view';
import { ClubFrame, ClubFrameMobileHeader, ClubFrameSpinner } from '../../_components/club-frame';
import { ChatRoom } from '../../chat/_components/chat-room';
import { ChatView } from '../../chat/_components/chat-view';
import type { ChatMessageListStat } from '../../chat/types';
import { MANAGER_CHAT_TEXT } from '../constants';
import type { ManagerChatContentProps } from '../types';
import { ManagerChatBanner } from './manager-chat-banner';
import { ManagerChatEmpty } from './manager-chat-empty';
import { useIsBeforeRestore } from './use-is-before-restore';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:pt-10 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
} as const;

function ManagerChatFallback({ children }: { children: ReactNode }) {
  return (
    <main className={styles.main}>
      <div className={styles.container}>{children}</div>
    </main>
  );
}

export function ManagerChatContent({ clubId }: ManagerChatContentProps) {
  const isBeforeRestore = useIsBeforeRestore();
  if (isBeforeRestore) {
    return (
      <ManagerChatFallback>
        <ClubFrameSpinner />
      </ManagerChatFallback>
    );
  }
  return <ManagerChat clubId={clubId} />;
}

function ManagerChat({ clubId }: ManagerChatContentProps) {
  const { showToast } = useToast();
  // 방을 연 적이 있는 화면만 true 가 된다. 화면을 다시 열면 처음부터 없는 페이지로 보인다
  const [isAccessEnded, setIsAccessEnded] = useState(false);
  const { data: chat, error: chatError, refetch: refetchChat } = useManagerChat(clubId, { enabled: !isAccessEnded });
  const {
    error: clubError,
    isFetching: isClubFetching,
    isFetchedAfterMount: isClubFetchedAfterMount,
  } = useClub(clubId, { refetchOnMount: 'always' });
  const chatUnreadCountList = useChatUnreadCounts();
  const refetchOnChatRejected = useRefetchOnChatRejected(clubId, 'MANAGER');
  const { mutateAsync: updateNotificationEnabled } = useUpdateChatNotificationEnabled(clubId, 'MANAGER');
  const messageTextRef = useRef('');
  const [isInfoDialogOpen, setIsInfoDialogOpen] = useState(false);
  const [firstMessageListStat, setFirstMessageListStat] = useState<ChatMessageListStat>('PENDING');

  const isChatNotFound = isChatAccessEndCode(getErrorCode(chatError), 'MANAGER');
  // 모임 틀은 이 실패에 모임원 전용 화면을 그리므로 먼저 닫는다
  const isClubNotFound = isClubFetchedAfterMount && !isClubFetching && isClubNotFoundError(clubError);
  if (!isAccessEnded && chat !== undefined && (isChatNotFound || isClubNotFound)) setIsAccessEnded(true);

  const discardChat = useEffectEvent(() => {
    messageTextRef.current = '';
    refetchOnChatRejected(CLUB_ERROR_CODE.CLUB_NOT_FOUND);
  });
  useEffect(() => {
    if (isAccessEnded) discardChat();
  }, [isAccessEnded]);

  if (isAccessEnded) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView
          title={MANAGER_CHAT_TEXT.ACCESS_ENDED}
          action={{ label: MANAGER_CHAT_TEXT.GO_CLUB_HOME, href: ROUTES.CLUB_HOME(clubId) }}
        />
      </>
    );
  }

  // 방을 볼 수 있는지 알기 전에는 이 방이 있다는 것이 드러나는 글을 그리지 않는다
  if (chat === undefined) {
    if (isChatNotFound) return <NotFoundView />;
    return (
      <ManagerChatFallback>
        {chatError === null || isUnauthorizedError(chatError) ? (
          <ClubFrameSpinner />
        ) : (
          <SectionFailed onRetry={() => void refetchChat()} />
        )}
      </ManagerChatFallback>
    );
  }

  const handleAccessEnd = (code: string) => {
    if (isChatAccessEndCode(code, 'MANAGER')) setIsAccessEnded(true);
    else refetchOnChatRejected(code);
  };

  const handleRejected = (error: unknown): boolean => {
    if (!isChatAccessEndCode(getErrorCode(error), 'MANAGER')) return false;
    setIsAccessEnded(true);
    return true;
  };

  const handleNotificationEnabledChange = (notificationEnabled: boolean) => {
    updateNotificationEnabled({ notificationEnabled }).catch((error: unknown) => {
      if (handleRejected(error) || isUnauthorizedError(error)) return;
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    });
  };

  return (
    <ClubFrame clubId={clubId} selectedTab="manager-chat" isClubHeaderMobileHidden>
      {(club) => (
        <ChatView
          club={club}
          chatRoomType="MANAGER"
          chat={chat}
          chatUnreadCountList={chatUnreadCountList}
          firstMessageListStat={firstMessageListStat}
          isInfoDialogOpen={isInfoDialogOpen}
          onInfoDialogOpenChange={setIsInfoDialogOpen}
          onNotificationEnabledChange={handleNotificationEnabledChange}
        >
          <ChatRoom
            clubId={clubId}
            chatRoomType="MANAGER"
            chat={chat}
            banner={<ManagerChatBanner />}
            empty={
              <ManagerChatEmpty clubId={clubId} memberCount={chat.memberList.length} isClubClosed={chat.clubClosed} />
            }
            messageTextRef={messageTextRef}
            onMessageListStatChange={(messageListStat) =>
              setFirstMessageListStat((current) => (current === 'RECEIVED' ? current : messageListStat))
            }
            onChatChange={() => void refetchChat()}
            onAccessEnd={handleAccessEnd}
            onRejected={handleRejected}
          />
        </ChatView>
      )}
    </ClubFrame>
  );
}
