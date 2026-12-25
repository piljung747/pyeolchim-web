import { onlineManager } from '@tanstack/react-query';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

import { isUnauthorizedError } from '@/services/auth';
import { getChatMessages, isChatAccessEndCode, isChatStreamRejectedError, openChatStream } from '@/services/chat';
import { getErrorCode } from '@/services/club';

import type { ChatStreamStat, UseChatStreamParams } from '../types';

const MAX_STREAM_SILENCE_DURATION_MS = 40_000;
const DISCONNECTED_GRACE_DURATION_MS = 3_000;
const MAX_CLOSED_RECONNECT_INTERVAL_MS = 2_000;
const RECONNECT_INTERVAL_MS_LIST = [1_000, 2_000, 4_000, 8_000, 16_000, 30_000] as const;

const getReconnectIntervalMs = (failureCount: number): number =>
  RECONNECT_INTERVAL_MS_LIST[Math.min(failureCount, RECONNECT_INTERVAL_MS_LIST.length - 1)];

// CLOSED 는 READY 뒤에 서버가 정상으로 끝낸 것이고, REJECTED 는 창으로 돌아올 때 다시 여는 것이고, ENDED 는 더 열지 않는 것이다
type StreamEnd = 'CLOSED' | 'FAILED' | 'RESET' | 'REJECTED' | 'ENDED';

interface StreamControls {
  resume: () => void;
  reopen: () => void;
}

export const useChatStream = ({ clubId, chatRoomType, dispatch, onChatChange, onAccessEnd }: UseChatStreamParams) => {
  const [chatStreamStat, setChatStreamStat] = useState<ChatStreamStat>('RECONNECTING');
  const controlsRef = useRef<StreamControls | null>(null);
  const notifyChatChange = useEffectEvent(onChatChange);
  const notifyAccessEnd = useEffectEvent(onAccessEnd);

  useEffect(() => {
    const room = new AbortController();
    let connection: AbortController | null = null;
    let resumeWaiting: (() => void) | null = null;
    let graceTimerId: number | undefined;
    let isGraceStarted = false;
    let isReopenRequested = false;
    let isRejected = false;
    let isReconnecting = false;
    let lastEventMs = 0;
    let lastChangeSeq = 0;
    let failureCount = 0;
    let resetCount = 0;

    const wait = (delayMs?: number): Promise<void> =>
      new Promise((resolve) => {
        const finish = () => {
          window.clearTimeout(timerId);
          resumeWaiting = null;
          resolve();
        };
        const timerId = delayMs === undefined ? undefined : window.setTimeout(finish, delayMs);
        resumeWaiting = finish;
      });

    const stopGrace = () => {
      window.clearTimeout(graceTimerId);
      isGraceStarted = false;
    };

    const startGrace = () => {
      if (isGraceStarted) return;
      isGraceStarted = true;
      setChatStreamStat('RECONNECTING');
      graceTimerId = window.setTimeout(() => setChatStreamStat('DISCONNECTED'), DISCONNECTED_GRACE_DURATION_MS);
    };

    const requestMessageList = async (): Promise<boolean> => {
      while (!room.signal.aborted) {
        dispatch({ type: 'MESSAGE_LIST_REQUESTED' });
        try {
          const response = await getChatMessages(clubId, chatRoomType, { signal: room.signal });
          if (room.signal.aborted) return false;
          lastChangeSeq = response.lastChangeSeq;
          dispatch({ type: 'MESSAGE_LIST_RECEIVED', response });
          return true;
        } catch (error) {
          if (room.signal.aborted || isUnauthorizedError(error)) return false;
          const code = getErrorCode(error);
          if (isChatAccessEndCode(code, chatRoomType)) {
            notifyAccessEnd(code);
            return false;
          }
          dispatch({ type: 'MESSAGE_LIST_REQ_FAILED' });
          await wait();
        }
      }
      return false;
    };

    const connect = async (): Promise<StreamEnd> => {
      const currentConnection = new AbortController();
      connection = currentConnection;
      let isReady = false;
      let silenceTimerId: number | undefined;
      const watchSilence = () => {
        lastEventMs = Date.now();
        window.clearTimeout(silenceTimerId);
        silenceTimerId = window.setTimeout(() => currentConnection.abort(), MAX_STREAM_SILENCE_DURATION_MS);
      };

      watchSilence();
      try {
        const eventStream = openChatStream(clubId, chatRoomType, { lastChangeSeq, signal: currentConnection.signal });
        for await (const event of eventStream) {
          watchSilence();
          switch (event.eventType) {
            case 'MESSAGE_CHANGED':
              lastChangeSeq = Math.max(lastChangeSeq, event.data.changeSeq);
              dispatch({ type: 'MESSAGE_RECEIVED', chatMessage: event.data });
              break;
            case 'READY':
              lastChangeSeq = Math.max(lastChangeSeq, event.data.lastChangeSeq);
              isReady = true;
              failureCount = 0;
              resetCount = 0;
              isRejected = false;
              stopGrace();
              setChatStreamStat('CONNECTED');
              dispatch({ type: 'READY' });
              // 끊긴 사이의 CHAT_CHANGED 는 다시 오지 않는다
              if (isReconnecting) notifyChatChange();
              break;
            case 'CHAT_CHANGED':
              notifyChatChange();
              break;
            case 'RESET':
              return 'RESET';
            case 'ACCESS_ENDED':
              // 세션이 끝난 것(900003)은 다시 열어 401 을 받아야 갱신과 종료 절차가 돈다
              if (!isChatAccessEndCode(event.data.code, chatRoomType)) return isReady ? 'CLOSED' : 'FAILED';
              notifyAccessEnd(event.data.code);
              return 'ENDED';
          }
        }
        return isReady ? 'CLOSED' : 'FAILED';
      } catch (error) {
        if (room.signal.aborted || isUnauthorizedError(error)) return 'ENDED';
        const code = getErrorCode(error);
        if (isChatAccessEndCode(code, chatRoomType)) {
          notifyAccessEnd(code);
          return 'ENDED';
        }
        if (!isChatStreamRejectedError(error)) return 'FAILED';
        stopGrace();
        // 다시 여는 요청이 또 실패해도 새 유예가 띠를 잠깐 지우지 않게 이미 시작한 것으로 둔다
        isGraceStarted = true;
        isRejected = true;
        setChatStreamStat('DISCONNECTED');
        return 'REJECTED';
      } finally {
        window.clearTimeout(silenceTimerId);
        connection = null;
        isReconnecting = true;
      }
    };

    const run = async () => {
      let hasMessageList = await requestMessageList();
      while (hasMessageList && !room.signal.aborted) {
        const streamEnd = await connect();
        if (room.signal.aborted || streamEnd === 'ENDED') return;
        const isReopening = isReopenRequested;
        isReopenRequested = false;
        if (streamEnd === 'RESET') {
          // 되풀이해 버리라고 하면 쉬지 않고 다시 받게 되므로 둘째부터는 기다린다
          if (resetCount > 0) await wait(getReconnectIntervalMs(resetCount - 1));
          resetCount += 1;
          hasMessageList = await requestMessageList();
        } else if (streamEnd === 'REJECTED') {
          await wait();
        } else if (isReopening) {
          startGrace();
        } else if (streamEnd === 'CLOSED') {
          await wait(Math.random() * MAX_CLOSED_RECONNECT_INTERVAL_MS);
          if (!room.signal.aborted) startGrace();
        } else {
          startGrace();
          await wait(getReconnectIntervalMs(failureCount));
          failureCount += 1;
        }
      }
    };

    const resume = () => resumeWaiting?.();

    const reopen = () => {
      if (connection === null) {
        resume();
        return;
      }
      isReopenRequested = true;
      connection.abort();
    };

    // 컴퓨터가 잠들었다 깨면 무소식 타이머보다 창 복귀가 먼저 온다
    const handleReturn = () => {
      if (document.visibilityState !== 'visible') return;
      if (connection !== null && Date.now() - lastEventMs > MAX_STREAM_SILENCE_DURATION_MS) reopen();
      else resume();
    };

    const handleOnlineChange = (isOnline: boolean) => {
      if (!isOnline) {
        connection?.abort();
        return;
      }
      if (isGraceStarted && !isRejected) {
        stopGrace();
        startGrace();
      }
      resume();
    };

    controlsRef.current = { resume, reopen };
    document.addEventListener('visibilitychange', handleReturn);
    window.addEventListener('focus', handleReturn);
    const unsubscribeOnline = onlineManager.subscribe(handleOnlineChange);
    void run();

    return () => {
      controlsRef.current = null;
      document.removeEventListener('visibilitychange', handleReturn);
      window.removeEventListener('focus', handleReturn);
      unsubscribeOnline();
      room.abort();
      connection?.abort();
      stopGrace();
      resume();
    };
  }, [clubId, chatRoomType, dispatch]);

  const reopenStream = useCallback(() => controlsRef.current?.reopen(), []);
  const retryMessageList = useCallback(() => controlsRef.current?.resume(), []);

  return { chatStreamStat, reopenStream, retryMessageList };
};
