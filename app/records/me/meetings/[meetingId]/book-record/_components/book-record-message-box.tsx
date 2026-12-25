import { BOOK_RECORD_TEXT } from '../constants';
import type { BookRecordMessageBoxProps } from '../types';

const styles = {
  root: 'rounded-md bg-bg-subtle px-5 py-3.5 text-label-13-regular text-text-secondary max-md:rounded-none max-md:bg-transparent max-md:pt-1 max-md:pb-7 max-md:text-caption-12-regular max-md:text-text-tertiary',
} as const;

export function BookRecordMessageBox({ isMeetingNoteLinkVisible }: BookRecordMessageBoxProps) {
  return (
    <p className={styles.root}>
      {isMeetingNoteLinkVisible
        ? BOOK_RECORD_TEXT.ONLY_ME_WITH_MEETING_NOTE_MESSAGE
        : BOOK_RECORD_TEXT.ONLY_ME_MESSAGE}
    </p>
  );
}
