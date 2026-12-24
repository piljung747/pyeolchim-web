import { ClubAlertFrame } from '../../../_components/club-alert-frame';
import { VOTE_CLOSE_ALERT_TEXT } from '../constants';
import type { VoteCloseAlertProps } from '../types';

export function VoteCloseAlert({ voterCount, ...props }: VoteCloseAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={VOTE_CLOSE_ALERT_TEXT.TITLE}
      description={VOTE_CLOSE_ALERT_TEXT.DESCRIPTION(voterCount)}
      confirmLabel={VOTE_CLOSE_ALERT_TEXT.CONFIRM}
    />
  );
}
