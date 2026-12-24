import Link from 'next/link';

import { RecordTypeBadge } from '@/components/common/record-type-badge/record-type-badge';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toDtText, toMemberNickname } from '@/services/club';

import { RECORD_CHILD_COUNT_TEXT } from '../../../constants';
import { MEETING_TEXT } from '../constants';
import type { MeetingLayoutVariant, RecordCardProps } from '../types';

const styles = {
  root: 'flex flex-col rounded-lg border border-border-default bg-bg-page outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
  head: 'flex items-center gap-2',
  preview: 'text-text-primary',
  previewQuestion: 'block truncate',
  previewClamped: 'line-clamp-2 break-words whitespace-pre-wrap',
} as const;

const VARIANT_CLASS_NAME: Readonly<
  Record<MeetingLayoutVariant, Readonly<Record<'root' | 'author' | 'preview' | 'count', string>>>
> = {
  web: {
    root: 'gap-2.5 px-6 py-5',
    author: 'min-w-0 truncate text-label-13-regular text-text-tertiary',
    preview: 'text-body-15-regular',
    count: 'text-label-13-regular text-text-tertiary',
  },
  mobile: {
    root: 'gap-2 p-4',
    author: 'min-w-0 truncate text-caption-12-medium text-text-tertiary',
    preview: 'text-body-14-regular',
    count: 'text-caption-12-medium text-text-secondary',
  },
};

export function RecordCard({ clubId, recordItem, variant }: RecordCardProps) {
  const { recordId, recordType, nickname, recordDtm, previewQuestionTextList, previewRecordText } = recordItem;
  const variantClassName = VARIANT_CLASS_NAME[variant];
  const questionTextList = previewQuestionTextList.map((questionText, index) =>
    MEETING_TEXT.RECORD_QUESTION(index + 1, questionText)
  );

  return (
    <Link href={ROUTES.RECORD(clubId, recordId)} className={cn(styles.root, variantClassName.root)}>
      <span className={styles.head}>
        <RecordTypeBadge recordType={recordType} variant={variant === 'mobile' ? 'recordCardMobile' : 'default'} />
        <span className={variantClassName.author}>
          {MEETING_TEXT.RECORD_AUTHOR(toMemberNickname(nickname), toDtText(recordDtm))}
        </span>
      </span>
      {questionTextList.length > 1 ? (
        <span className={cn(styles.preview, variantClassName.preview)}>
          {questionTextList.map((questionText) => (
            <span key={questionText} className={styles.previewQuestion}>
              {questionText}
            </span>
          ))}
        </span>
      ) : (
        <span className={cn(styles.preview, styles.previewClamped, variantClassName.preview)}>
          {questionTextList[0] ?? previewRecordText}
        </span>
      )}
      <span className={variantClassName.count}>{RECORD_CHILD_COUNT_TEXT[recordType](recordItem)}</span>
    </Link>
  );
}
