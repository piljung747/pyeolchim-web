import Link from 'next/link';

import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { MEETING_NOTE_TEXT } from '../constants';
import type { MeetingNoteEmptyProps } from '../types';

const styles = {
  root: 'gap-3 *:mt-0 max-md:px-5 max-md:py-14',
  permissionRequired: 'text-label-13-regular text-text-tertiary',
} as const;

export function MeetingNoteEmpty({ recordRegisterAvailability, recordRegisterHref, className }: MeetingNoteEmptyProps) {
  const isRegisterable = recordRegisterAvailability === 'AVAILABLE';
  if (!isRegisterable && recordRegisterAvailability !== 'RECORD_PERMISSION_REQUIRED') {
    return <SectionEmpty variant="large" title={MEETING_NOTE_TEXT.EMPTY} className={cn(styles.root, className)} />;
  }

  return (
    <SectionEmpty
      variant="large"
      title={MEETING_NOTE_TEXT.EMPTY}
      description={MEETING_NOTE_TEXT.EMPTY_GUIDE}
      className={cn(styles.root, className)}
      action={
        isRegisterable ? (
          <Button asChild>
            <Link href={recordRegisterHref}>{MEETING_NOTE_TEXT.RECORD_REGISTER}</Link>
          </Button>
        ) : (
          <p className={styles.permissionRequired}>{MEETING_NOTE_TEXT.RECORD_PERMISSION_REQUIRED}</p>
        )
      }
    />
  );
}
