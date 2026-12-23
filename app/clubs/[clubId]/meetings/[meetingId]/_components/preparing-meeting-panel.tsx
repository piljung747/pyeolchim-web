import Link from 'next/link';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { MEETING_TEXT } from '../constants';
import type { PreparingMeetingPanelProps } from '../types';

const styles = {
  root: 'flex flex-col gap-3.5 rounded-lg border border-border-default bg-bg-page',
  title: 'text-label-18-bold text-text-primary',
  guide: 'text-body-14-regular text-text-secondary',
  delete: 'self-start p-0 text-body-14-medium text-text-danger',
} as const;

export function PreparingMeetingPanel({
  meetingUpdateHref,
  isBookNeededSoon,
  onDeleteClick,
  className,
}: PreparingMeetingPanelProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={cn(styles.root, className)}>
      <h2 id={titleId} className={styles.title}>
        {MEETING_TEXT.PREPARING_PANEL_TITLE}
      </h2>
      <p className={styles.guide}>{MEETING_TEXT.PREPARING_PANEL_DESCRIPTION}</p>
      <p className={styles.guide}>
        {isBookNeededSoon ? MEETING_TEXT.PREPARING_SKIP_GUIDE : MEETING_TEXT.PREPARING_BOOK_GUIDE}
      </p>
      <Button asChild size="lg">
        <Link href={meetingUpdateHref}>{MEETING_TEXT.BOOK_CHOOSE}</Link>
      </Button>
      <Button type="button" variant="link" className={styles.delete} onClick={onDeleteClick}>
        {MEETING_TEXT.PREPARING_MEETING_DELETE}
      </Button>
    </section>
  );
}
