import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

import { DisconnectedBanner } from '@/components/common/offline-banner/offline-banner';
import { ReportDialog } from '@/components/common/report-dialog/report-dialog';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useDeleteChatMessage, useRegisterChatMessageReport } from '@/hooks/queries/chat/use-chat-queries';
import { focusFirst, useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { useIsOnline } from '@/hooks/use-is-online';
import { isFocusLost } from '@/hooks/use-return-focus';
import { useSingleRequest } from '@/hooks/use-single-request';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import { isUnauthorizedError } from '@/services/auth';
import {
  CHAT_ERROR_MESSAGE,
  isChatMessageNotFoundError,
  isReportAlreadyExistsError,
  REPORT_REASON_OPTION_LIST,
  REPORT_REASON_TEXT_MAX_LENGTH,
  type ReportRegisterRequest,
} from '@/services/chat';
import { CLUB_ERROR_CODE, isUnknownResultError } from '@/services/club';

import { CHAT_ID, CHAT_MESSAGE_REPORT_TEXT, CHAT_TEXT } from '../constants';
import type { ChatRoomProps, UnsentChatMessage } from '../types';
import { ChatMessageForm } from './chat-message-form';
import { ChatMessageList } from './chat-message-list';
import { ChatSpinner } from './chat-spinner';
import { useChatMessages } from './use-chat-messages';
import { useChatRead } from './use-chat-read';

const styles = {
  failed: 'flex flex-1 flex-col justify-center *:border-0',
  clubClosed:
    'flex h-25.75 shrink-0 items-center justify-center border-t border-border-default px-5 text-center text-label-14-regular text-text-tertiary',
} as const;

const getMessageFocusTargetList = (messageId: number | null) =>
  [messageId === null ? null : CHAT_ID.MESSAGE_MENU(messageId), CHAT_ID.MESSAGE_LIST].map((id) =>
    id === null ? null : document.getElementById(id)
  );

// 채팅방에 있는 동안만 붙어 있다. 나가거나 볼 수 없게 되면 떼어 내 연결과 메시지를 함께 버린다
export function ChatRoom({
  clubId,
  chatRoomType,
  chat,
  banner,
  empty,
  messageTextRef,
  isMessageTextFocusRequested = false,
  onMessageListStatChange,
  onChatChange,
  onAccessEnd,
  onRejected,
}: ChatRoomProps) {
  const { showToast } = useToast();
  const isOnline = useIsOnline();
  const { state, dispatch, chatStreamStat, isMountedRef, retryMessageList, send, resend, requestPreviousMessageList } =
    useChatMessages({ clubId, chatRoomType, onChatChange, onAccessEnd });
  const { messageListStat, messageList, unsentMessageList, hasPrevious, previousMessageListStat } = state;
  useChatRead({ clubId, chatRoomType, lastMessageId: messageList.at(-1)?.messageId, onAccessEnd });

  const { mutateAsync: deleteMessage } = useDeleteChatMessage(clubId, chatRoomType);
  const [deletingMessageIdList, setDeletingMessageIdList] = useState<readonly number[]>([]);
  const {
    mutate: registerReport,
    isPending: isReporting,
    error: reportError,
    variables: reportRequestBody,
  } = useRegisterChatMessageReport(clubId, chatRoomType);
  const [reportMessageId, setReportMessageId] = useState<number | null>(null);
  const reportRequest = useSingleRequest();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const [isReportUnknownResult, setIsReportUnknownResult] = useState(false);
  // 접수됐는지 모르는 신고를 낸 팝업이다. 그 뒤의 200067 은 내가 방금 낸 신고로 본다
  const isReportUnconfirmedRef = useRef(false);
  const focusMessageIdRef = useRef<number | null>(null);
  const requestFocusAfterRender = useFocusAfterRender(() => getMessageFocusTargetList(focusMessageIdRef.current));

  const isReceived = messageListStat === 'RECEIVED';
  const isDisconnected = !isOnline || chatStreamStat === 'DISCONNECTED';
  // 신고하는 사이 목록을 처음부터 다시 받으면 그 메시지가 목록에 없을 수 있어 신고의 답도 함께 본다
  const hasMyReport =
    messageList.some((chatMessage) => chatMessage.messageId === reportMessageId && chatMessage.hasMyReport) ||
    (reportRequestBody?.messageId === reportMessageId && isReportAlreadyExistsError(reportError));

  const notifyMessageListStatChange = useEffectEvent(onMessageListStatChange);
  useEffect(() => notifyMessageListStatChange(messageListStat), [messageListStat]);

  useEffect(() => {
    if (isReceived && isMessageTextFocusRequested && isFocusLost()) {
      document.getElementById(CHAT_ID.MESSAGE_TEXT)?.focus({ preventScroll: true });
    }
  }, [isReceived, isMessageTextFocusRequested]);

  const returnFocusToMessage = (messageId: number | null) => {
    focusMessageIdRef.current = messageId;
    requestFocusAfterRender();
  };

  const showFailedToast = (error: unknown) => {
    if (!onRejected(error) && !isUnauthorizedError(error)) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const handleDelete = async (messageId: number) => {
    setDeletingMessageIdList((messageIdList) => [...messageIdList, messageId]);
    try {
      await deleteMessage(messageId);
      dispatch({ type: 'MESSAGE_DELETED', messageId });
    } catch (error) {
      if (isMountedRef.current) showFailedToast(error);
    }
    setDeletingMessageIdList((messageIdList) => messageIdList.filter((id) => id !== messageId));
    returnFocusToMessage(messageId);
  };

  // 줄은 memo 라서 함수가 바뀌면 메시지가 하나 올 때마다 모든 줄을 다시 그린다
  const handleDeleteRef = useRef(handleDelete);
  useEffect(() => {
    handleDeleteRef.current = handleDelete;
  });
  const requestDelete = useCallback((messageId: number) => void handleDeleteRef.current(messageId), []);

  const closeReportDialog = () => {
    hideUnknownResultToast();
    setIsReportUnknownResult(false);
    isReportUnconfirmedRef.current = false;
    setReportMessageId(null);
  };

  const completeReport = (messageId: number) => {
    dispatch({ type: 'MESSAGE_REPORTED', messageId });
    closeReportDialog();
    showToast({ message: CHAT_MESSAGE_REPORT_TEXT.REPORTED });
  };

  // 확인하기 전에 목록을 다시 받아 접수된 것을 먼저 알 수 있다
  const completeUnknownReport = useEffectEvent(() => {
    if (reportMessageId !== null) completeReport(reportMessageId);
  });
  useEffect(() => {
    if (isReportUnknownResult && hasMyReport && !isReporting) completeUnknownReport();
  }, [isReportUnknownResult, hasMyReport, isReporting]);

  const handleReportSubmit = (messageId: number, body: ReportRegisterRequest) => {
    if (!reportRequest.start()) return;
    hideUnknownResultToast();
    registerReport(
      { messageId, ...body },
      {
        onSuccess: () => completeReport(messageId),
        onError: (error) => {
          const isUnknownResult = isUnknownResultError(error);
          setIsReportUnknownResult(isUnknownResult);
          if (isUnknownResult) {
            isReportUnconfirmedRef.current = true;
            showUnknownResultToast(() => handleReportSubmit(messageId, body));
          } else if (isReportAlreadyExistsError(error)) {
            if (isReportUnconfirmedRef.current) completeReport(messageId);
            else dispatch({ type: 'MESSAGE_REPORTED', messageId });
          } else if (isChatMessageNotFoundError(error)) {
            dispatch({ type: 'MESSAGE_DELETED', messageId });
            closeReportDialog();
            showToast({ message: CHAT_ERROR_MESSAGE[CLUB_ERROR_CODE.CHAT_MESSAGE_NOT_FOUND] });
          } else showFailedToast(error);
        },
        onSettled: () => reportRequest.finish(),
      }
    );
  };

  const handleResend = (unsentMessage: UnsentChatMessage) => {
    resend(unsentMessage);
    returnFocusToMessage(null);
  };

  const handleUnsentRemove = (messageRegisterReqId: string) => {
    dispatch({ type: 'UNSENT_MESSAGE_REMOVED', messageRegisterReqId });
    returnFocusToMessage(null);
  };

  const renderForm = () => {
    if (chat.clubClosed) return <p className={styles.clubClosed}>{CHAT_TEXT.CLUB_CLOSED}</p>;
    return (
      <ChatMessageForm
        messageTextRef={messageTextRef}
        isMessageTextDisabled={!isReceived || isDisconnected}
        isDisconnected={isDisconnected}
        isSending={unsentMessageList.some(({ unsentChatMessageStat }) => unsentChatMessageStat !== 'SEND_FAILED')}
        onSubmit={send}
      />
    );
  };

  return (
    <>
      {isOnline && chatStreamStat === 'DISCONNECTED' && <DisconnectedBanner />}
      {banner}
      {messageListStat === 'PENDING' && <ChatSpinner />}
      {messageListStat === 'REQ_FAILED' && (
        <div className={styles.failed}>
          <SectionFailed onRetry={retryMessageList} />
        </div>
      )}
      {isReceived && (
        <ChatMessageList
          chatRoomType={chatRoomType}
          messageList={messageList}
          unsentMessageList={unsentMessageList}
          hasPrevious={hasPrevious}
          previousMessageListStat={previousMessageListStat}
          myAccountId={chat.myAccountId}
          memberList={chat.memberList}
          empty={empty}
          deletingMessageIdList={deletingMessageIdList}
          onPreviousLoad={() => void requestPreviousMessageList()}
          onDelete={requestDelete}
          onReport={setReportMessageId}
          onResend={handleResend}
          onUnsentRemove={handleUnsentRemove}
        />
      )}
      {messageListStat !== 'REQ_FAILED' && renderForm()}
      {reportMessageId !== null && (
        <ReportDialog
          title={CHAT_MESSAGE_REPORT_TEXT.TITLE}
          reportReasonOptionList={REPORT_REASON_OPTION_LIST}
          reportReasonTextMaxLength={REPORT_REASON_TEXT_MAX_LENGTH}
          hasMyReport={hasMyReport}
          isSubmitting={isReporting}
          isUnknownResult={isReportUnknownResult}
          onSubmit={(body) => handleReportSubmit(reportMessageId, body)}
          onClose={closeReportDialog}
          onFocusReturn={() => focusFirst(getMessageFocusTargetList(reportMessageId))}
        />
      )}
    </>
  );
}
