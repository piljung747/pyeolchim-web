import { ClubAlertFrame } from '../../../_components/club-alert-frame';
import { RECORD_ALERT_TEXT } from '../constants';
import type { RecordDeleteAlertProps } from '../types';

export function RecordDeleteAlert(props: RecordDeleteAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={RECORD_ALERT_TEXT.RECORD_DELETE_TITLE}
      description={RECORD_ALERT_TEXT.RECORD_DELETE_DESCRIPTION}
      confirmLabel={RECORD_ALERT_TEXT.CONFIRM}
    />
  );
}
