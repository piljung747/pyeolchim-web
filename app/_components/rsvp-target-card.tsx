import { RsvpButtonGroup } from '@/components/common/rsvp-button-group/rsvp-button-group';
import { useUpdateMyRsvp } from '@/hooks/queries/club/use-meeting-queries';
import { getRsvpOptionList, isMeetingFull, type RsvpOption } from '@/services/club';

import { HOME_TEXT } from '../constants';
import type { RsvpTargetCardProps } from '../types';
import { UpcomingMeetingCardBody } from './upcoming-meeting-card-body';

const styles = {
  root: 'flex h-full flex-col gap-3.5 rounded-lg border border-border-default p-5',
  rsvp: 'mt-auto',
};

export function RsvpTargetCard({ meeting, myRsvpMutationOptions, onRsvpSelect }: RsvpTargetCardProps) {
  const { clubId, clubName, clubType, meetingId, meetingNo, myRsvp } = meeting;
  const { mutate, isPending } = useUpdateMyRsvp(clubId, meetingId, myRsvpMutationOptions);
  const optionList = getRsvpOptionList({ clubType, rsvpStat: myRsvp.rsvpStat, isMeetingFull: isMeetingFull(meeting) });

  const handleSelect = (rsvpStat: RsvpOption['value']) => {
    onRsvpSelect();
    mutate({ rsvpStat, rsvpReqSeq: myRsvp.nextRsvpReqSeq });
  };

  return (
    <article className={styles.root}>
      <UpcomingMeetingCardBody meeting={meeting} variant="rsvpTarget" />
      <div role="group" aria-label={HOME_TEXT.RSVP_BUTTON_GROUP(clubName, meetingNo)} className={styles.rsvp}>
        <RsvpButtonGroup variant="web" optionList={optionList} isPending={isPending} onSelect={handleSelect} />
      </div>
    </article>
  );
}
