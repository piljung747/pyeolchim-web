import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';

import { CHAT_ROOM_TEXT, CHAT_SETTING_TEXT } from '../constants';
import type { ChatSettingCardProps } from '../types';

const styles = {
  row: 'flex h-13.5 items-center justify-between gap-3',
  label: 'text-label-15-semibold text-text-primary',
  leave: 'mt-4 w-full',
} as const;

export function ChatSettingCard({
  chatRoomType,
  notificationEnabled,
  onNotificationEnabledChange,
  onLeaveClick,
  leaveButtonId,
  className,
}: ChatSettingCardProps) {
  const switchId = useId();

  return (
    <div className={className}>
      <div className={styles.row}>
        <label htmlFor={switchId} className={styles.label}>
          {CHAT_ROOM_TEXT[chatRoomType].NOTIFICATION_ENABLED}
        </label>
        <Switch id={switchId} checked={notificationEnabled} onCheckedChange={onNotificationEnabledChange} />
      </div>
      {onLeaveClick && (
        <Button
          id={leaveButtonId}
          type="button"
          variant="secondary"
          size="lg"
          className={styles.leave}
          onClick={onLeaveClick}
        >
          {CHAT_SETTING_TEXT.LEAVE}
        </Button>
      )}
    </div>
  );
}
