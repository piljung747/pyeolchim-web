import { READING_STATISTICS_TEXT } from '../constants';

const styles = {
  root: 'text-caption-12-regular text-text-tertiary md:flex md:flex-col md:gap-1 md:rounded-md md:bg-bg-subtle md:px-5 md:py-4',
  onlyMeMessage: 'md:text-body-14-semibold md:text-text-primary',
  messageSeparator: 'md:hidden',
  countMessage: 'md:text-label-13-regular md:text-text-secondary',
} as const;

export function ReadingStatisticsMessageBox() {
  return (
    <p className={styles.root}>
      <span className={styles.onlyMeMessage}>{READING_STATISTICS_TEXT.ONLY_ME_MESSAGE}</span>
      <span className={styles.messageSeparator}>{READING_STATISTICS_TEXT.MESSAGE_SEPARATOR}</span>
      <span className={styles.countMessage}>{READING_STATISTICS_TEXT.COUNT_MESSAGE}</span>
    </p>
  );
}
