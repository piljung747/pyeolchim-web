import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { CLUB_DELETE_ALERT_TEXT } from '../constants';
import type { ClubDeleteAlertProps } from '../types';

export function ClubDeleteAlert({ clubName, ...props }: ClubDeleteAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={CLUB_DELETE_ALERT_TEXT.TITLE(clubName)}
      description={CLUB_DELETE_ALERT_TEXT.DESCRIPTION}
      confirmLabel={CLUB_DELETE_ALERT_TEXT.CONFIRM}
    />
  );
}
