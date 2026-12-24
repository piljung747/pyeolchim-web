import Link from 'next/link';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';

import { RECORD_TEXT } from '../constants';
import type { RecordMobileHeaderProps } from '../types';
import { RecordMenu } from './record-menu';

// 뒤로의 누르는 영역은 제목 글자를 덮지 않게 왼쪽과 위아래로만 넓힌다
const styles = {
  root: 'flex h-14 items-center border-b border-border-default bg-bg-page px-2 md:hidden',
  back: 'relative flex size-6 shrink-0 items-center justify-center rounded-sm text-icon-primary outline-none before:absolute before:right-0 before:-left-2 before:-inset-y-2.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  title: 'min-w-0 flex-1 truncate text-label-17-semibold text-text-primary',
} as const;

export function RecordMobileHeader({ title, backHref, updateHref, onDelete }: RecordMobileHeaderProps) {
  return (
    <div className={styles.root}>
      <Link href={backHref} aria-label={RECORD_TEXT.BACK} className={styles.back}>
        <ChevronLeftIcon />
      </Link>
      <p className={styles.title}>{title}</p>
      {updateHref !== null && (
        <RecordMenu
          label={RECORD_TEXT.RECORD_MENU}
          variant="mobileHeader"
          updateHref={updateHref}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}
