import type { ClubSettingRowProps } from '../types';

const styles = {
  root: 'flex items-center gap-4 py-3.5',
  text: 'flex min-w-0 flex-1 flex-col gap-0.5 break-keep wrap-break-word',
  title: 'text-label-15-semibold text-text-primary',
  description: 'text-label-13-regular text-text-tertiary',
} as const;

export function ClubSettingRow({ title, titleId, description, descriptionId, children }: ClubSettingRowProps) {
  return (
    <div className={styles.root}>
      <div className={styles.text}>
        <p id={titleId} className={styles.title}>
          {title}
        </p>
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}
