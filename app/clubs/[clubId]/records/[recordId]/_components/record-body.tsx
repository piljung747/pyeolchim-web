import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { RecordTypeBadge } from '@/components/common/record-type-badge/record-type-badge';
import { toDtText } from '@/services/club';

import { RecordQuoteBox } from '../../../_components/record-quote-box';
import type { RecordBodyProps } from '../types';

const styles = {
  head: 'flex min-h-8 items-center gap-2.5 max-md:flex-col max-md:items-start max-md:gap-3.5',
  author: 'flex min-w-0 items-center gap-2.5',
  avatar: 'text-body-14-semibold max-md:size-9 max-md:text-label-15-semibold',
  authorInfo: 'flex min-w-0 items-center gap-2.5 max-md:flex-col max-md:items-start max-md:gap-0',
  nickname: 'min-w-0 text-label-15-semibold wrap-anywhere text-text-primary max-md:text-label-15-bold',
  recordDt: 'shrink-0 text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  recordText: 'text-body-16-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-15-regular',
} as const;

export function RecordBody({
  recordType,
  accountId,
  nickname,
  recordDtm,
  quoteText,
  quotePageNo,
  recordText,
  actions,
}: RecordBodyProps) {
  return (
    <>
      <div className={styles.head}>
        <RecordTypeBadge recordType={recordType} />
        <div className={styles.author}>
          <InitialAvatar accountId={accountId} nickname={nickname} className={styles.avatar} />
          <div className={styles.authorInfo}>
            <p className={styles.nickname}>{nickname}</p>
            {recordDtm !== null && <p className={styles.recordDt}>{toDtText(recordDtm)}</p>}
          </div>
        </div>
        {actions}
      </div>
      {quoteText !== null && <RecordQuoteBox quoteText={quoteText} quotePageNo={quotePageNo} />}
      {recordText !== null && <p className={styles.recordText}>{recordText}</p>}
    </>
  );
}
