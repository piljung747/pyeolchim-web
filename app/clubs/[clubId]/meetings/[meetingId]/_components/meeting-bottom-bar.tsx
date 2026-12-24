import type { MeetingBottomBarProps } from '../types';

const styles = {
  root: 'sticky bottom-0 border-t border-border-default bg-bg-page px-4 pt-3 pb-[calc(8px+env(safe-area-inset-bottom))]',
} as const;

export function MeetingBottomBar({ label, children }: MeetingBottomBarProps) {
  return (
    <section aria-label={label} data-bottom-bar="" className={styles.root}>
      {children}
    </section>
  );
}
