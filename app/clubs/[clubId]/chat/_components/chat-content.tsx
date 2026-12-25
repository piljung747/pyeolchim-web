'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import {
  useChat,
  useChatUnreadCounts,
  useReenterChat,
  useRefetchOnChatRejected,
  useUpdateChatNotificationEnabled,
} from '@/hooks/queries/chat/use-chat-queries';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { useSingleRequest } from '@/hooks/use-single-request';
import { isUnauthorizedError } from '@/services/auth';
import { CHAT_ERROR_MESSAGE, isChatAccessEndCode } from '@/services/chat';
import { CLUB_ERROR_CODE, getErrorCode, isUnknownResultError } from '@/services/club';

import { NotFoundView } from '../../../../_components/not-found-view';
import { ClubFrame, ClubFrameMobileHeader } from '../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../constants';
import { CHAT_TEXT } from '../constants';
import type { ChatContentProps, ChatMessageListStat } from '../types';
import { ChatEmpty } from './chat-empty';
import { ChatLeaveAlert } from './chat-leave-alert';
import { ChatReenterSection } from './chat-reenter-section';
import { ChatMessageForm } from './chat-message-form';
import { ChatRoom } from './chat-room';
import { ChatSpinner } from './chat-spinner';
import { ChatView } from './chat-view';

// CHAT_LEFT 는 채팅 조회의 chatLeft 가 화면을 바꾼다
const ACCESS_END_SCREEN_ERROR_CODE_LIST: readonly (string | null)[] = [
  CLUB_ERROR_CODE.CLUB_MEMBER_REQUIRED,
  CLUB_ERROR_CODE.CHAT_DISABLED,
];

const styles = {
  failed: 'flex flex-1 flex-col justify-center *:border-0',
} as const;

export function ChatContent({ clubId }: ChatContentProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    data: club,
    error: clubError,
    isFetching: isClubFetching,
    isFetchedAfterMount: isClubFetchedAfterMount,
    refetch: refetchClub,
  } = useClub(clubId, { refetchOnMount: 'always' });
  const {
    data: chat,
    error: chatError,
    fetchStatus: chatFetchStatus,
    refetch: refetchChat,
  } = useChat(clubId, { enabled: club?.chatEnabled === true });
  const chatUnreadCountList = useChatUnreadCounts();
  const refetchOnChatRejected = useRefetchOnChatRejected(clubId, 'ALL_MEMBER');
  const { mutate: reenterChat, isPending: isReentering } = useReenterChat(clubId);
  const { mutateAsync: updateNotificationEnabled } = useUpdateChatNotificationEnabled(clubId, 'ALL_MEMBER');
  const reenterRequest = useSingleRequest();
  const messageTextRef = useRef('');
  const isClubHomeRequestedRef = useRef(false);
  const [accessEndCode, setAccessEndCode] = useState<string | null>(null);
  const [isInfoDialogOpen, setIsInfoDialogOpen] = useState(false);
  const [isLeaveAlertOpen, setIsLeaveAlertOpen] = useState(false);
  const [isMessageTextFocusRequested, setIsMessageTextFocusRequested] = useState(false);
  const [firstMessageListStat, setFirstMessageListStat] = useState<ChatMessageListStat>('PENDING');
  const [previousChatLeft, setPreviousChatLeft] = useState(false);
  const [reenterCount, setReenterCount] = useState(0);

  if (chat !== undefined && chat.chatLeft !== previousChatLeft) {
    setPreviousChatLeft(chat.chatLeft);
    if (chat.chatLeft) {
      setIsLeaveAlertOpen(false);
      // 나간 화면에서 이미 보인 오른쪽 열을 다시 들어갈 때 지우지 않는다
      setFirstMessageListStat('RECEIVED');
    } else setReenterCount((count) => count + 1);
  }

  // 낡은 캐시의 실패와 꺼짐으로 화면을 옮기지 않게 화면을 연 뒤에 받기가 끝난 값만 본다
  const chatErrorCode = club?.chatEnabled !== true || chatFetchStatus !== 'idle' ? null : getErrorCode(chatError);
  const isClubMemberRequired = [accessEndCode, chatErrorCode].includes(CLUB_ERROR_CODE.CLUB_MEMBER_REQUIRED);
  const isChatDisabled =
    [accessEndCode, chatErrorCode].includes(CLUB_ERROR_CODE.CHAT_DISABLED) ||
    (club?.chatEnabled === false && isClubFetchedAfterMount && !isClubFetching && clubError === null);

  // 같은 일을 스트림과 요청이 겹쳐 알리므로 화면 상태만 바꾸고, 토스트와 이동은 아래 효과가 한 번만 한다
  const endAccess = (code: string) => {
    if (ACCESS_END_SCREEN_ERROR_CODE_LIST.includes(code)) setAccessEndCode(code);
  };

  const handleAccessEnd = (code: string) => {
    refetchOnChatRejected(code);
    endAccess(code);
  };

  const handleRejected = (error: unknown): boolean => {
    const code = getErrorCode(error);
    if (!isChatAccessEndCode(code, 'ALL_MEMBER')) return false;
    endAccess(code);
    return true;
  };

  // 조회의 실패는 mutation 과 달리 스스로 다른 조회를 다시 받지 않는다
  const handleChatError = useEffectEvent(handleAccessEnd);
  useEffect(() => {
    if (chatErrorCode === null || chatErrorCode === accessEndCode) return;
    if (ACCESS_END_SCREEN_ERROR_CODE_LIST.includes(chatErrorCode)) handleChatError(chatErrorCode);
  }, [chatErrorCode, accessEndCode]);

  useEffect(() => {
    if (!isChatDisabled || isClubHomeRequestedRef.current) return;
    isClubHomeRequestedRef.current = true;
    showToast({ message: CHAT_ERROR_MESSAGE[CLUB_ERROR_CODE.CHAT_DISABLED] });
    router.replace(ROUTES.CLUB_HOME(clubId));
  }, [isChatDisabled, clubId, router, showToast]);

  if (isClubMemberRequired) {
    return (
      <>
        <ClubFrameMobileHeader clubId={clubId} />
        <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
      </>
    );
  }

  const handleReenter = () => {
    if (!reenterRequest.start()) return;
    reenterChat(undefined, {
      onSuccess: () => setIsMessageTextFocusRequested(true),
      onError: (error) => {
        if (handleRejected(error) || isUnauthorizedError(error)) return;
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
        if (isUnknownResultError(error)) void refetchChat();
      },
      onSettled: () => reenterRequest.finish(),
    });
  };

  const handleNotificationEnabledChange = (notificationEnabled: boolean) => {
    updateNotificationEnabled({ notificationEnabled }).catch((error: unknown) => {
      if (handleRejected(error) || isUnauthorizedError(error)) return;
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    });
  };

  const renderBox = () => {
    if (chat === undefined) {
      const isClubRefetchRequired = club?.chatEnabled !== true;
      const error = isClubRefetchRequired ? clubError : chatError;
      if (error !== null && !isUnauthorizedError(error) && !(isClubRefetchRequired && isClubFetching)) {
        return (
          <div className={styles.failed}>
            <SectionFailed onRetry={() => void (isClubRefetchRequired ? refetchClub() : refetchChat())} />
          </div>
        );
      }
      return (
        <>
          <ChatSpinner />
          <ChatMessageForm
            messageTextRef={messageTextRef}
            isMessageTextDisabled
            isDisconnected={false}
            isSending={false}
            onSubmit={() => {}}
          />
        </>
      );
    }
    if (chat.chatLeft) return <ChatReenterSection isPending={isReentering} onReenter={handleReenter} />;
    return (
      <ChatRoom
        clubId={clubId}
        chatRoomType="ALL_MEMBER"
        chat={chat}
        empty={<ChatEmpty title={CHAT_TEXT.EMPTY} description={CHAT_TEXT.EMPTY_GUIDE} />}
        messageTextRef={messageTextRef}
        isMessageTextFocusRequested={isMessageTextFocusRequested}
        onMessageListStatChange={(messageListStat) =>
          setFirstMessageListStat((current) => (current === 'RECEIVED' ? current : messageListStat))
        }
        onChatChange={() => void refetchChat()}
        onAccessEnd={handleAccessEnd}
        onRejected={handleRejected}
      />
    );
  };

  return (
    <>
      <ClubFrame clubId={clubId} selectedTab="chat" isClubHeaderMobileHidden>
        {(clubOfFrame) =>
          !isChatDisabled && (
            <ChatView
              club={clubOfFrame}
              chatRoomType="ALL_MEMBER"
              chat={chat}
              chatUnreadCountList={chatUnreadCountList}
              firstMessageListStat={firstMessageListStat}
              isInfoDialogOpen={isInfoDialogOpen}
              onInfoDialogOpenChange={setIsInfoDialogOpen}
              onNotificationEnabledChange={handleNotificationEnabledChange}
              onLeaveClick={() => setIsLeaveAlertOpen(true)}
            >
              {renderBox()}
            </ChatView>
          )
        }
      </ClubFrame>
      <ChatLeaveAlert
        // 앞서 나간 요청의 늦은 응답이 다시 들어온 화면에 토스트를 띄우거나 새로 연 알럿을 닫지 않게 새로 붙인다
        key={reenterCount}
        clubId={clubId}
        isOpen={isLeaveAlertOpen && chat?.chatLeft === false && !isChatDisabled}
        onRejected={handleRejected}
        onClose={() => setIsLeaveAlertOpen(false)}
      />
    </>
  );
}
