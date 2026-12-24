import { ClubAlertFrame } from '../../../_components/club-alert-frame';
import { RECORD_ALERT_TEXT } from '../constants';
import type { RecordDeleteAlertProps } from '../types';

export function RecordAnswerDeleteAlert(props: RecordDeleteAlertProps) {
  return <ClubAlertFrame {...props} title={RECORD_ALERT_TEXT.ANSWER_DELETE_TITLE} confirmLabel={RECORD_ALERT_TEXT.CONFIRM} />;
}
