import { FORM_CANCEL_ALERT_TEXT } from '../constants';
import type { FormCancelAlertProps } from '../types';
import { ClubAlertFrame } from './club-alert-frame';

export function FormCancelAlert(props: FormCancelAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={FORM_CANCEL_ALERT_TEXT.TITLE}
      description={FORM_CANCEL_ALERT_TEXT.DESCRIPTION}
      cancelLabel={FORM_CANCEL_ALERT_TEXT.CANCEL}
      confirmLabel={FORM_CANCEL_ALERT_TEXT.CONFIRM}
    />
  );
}
