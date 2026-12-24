import Link from 'next/link';

import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { cn } from '@/lib/utils';
import { toDtText, toMemberNickname } from '@/services/club';

import type { MeetingNoteAnswerRowProps } from '../types';

const styles = {
  root: 'grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 border-border-default outline-none focus-visible:ring-2 focus-visible:ring-border-focus max-md:gap-x-2 max-md:gap-y-1.5 max-md:border-t max-md:pt-3 md:border-b md:py-4',
  rootLast: 'md:border-b-0 md:pb-0',
  avatar: 'size-9 text-label-14-semibold max-md:size-7 max-md:text-caption-12-semibold md:row-span-2',
  info: 'flex min-w-0 items-center gap-2',
  nickname: 'min-w-0 truncate text-label-14-semibold text-text-primary max-md:text-label-13-semibold',
  answerDt: 'shrink-0 text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  answerText:
    'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:col-span-2 max-md:text-body-14-regular',
} as const;

export function MeetingNoteAnswerRow({ answer, recordHref, isLast }: MeetingNoteAnswerRowProps) {
  const nickname = toMemberNickname(answer.nickname);
  return (
    <Link href={recordHref} className={cn(styles.root, isLast && styles.rootLast)}>
      <InitialAvatar accountId={answer.accountId} nickname={nickname} className={styles.avatar} />
      <span className={styles.info}>
        <span className={styles.nickname}>{nickname}</span>
        <span className={styles.answerDt}>{toDtText(answer.answerDtm)}</span>
      </span>
      <span className={styles.answerText}>{answer.answerText}</span>
    </Link>
  );
}
