import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { toDtText, toMemberNickname } from '@/services/club';

import { RECORD_COMMENT_SECTION_TEXT } from '../constants';
import type { RecordCommentRowProps } from '../types';
import { RecordMenu } from './record-menu';

// 웹의 끝 20 은 메뉴가 없어도 비워 둔다
const styles = {
  root: 'grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-2 gap-y-1.5 md:grid-cols-[auto_minmax(0,1fr)_20px] md:gap-x-3 md:gap-y-1 md:border-b md:border-border-default md:py-4',
  avatar: 'size-9 text-label-14-semibold max-md:size-7 max-md:text-caption-12-semibold md:row-span-2',
  info: 'flex min-w-0 items-center gap-2',
  nickname: 'min-w-0 truncate text-label-14-semibold text-text-primary max-md:text-label-13-semibold',
  commentDt: 'shrink-0 text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  menu: 'max-md:self-center md:row-span-2',
  commentText:
    'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:col-span-3 max-md:text-body-14-regular md:col-start-2 md:row-start-2',
} as const;

export function RecordCommentRow({ comment, isWritable, onDelete }: RecordCommentRowProps) {
  const nickname = toMemberNickname(comment.nickname);
  return (
    <li className={styles.root}>
      <InitialAvatar accountId={comment.accountId} nickname={nickname} className={styles.avatar} />
      <div className={styles.info}>
        <p className={styles.nickname}>{nickname}</p>
        <p className={styles.commentDt}>{toDtText(comment.commentDtm)}</p>
      </div>
      {comment.myself && isWritable && (
        <RecordMenu label={RECORD_COMMENT_SECTION_TEXT.MENU} className={styles.menu} onDelete={onDelete} />
      )}
      <p className={styles.commentText}>{comment.commentText}</p>
    </li>
  );
}
