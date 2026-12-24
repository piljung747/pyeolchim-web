import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { toMemberNickname } from '@/services/club';

import { RecordQuoteBox } from '../../../../_components/record-quote-box';
import { MEETING_NOTE_QUOTE_TEXT } from '../constants';
import type { MeetingNoteQuoteSectionProps } from '../types';

const styles = {
  list: 'flex flex-col gap-4 max-md:gap-3',
} as const;

export function MeetingNoteQuoteSection({ quoteList, className }: MeetingNoteQuoteSectionProps) {
  return (
    <SectionFrame title={MEETING_NOTE_QUOTE_TEXT.TITLE} className={className}>
      <ul className={styles.list}>
        {quoteList.map(({ recordId, quoteText, quotePageNo, nickname }) => (
          <li key={recordId}>
            <RecordQuoteBox quoteText={quoteText} quotePageNo={quotePageNo} nickname={toMemberNickname(nickname)} />
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}
