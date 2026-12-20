'use client';

import { useId } from 'react';

import { Switch } from '@/components/ui/switch';

interface SettingRowProps {
  title: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

const styles = {
  row: 'flex items-center gap-4',
  text: 'flex min-w-0 flex-1 flex-col gap-0.5',
  title: 'text-label-16-bold text-text-primary',
  description: 'text-body-14-regular text-text-secondary',
};

export function SettingRow({ title, description, checked, onCheckedChange, disabled }: SettingRowProps) {
  const id = useId();
  return (
    <div className={styles.row}>
      <div className={styles.text}>
        <span id={`${id}-title`} className={styles.title}>
          {title}
        </span>
        {description !== undefined && (
          <span id={`${id}-description`} className={styles.description}>
            {description}
          </span>
        )}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-labelledby={`${id}-title`}
        aria-describedby={description !== undefined ? `${id}-description` : undefined}
      />
    </div>
  );
}
