import { RECORD_TEXT } from '../constants';
import type { RecordQuoteBoxProps } from '../types';

const styles = {
  root: 'flex flex-col gap-1.5 border-l-3 border-border-brand bg-bg-brand-faint px-6 py-5 max-md:gap-1 max-md:py-3 max-md:pr-3.5 max-md:pl-4',
  quoteText:
    'text-body-18-semibold wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-15-semibold',
  quotePageNo: 'text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
} as const;

export function RecordQuoteBox({ quoteText, quotePageNo }: RecordQuoteBoxProps) {
  return (
    <blockquote className={styles.root}>
      <p className={styles.quoteText}>{quoteText}</p>
      {quotePageNo !== null && <p className={styles.quotePageNo}>{RECORD_TEXT.QUOTE_PAGE_NO(quotePageNo)}</p>}
    </blockquote>
  );
}
