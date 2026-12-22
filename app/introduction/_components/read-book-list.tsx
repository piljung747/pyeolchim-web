'use client';

import type { KeyboardEvent } from 'react';

import { BookCover } from '@/components/common/book-cover/book-cover';

import { CLUB_INTRODUCTION_TEXT } from '../constants';
import type { ReadBookListProps } from '../types';

// 책 하나의 폭(98)과 간격(16)이다. 화살표 키 한 번에 책 한 권씩 넘긴다
const BOOK_SCROLL_STEP_PX = 114;

const styles = {
  // 스크롤 막대는 숨기되 키보드로 넘길 수 있게 목록 자체에 포커스를 준다
  root: 'flex gap-4 overflow-x-auto rounded-sm outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-border-focus [&::-webkit-scrollbar]:hidden',
  item: 'flex w-24.5 shrink-0 flex-col gap-2',
  cover: 'h-35 w-24.5 rounded-sm border border-border-default',
  title: 'line-clamp-2 text-label-14-medium break-keep wrap-break-word text-text-primary',
  empty: 'text-label-15-regular text-text-tertiary',
} as const;

export function ReadBookList({ readBookList }: ReadBookListProps) {
  if (readBookList.length === 0) return <p className={styles.empty}>{CLUB_INTRODUCTION_TEXT.READ_BOOK_EMPTY}</p>;

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.currentTarget.scrollBy({
      left: event.key === 'ArrowRight' ? BOOK_SCROLL_STEP_PX : -BOOK_SCROLL_STEP_PX,
      behavior: 'smooth',
    });
  };

  return (
    <ul tabIndex={0} aria-label={CLUB_INTRODUCTION_TEXT.READ_BOOKS} className={styles.root} onKeyDown={handleKeyDown}>
      {readBookList.map((readBook, index) => (
        <li key={`${index}-${readBook.bookTitle}`} className={styles.item}>
          <BookCover src={readBook.bookCoverUri} alt="" className={styles.cover} />
          <p className={styles.title}>{readBook.bookTitle}</p>
        </li>
      ))}
    </ul>
  );
}
