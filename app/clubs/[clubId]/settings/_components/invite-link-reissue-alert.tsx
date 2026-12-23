import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { INVITE_LINK_REISSUE_ALERT_TEXT } from '../constants';
import type { ClubSettingAlertProps } from '../types';

export function InviteLinkReissueAlert(props: ClubSettingAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={INVITE_LINK_REISSUE_ALERT_TEXT.TITLE}
      description={INVITE_LINK_REISSUE_ALERT_TEXT.DESCRIPTION}
      confirmLabel={INVITE_LINK_REISSUE_ALERT_TEXT.CONFIRM}
    />
  );
}
