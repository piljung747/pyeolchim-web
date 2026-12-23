import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { CLUB_CLOSE_ALERT_TEXT } from '../constants';
import type { ClubSettingAlertProps } from '../types';

export function ClubCloseAlert(props: ClubSettingAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={CLUB_CLOSE_ALERT_TEXT.TITLE}
      description={CLUB_CLOSE_ALERT_TEXT.DESCRIPTION}
      confirmLabel={CLUB_CLOSE_ALERT_TEXT.CONFIRM}
    />
  );
}
