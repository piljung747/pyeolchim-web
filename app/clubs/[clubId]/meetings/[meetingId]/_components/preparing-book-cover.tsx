import { BookSearchIcon } from '@/components/common/icons/book-search-icon';
import { cn } from '@/lib/utils';

import type { PreparingBookCoverProps } from '../types';

const styles = {
  root: 'flex shrink-0 items-center justify-center bg-bg-muted text-icon-tertiary',
} as const;

export function PreparingBookCover({ className }: PreparingBookCoverProps) {
  return (
    <div className={cn(styles.root, className)}>
      <BookSearchIcon />
    </div>
  );
}
