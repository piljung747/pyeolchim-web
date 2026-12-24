'use client';

import type { KeyboardEvent } from 'react';

import { SearchIcon } from '@/components/common/icons/search-icon';
import { cn } from '@/lib/utils';

interface SearchFieldProps {
  initialQuery?: string;
  maxLength: number;
  placeholder: string;
  'aria-label': string;
  className?: string;
  onQuerySubmit: (query: string) => void;
}

const styles = {
  root: 'flex h-13 items-center gap-2.5 rounded-lg border border-border-strong bg-bg-page px-5 focus-within:border-border-focus focus-within:ring-1 focus-within:ring-border-focus focus-within:ring-inset',
  icon: 'shrink-0 text-icon-tertiary',
  input:
    'h-full min-w-0 flex-1 bg-transparent text-label-16-regular text-text-primary outline-none placeholder:text-text-tertiary [&::-webkit-search-cancel-button]:appearance-none',
} as const;

export function SearchField({
  initialQuery,
  maxLength,
  placeholder,
  'aria-label': ariaLabel,
  className,
  onQuerySubmit,
}: SearchFieldProps) {
  // 한글 조합 중 Enter 는 글자 확정이다. 브라우저마다 조합이 끝나는 이벤트 순서가 달라 isComposing 과 229 를 함께 본다
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    onQuerySubmit(event.currentTarget.value.trim());
  };

  return (
    <div role="search" className={cn(styles.root, className)}>
      <SearchIcon className={styles.icon} />
      <input
        type="search"
        enterKeyHint="search"
        defaultValue={initialQuery}
        maxLength={maxLength}
        aria-label={ariaLabel}
        placeholder={placeholder}
        className={styles.input}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
