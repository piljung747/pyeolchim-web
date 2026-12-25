import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toDtText, toMemberNickname } from '@/services/club';

import { RECORD_QUESTION_SECTION_TEXT, RECORD_TEXT } from '../constants';
import type { RecordAnswerCardProps } from '../types';
import { RecordMenu } from './record-menu';

const styles = {
  root: 'flex flex-col gap-2 rounded-[10px] px-5 py-4 outline-none focus-visible:ring-2 focus-visible:ring-border-focus max-md:gap-1.5 max-md:rounded-none max-md:border-0 max-md:border-t max-md:border-border-default max-md:bg-transparent max-md:px-0 max-md:pt-3 max-md:pb-0',
  mine: 'bg-bg-subtle',
  others: 'border border-border-default bg-bg-page',
  head: 'flex items-center gap-2',
  avatar: 'size-7 text-caption-12-semibold',
  nickname: 'min-w-0 truncate text-label-14-semibold text-text-primary max-md:text-label-13-semibold',
  myAnswer:
    'max-md:border-0 max-md:bg-transparent max-md:p-0 max-md:text-caption-11-semibold max-md:text-text-brand',
  answerDt: 'shrink-0 text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  actions: 'ml-auto flex shrink-0 items-center gap-3 max-md:hidden',
  // 나란한 두 버튼의 누르는 영역이 만나는 곳은 간격 12 의 가운데다. 아래는 답 글을 덮지 않는 데까지만 넓힌다
  action:
    'relative rounded-sm text-label-13-medium text-text-secondary outline-none before:absolute before:-inset-x-1.5 before:-top-3.5 before:-bottom-3.25 focus-visible:ring-2 focus-visible:ring-border-focus',
  menu: 'ml-auto md:hidden',
  questionUpdated: 'text-label-13-regular text-text-tertiary',
  answerText: 'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-14-regular',
} as const;

export function RecordAnswerCard({ answer, cardRef, actionProps }: RecordAnswerCardProps) {
  const nickname = toMemberNickname(answer.nickname);
  return (
    <article ref={cardRef} tabIndex={cardRef ? -1 : undefined} className={cn(styles.root, answer.myself ? styles.mine : styles.others)}>
      <div className={styles.head}>
        <InitialAvatar accountId={answer.accountId} nickname={nickname} className={styles.avatar} />
        <p className={styles.nickname}>{nickname}</p>
        {answer.myself && <Badge className={styles.myAnswer}>{RECORD_QUESTION_SECTION_TEXT.MY_ANSWER}</Badge>}
        <p className={styles.answerDt}>{toDtText(answer.answerDtm)}</p>
        {answer.myself && actionProps && (
          <>
            <div className={styles.actions}>
              <button
                ref={actionProps.updateButtonRef}
                type="button"
                className={styles.action}
                onClick={actionProps.onUpdate}
              >
                {RECORD_TEXT.UPDATE}
              </button>
              <button
                type="button"
                className={styles.action}
                onClick={(event) => actionProps.onDelete(event.currentTarget)}
              >
                {RECORD_TEXT.DELETE}
              </button>
            </div>
            <RecordMenu
              label={actionProps.menuLabel}
              className={styles.menu}
              menuButtonRef={actionProps.menuButtonRef}
              onUpdate={actionProps.onUpdate}
              onDelete={actionProps.onDelete}
            />
          </>
        )}
      </div>
      {answer.questionUpdated && <p className={styles.questionUpdated}>{RECORD_QUESTION_SECTION_TEXT.QUESTION_UPDATED}</p>}
      <p className={styles.answerText}>{answer.answerText}</p>
    </article>
  );
}
