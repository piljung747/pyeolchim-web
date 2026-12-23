import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { CLUB_PRIVATE_ALERT_TEXT } from '../constants';
import type { ClubPrivateAlertProps } from '../types';

export function ClubPrivateAlert({ pendingJoinRequestCount, ...props }: ClubPrivateAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={CLUB_PRIVATE_ALERT_TEXT.TITLE}
      description={CLUB_PRIVATE_ALERT_TEXT.DESCRIPTION(pendingJoinRequestCount)}
      confirmLabel={CLUB_PRIVATE_ALERT_TEXT.CONFIRM}
    />
  );
}
