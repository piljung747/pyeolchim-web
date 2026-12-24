import { cn } from '@/lib/utils';

import type { AutoHeightTextareaProps } from './types';

const styles = {
  root: 'grid grid-cols-[minmax(0,1fr)]',
  cell: 'col-start-1 row-start-1 min-w-0 whitespace-pre-wrap wrap-break-word',
  textarea: 'resize-none overflow-hidden bg-transparent outline-none',
} as const;

// field-sizing 을 모르는 브라우저가 남아 있어, 같은 글을 그린 보이지 않는 상자가 칸의 높이를 밀어 늘린다
export function AutoHeightTextarea({
  value,
  placeholder,
  className,
  rootClassName,
  ...props
}: AutoHeightTextareaProps) {
  return (
    <div className={cn(styles.root, rootClassName)}>
      <div aria-hidden="true" className={cn(styles.cell, className, 'invisible')}>
        {`${value || placeholder} `}
      </div>
      <textarea
        rows={1}
        value={value}
        placeholder={placeholder}
        className={cn(styles.cell, styles.textarea, className)}
        {...props}
      />
    </div>
  );
}
