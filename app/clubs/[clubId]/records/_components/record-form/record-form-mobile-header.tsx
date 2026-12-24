import { XMarkIcon } from '@/components/common/icons/x-mark-icon';
import { Button } from '@/components/ui/button';

import { RECORD_FORM_ID, RECORD_FORM_TEXT } from './constants';
import type { RecordFormMobileHeaderProps } from './types';

// 닫기 바로 옆이 제목이라 누름 영역은 화면 왼쪽 끝까지와 위아래로만 넓혀 32x44 다
const styles = {
  root: 'sticky top-[var(--keyboard-inset-top,0px)] z-10 flex h-14 items-center border-b border-border-default bg-bg-page px-2',
  close:
    'relative size-6 shrink-0 rounded-sm text-icon-primary outline-none before:absolute before:right-0 before:-left-2 before:-inset-y-2.5 focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:text-text-disabled',
  title: 'min-w-0 flex-1 truncate text-label-17-semibold text-text-primary',
  submit: 'px-3 py-2 text-label-16-semibold text-text-brand disabled:bg-transparent disabled:text-text-disabled',
} as const;

export function RecordFormMobileHeader({
  title,
  submitLabel,
  isSubmittable,
  isSubmitting,
  onSubmit,
  onCloseClick,
}: RecordFormMobileHeaderProps) {
  return (
    <div className={styles.root}>
      <button
        id={RECORD_FORM_ID.CLOSE}
        type="button"
        aria-label={RECORD_FORM_TEXT.CLOSE}
        disabled={isSubmitting}
        className={styles.close}
        onClick={onCloseClick}
      >
        <XMarkIcon variant="recordFormMobileHeader" />
      </button>
      <h1 className={styles.title}>{title}</h1>
      <Button
        type="button"
        variant="link"
        className={styles.submit}
        disabled={!isSubmittable}
        isPending={isSubmitting}
        onClick={onSubmit}
      >
        {submitLabel}
      </Button>
    </div>
  );
}
