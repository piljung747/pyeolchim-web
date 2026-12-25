import { SectionFrame } from '@/components/common/section-frame/section-frame';

import { RECORD_QUESTION_SECTION_TEXT } from '../constants';
import type { RecordQuestionSectionProps } from '../types';

const styles = {
  root: 'max-md:gap-0.5 max-md:border-t-3 max-md:border-bg-sunken max-md:px-5 max-md:py-6 max-md:[&_h2]:text-label-17-bold',
  clubMemberOnly: 'text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  questionList: 'flex flex-col gap-6 max-md:mt-3.5 max-md:gap-4 md:mt-2',
} as const;

export function RecordQuestionSection({
  questionCount,
  isClubMemberOnlyTextVisible = true,
  children,
}: RecordQuestionSectionProps) {
  return (
    <SectionFrame title={RECORD_QUESTION_SECTION_TEXT.TITLE(questionCount)} className={styles.root}>
      {isClubMemberOnlyTextVisible && (
        <p className={styles.clubMemberOnly}>{RECORD_QUESTION_SECTION_TEXT.CLUB_MEMBER_ONLY}</p>
      )}
      <div className={styles.questionList}>{children}</div>
    </SectionFrame>
  );
}
