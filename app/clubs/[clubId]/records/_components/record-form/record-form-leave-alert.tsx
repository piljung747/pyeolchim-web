import { ClubAlertFrame } from '../../../_components/club-alert-frame';
import { RECORD_FORM_ID, RECORD_FORM_LEAVE_ALERT_TEXT } from './constants';
import type { RecordFormLeaveAlertProps } from './types';

export function RecordFormLeaveAlert({ variant, isOpen, onClose, onConfirm }: RecordFormLeaveAlertProps) {
  return (
    <ClubAlertFrame
      isOpen={isOpen}
      isPending={false}
      title={RECORD_FORM_LEAVE_ALERT_TEXT.TITLE[variant]}
      description={RECORD_FORM_LEAVE_ALERT_TEXT.DESCRIPTION}
      cancelLabel={RECORD_FORM_LEAVE_ALERT_TEXT.CANCEL}
      confirmLabel={RECORD_FORM_LEAVE_ALERT_TEXT.CONFIRM}
      onClose={onClose}
      onConfirm={onConfirm}
      onFocusReturn={() => document.getElementById(RECORD_FORM_ID.CLOSE)?.focus()}
    />
  );
}
