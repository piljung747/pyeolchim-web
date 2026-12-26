import type { ReactNode } from 'react';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { ChevronsLeftIcon } from '@/components/common/icons/chevrons-left-icon';
import { ChevronsRightIcon } from '@/components/common/icons/chevrons-right-icon';
import { cn } from '@/lib/utils';

interface PaginationProps {
  page: number;
  totalPage: number;
  align?: 'center' | 'start';
  onPageChange: (page: number) => void;
}

const PAGINATION_TEXT = {
  LABEL: '쪽 번호',
  PAGE: (page: number) => `${page}쪽`,
  FIRST_PAGE: '첫 쪽',
  PREVIOUS_PAGE: '이전 쪽',
  NEXT_PAGE: '다음 쪽',
  LAST_PAGE: '마지막 쪽',
  ELLIPSIS: '…',
} as const;

const PAGE_WINDOW_SIZE = 5;

// 칸 그림은 36 이고 누르는 자리는 세로 44 로 넓힌다. 가로는 이웃 칸과 겹치지 않게 칸 사이 간격(4)의 절반까지만 넓혀 40 이다
const styles = {
  root: 'flex',
  rootCenter: 'justify-center',
  list: 'flex items-center gap-1',
  item: 'relative flex size-9 items-center justify-center rounded-md outline-none before:absolute before:-inset-x-0.5 before:top-1/2 before:h-11 before:-translate-y-1/2 focus-visible:ring-2 focus-visible:ring-border-focus',
  page: 'text-label-15-medium text-text-secondary',
  currentPage: 'bg-bg-brand text-label-15-semibold text-text-on-brand',
  arrow: 'text-icon-secondary disabled:text-icon-tertiary',
  ellipsis: 'flex size-9 items-center justify-center text-label-15-medium text-text-secondary',
  // 열한 칸은 375 의 본문보다 넓어 이전 · 다음과 번호 다섯만 남긴다
  desktopOnly: 'max-md:hidden',
} as const;

const toPageWindow = (page: number, totalPage: number) => {
  const start = Math.max(1, Math.min(page - Math.floor(PAGE_WINDOW_SIZE / 2), totalPage - PAGE_WINDOW_SIZE + 1));
  const end = Math.min(totalPage, start + PAGE_WINDOW_SIZE - 1);
  const pageList = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  return { pageList, isEllipsisVisible: end < totalPage - 1, isLastPageVisible: end < totalPage };
};

function ArrowButton({
  label,
  targetPage,
  isDisabled,
  className,
  onPageChange,
  children,
}: {
  label: string;
  targetPage: number;
  isDisabled: boolean;
  className?: string;
  onPageChange: (page: number) => void;
  children: ReactNode;
}) {
  return (
    <li className={className}>
      <button
        type="button"
        aria-label={label}
        disabled={isDisabled}
        className={cn(styles.item, styles.arrow)}
        onClick={() => onPageChange(targetPage)}
      >
        {children}
      </button>
    </li>
  );
}

function PageButton({
  page,
  isCurrent,
  className,
  onPageChange,
}: {
  page: number;
  isCurrent: boolean;
  className?: string;
  onPageChange: (page: number) => void;
}) {
  return (
    <li className={className}>
      <button
        type="button"
        aria-label={PAGINATION_TEXT.PAGE(page)}
        aria-current={isCurrent ? 'page' : undefined}
        className={cn(styles.item, isCurrent ? styles.currentPage : styles.page)}
        onClick={() => onPageChange(page)}
      >
        {page}
      </button>
    </li>
  );
}

export function Pagination({ page, totalPage, align = 'center', onPageChange }: PaginationProps) {
  if (totalPage <= 1) return null;
  const { pageList, isEllipsisVisible, isLastPageVisible } = toPageWindow(page, totalPage);
  const isFirstPage = page <= 1;
  const isLastPage = page >= totalPage;

  return (
    <nav aria-label={PAGINATION_TEXT.LABEL} className={cn(styles.root, align === 'center' && styles.rootCenter)}>
      <ul className={styles.list}>
        <ArrowButton
          label={PAGINATION_TEXT.FIRST_PAGE}
          targetPage={1}
          isDisabled={isFirstPage}
          className={styles.desktopOnly}
          onPageChange={onPageChange}
        >
          <ChevronsLeftIcon />
        </ArrowButton>
        <ArrowButton
          label={PAGINATION_TEXT.PREVIOUS_PAGE}
          targetPage={page - 1}
          isDisabled={isFirstPage}
          onPageChange={onPageChange}
        >
          <ChevronLeftIcon variant="pagination" />
        </ArrowButton>
        {pageList.map((pageNo) => (
          <PageButton key={pageNo} page={pageNo} isCurrent={pageNo === page} onPageChange={onPageChange} />
        ))}
        {isEllipsisVisible && (
          <li aria-hidden="true" className={cn(styles.ellipsis, styles.desktopOnly)}>
            {PAGINATION_TEXT.ELLIPSIS}
          </li>
        )}
        {isLastPageVisible && (
          <PageButton
            page={totalPage}
            isCurrent={false}
            className={styles.desktopOnly}
            onPageChange={onPageChange}
          />
        )}
        <ArrowButton
          label={PAGINATION_TEXT.NEXT_PAGE}
          targetPage={page + 1}
          isDisabled={isLastPage}
          onPageChange={onPageChange}
        >
          <ChevronRightIcon />
        </ArrowButton>
        <ArrowButton
          label={PAGINATION_TEXT.LAST_PAGE}
          targetPage={totalPage}
          isDisabled={isLastPage}
          className={styles.desktopOnly}
          onPageChange={onPageChange}
        >
          <ChevronsRightIcon />
        </ArrowButton>
      </ul>
    </nav>
  );
}
