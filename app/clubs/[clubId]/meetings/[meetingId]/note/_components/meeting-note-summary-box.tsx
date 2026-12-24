import { toDtTextWithYear, toMemberNickname } from '@/services/club';

import { MEETING_NOTE_TEXT } from '../constants';
import type { MeetingNoteSummaryBoxProps } from '../types';

const styles = {
  root: 'flex flex-col gap-2 rounded-lg bg-bg-brand-subtle px-7 py-6 max-md:gap-2.5 max-md:p-0',
  summaryText: 'text-body-16-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-14-regular',
  author: 'text-label-13-regular wrap-anywhere text-text-tertiary max-md:text-caption-12-regular',
} as const;

export function MeetingNoteSummaryBox({ noteSummary }: MeetingNoteSummaryBoxProps) {
  const { summaryText, nickname, saveDtm } = noteSummary;
  return (
    <div className={styles.root}>
      <p className={styles.summaryText}>{summaryText}</p>
      <p className={styles.author}>{MEETING_NOTE_TEXT.AUTHOR(toMemberNickname(nickname), toDtTextWithYear(saveDtm))}</p>
    </div>
  );
}
