import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { ANNOUNCEMENT_FORM_CANCEL_ALERT_TEXT } from '../constants';
import type { AnnouncementAlertProps } from '../types';

export function AnnouncementFormCancelAlert(props: AnnouncementAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={ANNOUNCEMENT_FORM_CANCEL_ALERT_TEXT.TITLE}
      description={ANNOUNCEMENT_FORM_CANCEL_ALERT_TEXT.DESCRIPTION}
      cancelLabel={ANNOUNCEMENT_FORM_CANCEL_ALERT_TEXT.CANCEL}
      confirmLabel={ANNOUNCEMENT_FORM_CANCEL_ALERT_TEXT.CONFIRM}
    />
  );
}
