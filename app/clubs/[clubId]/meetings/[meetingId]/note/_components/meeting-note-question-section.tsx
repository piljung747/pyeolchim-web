import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { toMemberNickname } from '@/services/club';

import { MEETING_NOTE_QUESTION_TEXT } from '../constants';
import type { MeetingNoteQuestionSectionProps } from '../types';
import { MeetingNoteQuestionBox } from './meeting-note-question-box';

const styles = {
  root: 'max-md:[&_h2+p]:ml-auto max-md:[&_h2+p]:text-caption-12-medium',
  list: 'flex flex-col gap-4 max-md:gap-3',
} as const;

export function MeetingNoteQuestionSection({
  clubId,
  isClubClosed,
  presentation: { recordId, nickname, questionList },
  className,
}: MeetingNoteQuestionSectionProps) {
  return (
    <SectionFrame
      title={MEETING_NOTE_QUESTION_TEXT.TITLE}
      titleSideText={MEETING_NOTE_QUESTION_TEXT.PRESENTATION_AUTHOR(toMemberNickname(nickname))}
      className={cn(className, styles.root)}
    >
      <div className={styles.list}>
        {questionList.map((question) => (
          <MeetingNoteQuestionBox
            key={question.questionId}
            question={question}
            recordHref={ROUTES.RECORD(clubId, recordId)}
            isClubClosed={isClubClosed}
          />
        ))}
      </div>
    </SectionFrame>
  );
}
