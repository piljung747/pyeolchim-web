import { ClubAlertFrame } from '../../../_components/club-alert-frame';
import { PHOTO_DELETE_ALERT_TEXT } from './constants';
import type { PhotoDeleteAlertProps } from './types';

const styles = {
  overlay: 'bg-bg-viewer/40',
} as const;

export function PhotoDeleteAlert(props: PhotoDeleteAlertProps) {
  return (
    <ClubAlertFrame
      {...props}
      title={PHOTO_DELETE_ALERT_TEXT.TITLE}
      description={PHOTO_DELETE_ALERT_TEXT.DESCRIPTION}
      confirmLabel={PHOTO_DELETE_ALERT_TEXT.CONFIRM}
      overlayClassName={styles.overlay}
    />
  );
}
