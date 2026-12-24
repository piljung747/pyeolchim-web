import { RECORD_QUOTE_BOX_TEXT } from '../constants';
import type { RecordQuoteBoxProps } from '../types';

const styles = {
  root: 'flex flex-col gap-1.5 border-l-3 border-border-brand bg-bg-brand-faint px-6 py-5 max-md:gap-1 max-md:py-3 max-md:pr-3.5 max-md:pl-4',
  quoteText:
    'text-body-18-semibold wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-15-semibold',
  info: 'text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
} as const;

export function RecordQuoteBox({ quoteText, quotePageNo, nickname }: RecordQuoteBoxProps) {
  const quotePageNoText = quotePageNo === null ? undefined : RECORD_QUOTE_BOX_TEXT.QUOTE_PAGE_NO(quotePageNo);
  const infoList = [quotePageNoText, nickname].filter((text) => text !== undefined);

  return (
    <blockquote className={styles.root}>
      <p className={styles.quoteText}>{quoteText}</p>
      {infoList.length > 0 && <p className={styles.info}>{infoList.join(RECORD_QUOTE_BOX_TEXT.INFO_SEPARATOR)}</p>}
    </blockquote>
  );
}
