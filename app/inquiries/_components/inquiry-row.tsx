import { ExpandableRow } from '@/components/common/expandable-row/expandable-row';
import { Badge } from '@/components/ui/badge';
import { toDtTextWithYear } from '@/services/club';
import { INQUIRY_STAT_TEXT, INQUIRY_TYPE_TEXT } from '@/services/inquiry';

import { INQUIRIES_TEXT, INQUIRIES_ID, INQUIRY_STAT_BADGE_VARIANT } from '../constants';
import type { InquiryRowProps } from '../types';

const styles = {
  title: 'truncate max-md:py-2',
  inquiryText:
    'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-secondary max-md:text-body-14-regular',
  answer: 'max-md:flex max-md:flex-col max-md:gap-1 max-md:rounded-[10px] max-md:bg-bg-subtle max-md:p-3',
  answerMeta: 'text-body-15-regular text-text-primary max-md:text-caption-12-semibold max-md:text-text-secondary',
  answerText: 'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-14-regular',
} as const;

export function InquiryRow({ inquiry, isExpanded, onToggle }: InquiryRowProps) {
  const { inquiryId, inquiryType, inquiryText, inquiryDtm, inquiryStat, answerText, answerDtm } = inquiry;
  const [firstLine] = inquiryText.split('\n', 1);

  return (
    <ExpandableRow
      toggleId={INQUIRIES_ID.TOGGLE(inquiryId)}
      contentId={INQUIRIES_ID.CONTENT(inquiryId)}
      variant="badgeTop"
      badge={<Badge variant={INQUIRY_STAT_BADGE_VARIANT[inquiryStat]}>{INQUIRY_STAT_TEXT[inquiryStat]}</Badge>}
      title={INQUIRIES_TEXT.ROW_TITLE(INQUIRY_TYPE_TEXT[inquiryType], firstLine)}
      titleClassName={styles.title}
      infoText={toDtTextWithYear(inquiryDtm)}
      isExpanded={isExpanded}
      onToggle={onToggle}
    >
      <p className={styles.inquiryText}>{inquiryText}</p>
      {answerText !== null && answerDtm !== null && (
        <div className={styles.answer}>
          <p className={styles.answerMeta}>{INQUIRIES_TEXT.ANSWER_INFO(toDtTextWithYear(answerDtm))}</p>
          <p className={styles.answerText}>{answerText}</p>
        </div>
      )}
    </ExpandableRow>
  );
}
