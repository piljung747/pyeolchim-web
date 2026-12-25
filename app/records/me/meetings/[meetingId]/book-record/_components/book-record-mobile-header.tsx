import Link from 'next/link';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';

import { BOOK_RECORD_TEXT } from '../constants';
import type { BookRecordMobileHeaderProps } from '../types';

// 뒤로의 누르는 영역은 제목 글자를 덮지 않게 왼쪽과 위아래로만 넓힌다
const styles = {
  root: 'flex h-14 items-center border-b border-border-default bg-bg-page px-2 md:hidden',
  back: 'relative flex size-6 shrink-0 items-center justify-center rounded-sm text-icon-primary outline-none before:absolute before:right-0 before:-left-2 before:-inset-y-2.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  title: 'min-w-0 flex-1 truncate text-label-17-semibold text-text-primary',
} as const;

export function BookRecordMobileHeader({ backHref }: BookRecordMobileHeaderProps) {
  return (
    <div className={styles.root}>
      <Link href={backHref} aria-label={BOOK_RECORD_TEXT.BACK_LABEL} className={styles.back}>
        <ChevronLeftIcon />
      </Link>
      <p className={styles.title}>{BOOK_RECORD_TEXT.TITLE}</p>
    </div>
  );
}
