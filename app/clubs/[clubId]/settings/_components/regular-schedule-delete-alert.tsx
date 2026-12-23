import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { REGULAR_SCHEDULE_DELETE_ALERT_TEXT } from '../constants';
import type { ClubSettingAlertProps } from '../types';

export function RegularScheduleDeleteAlert(props: ClubSettingAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={REGULAR_SCHEDULE_DELETE_ALERT_TEXT.TITLE}
      description={REGULAR_SCHEDULE_DELETE_ALERT_TEXT.DESCRIPTION}
      confirmLabel={REGULAR_SCHEDULE_DELETE_ALERT_TEXT.CONFIRM}
    />
  );
}
