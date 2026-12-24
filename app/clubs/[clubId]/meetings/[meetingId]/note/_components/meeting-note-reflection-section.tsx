import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';

import { MEETING_NOTE_REFLECTION_TEXT } from '../constants';
import type { MeetingNoteReflectionSectionProps } from '../types';
import { MeetingNoteReflectionCard } from './meeting-note-reflection-card';

const styles = {
  root: 'max-md:[&_h2+p]:text-label-17-bold max-md:[&_h2+p]:text-text-brand',
  list: 'grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4',
  webCount: 'max-md:hidden',
  mobileCount: 'md:hidden',
} as const;

export function MeetingNoteReflectionSection({ clubId, reflectionList, className }: MeetingNoteReflectionSectionProps) {
  return (
    <SectionFrame
      title={MEETING_NOTE_REFLECTION_TEXT.TITLE}
      titleSideText={
        <>
          <span className={styles.webCount}>{MEETING_NOTE_REFLECTION_TEXT.REFLECTION_COUNT(reflectionList.length)}</span>
          <span className={styles.mobileCount}>{reflectionList.length}</span>
        </>
      }
      className={cn(className, styles.root)}
    >
      <ul className={styles.list}>
        {reflectionList.map((reflection) => (
          <li key={reflection.recordId}>
            <MeetingNoteReflectionCard reflection={reflection} recordHref={ROUTES.RECORD(clubId, reflection.recordId)} />
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}
