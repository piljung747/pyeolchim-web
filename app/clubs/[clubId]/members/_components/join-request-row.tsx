'use client';

import { useId, useState } from 'react';

import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { Button } from '@/components/ui/button';
import { toDtText, toMemberNickname } from '@/services/club';

import { JOIN_REQUEST_SECTION_TEXT } from '../constants';
import type { JoinRequestRowProps } from '../types';

const styles = {
  root: 'flex flex-col gap-3 rounded-[10px] bg-bg-page px-5 py-4',
  head: '@container flex flex-wrap items-center gap-3',
  avatar: 'size-10 text-label-14-semibold',
  textGroup: 'flex min-w-0 flex-1 flex-col gap-0.5',
  nickname: 'text-label-15-semibold wrap-break-word text-text-primary',
  meta: 'text-label-13-regular text-text-tertiary',
  // 글줄의 한 어절이라 모양은 글자 그대로 두고 누름 영역만 세로 44 로 넓히되, 위 줄 닉네임을 덮지 않게 두 줄 사이 간격(2)에서 시작해 아래로만 넓힌다.
  // 768 미만에서는 [거절]·[승인] 이 아래 줄 오른쪽 끝으로 내려간다. 머리 폭이 400 이상이면 버튼이 이 글자 아래에서 비켜나 44 를 그대로 두고,
  // 그보다 좁으면 버튼이 바로 아래에 와서 버튼 윗선에서 멈춘다. 그림을 키우지 않는 한 그 폭에서는 44 를 채울 자리가 없다
  answerToggle:
    'relative rounded-sm outline-none before:absolute before:inset-x-0 before:-top-0.5 before:h-11 max-md:@max-[400px]:before:-bottom-3 max-md:@max-[400px]:before:h-auto focus-visible:ring-2 focus-visible:ring-border-focus',
  actions: 'flex gap-3 max-md:w-full max-md:justify-end',
  // [거절]·[승인] 의 누름 영역은 바깥 상자 위아래로 6 씩 넓힌 44 다. [거절] 은 테두리 1 안쪽에서 재므로 7 씩 넓힌다.
  // 768 미만에서는 위 줄 '신청 답' 누름 영역에 버튼 윗선 위를 넘겨주고, 바깥 상자 윗선에서 아래 12(행 안쪽 여백이나 펼친 답 상자 앞 간격)까지로 44 를 채운다
  approveAction: 'before:absolute before:inset-x-0 before:-inset-y-1.5 max-md:before:top-0 max-md:before:-bottom-3',
  rejectAction: 'before:absolute before:inset-x-0 before:-inset-y-1.75 max-md:before:-top-px max-md:before:-bottom-3.25',
  answerBox: 'flex flex-col gap-1 rounded-md bg-bg-subtle px-4 py-3.5',
  joinQuestion: 'text-label-13-medium wrap-break-word text-text-secondary',
  joinAnswer: 'text-body-15-regular whitespace-pre-line wrap-break-word text-text-primary',
} as const;

export function JoinRequestRow({
  joinRequest,
  joinQuestion,
  isApproveDisabled,
  isActionDisabled,
  processingAction,
  onApprove,
  onReject,
}: JoinRequestRowProps) {
  const answerId = useId();
  const [isJoinAnswerExpanded, setIsJoinAnswerExpanded] = useState(false);
  const { requestDtm, joinAnswer } = joinRequest;
  const nickname = toMemberNickname(joinRequest.nickname);

  return (
    <li className={styles.root}>
      <div className={styles.head}>
        {/* 신청 응답에 계정 ID 가 없어 얼굴 원의 색을 닉네임으로 고른다 */}
        <InitialAvatar nickname={nickname} className={styles.avatar} />
        <div className={styles.textGroup}>
          <p className={styles.nickname}>{nickname}</p>
          <p className={styles.meta}>
            {JOIN_REQUEST_SECTION_TEXT.REQUEST_DT(toDtText(requestDtm))}
            {joinAnswer !== null && (
              <>
                {JOIN_REQUEST_SECTION_TEXT.INFO_SEPARATOR}
                <button
                  type="button"
                  aria-expanded={isJoinAnswerExpanded}
                  aria-controls={answerId}
                  className={styles.answerToggle}
                  onClick={() => setIsJoinAnswerExpanded((isExpanded) => !isExpanded)}
                >
                  {isJoinAnswerExpanded
                    ? JOIN_REQUEST_SECTION_TEXT.JOIN_ANSWER_HIDE
                    : JOIN_REQUEST_SECTION_TEXT.JOIN_ANSWER_SHOW}
                </button>
              </>
            )}
          </p>
        </div>
        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className={styles.rejectAction}
            disabled={isActionDisabled}
            isPending={processingAction === 'reject'}
            onClick={onReject}
          >
            {JOIN_REQUEST_SECTION_TEXT.REJECT}
          </Button>
          <Button
            type="button"
            size="sm"
            className={styles.approveAction}
            disabled={isActionDisabled || isApproveDisabled}
            isPending={processingAction === 'approve'}
            onClick={onApprove}
          >
            {JOIN_REQUEST_SECTION_TEXT.APPROVE}
          </Button>
        </div>
      </div>
      {joinAnswer !== null && (
        <div id={answerId} hidden={!isJoinAnswerExpanded} className={styles.answerBox}>
          {joinQuestion !== null && (
            <p className={styles.joinQuestion}>{JOIN_REQUEST_SECTION_TEXT.JOIN_QUESTION(joinQuestion)}</p>
          )}
          <p className={styles.joinAnswer}>{joinAnswer}</p>
        </div>
      )}
    </li>
  );
}
