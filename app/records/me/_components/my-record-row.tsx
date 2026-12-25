import Link from 'next/link';

import { RecordTypeBadge } from '@/components/common/record-type-badge/record-type-badge';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toDtTextWithYear } from '@/services/club';
import { MY_RECORD_TYPE_TEXT, type MyRecordItemResponse } from '@/services/record';
import { isBlankText } from '@/shared/lib/blank-text';

import { MY_RECORDS_ID, MY_RECORDS_TEXT } from '../constants';
import type { MyRecordRowProps } from '../types';

// 768 을 경계로 줄 구성이 달라서, 같은 요소를 두 번 그리지 않고 격자의 자리만 바꾼다
const styles = {
  root: 'grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-y-1.5 border-b border-border-default py-4 outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset md:grid-cols-[auto_minmax(0,max-content)_auto_minmax(0,1fr)_auto] md:gap-y-1 md:px-4',
  rootClubLeft: 'opacity-70',
  typeBadge: 'col-start-1 row-start-1 md:row-span-2 md:row-start-1 md:mr-4',
  clubLeftBadge: 'col-start-2 row-start-1 ml-1.5 md:col-start-3 md:ml-2',
  clubAndBook:
    'col-span-full row-start-2 text-label-15-bold wrap-anywhere text-text-primary md:col-span-1 md:col-start-2 md:row-start-1 md:truncate md:text-label-13-regular md:text-text-tertiary',
  preview:
    'col-span-full row-start-3 truncate text-body-14-regular text-text-secondary md:col-span-3 md:col-start-2 md:row-start-2 md:text-body-15-medium md:text-text-primary',
  dt: 'col-start-4 row-start-1 text-caption-12-regular text-text-tertiary md:col-start-5 md:row-span-2 md:row-start-1 md:ml-4 md:text-label-13-regular',
} as const;

const toPreviewLineText = ({ previewText, questionNo, questionCount }: MyRecordItemResponse): string => {
  const previewLine = previewText.split(/\r?\n/).find((line) => !isBlankText(line)) ?? '';
  if (questionNo !== null) return MY_RECORDS_TEXT.ANSWER_PREVIEW(questionNo, previewLine);
  if (questionCount !== null) return MY_RECORDS_TEXT.PRESENTATION_PREVIEW(questionCount, previewLine);
  return previewLine;
};

export function MyRecordRow({ myRecord }: MyRecordRowProps) {
  const { clubId, recordId, myRecordType, clubName, clubLeft, bookTitle, myRecordDtm } = myRecord;

  return (
    <Link
      id={MY_RECORDS_ID.ROW(myRecord)}
      href={ROUTES.RECORD(clubId, recordId)}
      className={cn(styles.root, clubLeft && styles.rootClubLeft)}
    >
      {myRecordType === 'ANSWER' ? (
        <Badge variant="accentSubtle" className={styles.typeBadge}>
          {MY_RECORD_TYPE_TEXT.ANSWER}
        </Badge>
      ) : (
        <RecordTypeBadge recordType={myRecordType} className={styles.typeBadge} />
      )}
      {clubLeft && (
        <Badge variant="muted" className={styles.clubLeftBadge}>
          {MY_RECORDS_TEXT.CLUB_LEFT}
        </Badge>
      )}
      <span className={styles.clubAndBook}>{MY_RECORDS_TEXT.CLUB_AND_BOOK(clubName, bookTitle)}</span>
      <span className={styles.preview}>{toPreviewLineText(myRecord)}</span>
      <span className={styles.dt}>{toDtTextWithYear(myRecordDtm)}</span>
    </Link>
  );
}
