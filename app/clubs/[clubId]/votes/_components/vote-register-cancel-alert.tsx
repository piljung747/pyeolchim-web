import { ClubAlertFrame } from '../../_components/club-alert-frame';
import { VOTE_REGISTER_CANCEL_ALERT_TEXT } from '../constants';
import type { VoteRegisterCancelAlertProps } from '../types';

export function VoteRegisterCancelAlert(props: VoteRegisterCancelAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      isPending={false}
      title={VOTE_REGISTER_CANCEL_ALERT_TEXT.TITLE}
      description={VOTE_REGISTER_CANCEL_ALERT_TEXT.DESCRIPTION}
      cancelLabel={VOTE_REGISTER_CANCEL_ALERT_TEXT.CANCEL}
      confirmLabel={VOTE_REGISTER_CANCEL_ALERT_TEXT.CONFIRM}
    />
  );
}
