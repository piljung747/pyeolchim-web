import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { CHAT_OFF_ALERT_TEXT } from '../constants';
import type { ClubSettingAlertProps } from '../types';

export function ChatOffAlert(props: ClubSettingAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={CHAT_OFF_ALERT_TEXT.TITLE}
      description={CHAT_OFF_ALERT_TEXT.DESCRIPTION}
      confirmLabel={CHAT_OFF_ALERT_TEXT.CONFIRM}
    />
  );
}
