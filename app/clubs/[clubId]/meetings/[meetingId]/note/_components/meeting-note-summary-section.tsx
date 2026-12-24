import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { MEETING_NOTE_ID, MEETING_NOTE_SUMMARY_TEXT } from '../constants';
import type { MeetingNoteSummarySectionProps } from '../types';
import { MeetingNoteSummaryBox } from './meeting-note-summary-box';
import { MeetingNoteSummaryForm } from './meeting-note-summary-form';

// 768 미만에서는 제목 줄이 정리 상자 안에 있어서, 상자의 바탕과 안쪽 여백을 구역이 갖는다
const styles = {
  root: 'max-md:mx-5 max-md:mb-7 max-md:gap-2.5 max-md:rounded-[14px] max-md:bg-bg-brand-subtle max-md:p-4 max-md:[&_h2]:text-label-15-bold',
  rootFormOpen: 'max-md:bg-bg-subtle',
  register:
    'before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2 max-md:h-auto max-md:border-0 max-md:bg-transparent max-md:px-0 max-md:text-label-13-semibold max-md:text-text-secondary',
  // 768 미만은 아래의 정리 글을 덮지 않게 상자 안쪽의 위와 오른쪽 끝까지 넓힌다
  update:
    'relative shrink-0 rounded-sm text-label-14-medium text-text-secondary outline-none before:absolute before:-inset-x-2.5 before:-inset-y-3.25 focus-visible:ring-2 focus-visible:ring-border-focus max-md:text-label-13-semibold max-md:before:-top-4.25 max-md:before:-right-4 max-md:before:-bottom-2.5',
} as const;

export function MeetingNoteSummarySection({
  noteSummary,
  isWritable,
  formProps,
  onFormOpen,
}: MeetingNoteSummarySectionProps) {
  const isFormOpen = formProps !== null;
  if (noteSummary === null && !isWritable) return null;

  const formOpenButton =
    noteSummary === null ? (
      <Button
        id={MEETING_NOTE_ID.SUMMARY_REGISTER}
        type="button"
        variant="secondary"
        size="sm"
        className={styles.register}
        onClick={onFormOpen}
      >
        {MEETING_NOTE_SUMMARY_TEXT.REGISTER}
      </Button>
    ) : (
      <button id={MEETING_NOTE_ID.SUMMARY_UPDATE} type="button" className={styles.update} onClick={onFormOpen}>
        {MEETING_NOTE_SUMMARY_TEXT.UPDATE}
      </button>
    );

  return (
    <SectionFrame
      title={MEETING_NOTE_SUMMARY_TEXT.TITLE}
      className={cn(styles.root, isFormOpen && styles.rootFormOpen)}
      action={isWritable && !isFormOpen && formOpenButton}
    >
      {isFormOpen ? (
        <MeetingNoteSummaryForm {...formProps} />
      ) : (
        noteSummary !== null && <MeetingNoteSummaryBox noteSummary={noteSummary} />
      )}
    </SectionFrame>
  );
}
