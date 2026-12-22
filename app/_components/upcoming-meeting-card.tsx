import Link from 'next/link';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { HOME_TEXT } from '../constants';
import type { UpcomingMeetingCardProps } from '../types';
import { UpcomingMeetingCardBody } from './upcoming-meeting-card-body';

const styles = {
  root: 'flex flex-col gap-2 rounded-lg border border-border-default bg-bg-page px-4 py-3',
  detail: 'self-end',
};

export function UpcomingMeetingCard({ meeting }: UpcomingMeetingCardProps) {
  return (
    <article className={styles.root}>
      <UpcomingMeetingCardBody meeting={meeting} variant="selectedDt" />
      <Button asChild variant="link" className={styles.detail}>
        <Link href={ROUTES.MEETING(meeting.clubId, meeting.meetingId)}>
          {HOME_TEXT.MEETING_DETAIL}
          <ChevronRightIcon />
        </Link>
      </Button>
    </article>
  );
}
