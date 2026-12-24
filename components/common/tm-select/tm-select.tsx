'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TM_OPTION_LIST } from '@/services/club';

interface TmSelectProps {
  id?: string;
  value: string | null;
  placeholder: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  onValueChange: (tm: string) => void;
  onOpenChange?: (open: boolean) => void;
}

const SCROLL_OPTION = '19:00';

const styles = {
  content: 'max-h-80',
} as const;

// radix 는 고른 값이 있을 때만 그 항목까지 목록을 내린다. 값이 없으면 기본 시각을 목록 맨 위로 올린다
const scrollToTop = (item: HTMLDivElement | null) => {
  const viewport = item?.closest('[data-radix-select-viewport]');
  if (item && viewport instanceof HTMLElement) viewport.scrollTop = item.offsetTop;
};

export function TmSelect({
  id,
  value,
  placeholder,
  disabled,
  className,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedby,
  onValueChange,
  onOpenChange,
}: TmSelectProps) {
  return (
    <Select value={value ?? ''} onValueChange={onValueChange} onOpenChange={onOpenChange} disabled={disabled}>
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedby}
        className={className}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={styles.content}>
        {TM_OPTION_LIST.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            ref={value === null && option.value === SCROLL_OPTION ? scrollToTop : undefined}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
