import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { ANNOUNCEMENT_DELETE_ALERT_TEXT } from '../constants';
import type { AnnouncementAlertProps } from '../types';

export function AnnouncementDeleteAlert(props: AnnouncementAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={ANNOUNCEMENT_DELETE_ALERT_TEXT.TITLE}
      confirmLabel={ANNOUNCEMENT_DELETE_ALERT_TEXT.CONFIRM}
    />
  );
}
