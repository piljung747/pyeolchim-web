'use client';

import { useState, type ChangeEvent, type SyntheticEvent } from 'react';

import { cn } from '@/lib/utils';

import { INVITE_CODE_CONFIRM_DIALOG_TEXT, INVITE_CODE_LENGTH } from './constants';

export type InviteCodeFieldVariant = 'default' | 'invalid' | 'locked';

interface InviteCodeFieldProps {
  id: string;
  value: string;
  variant: InviteCodeFieldVariant;
  describedBy: string;
  onChange: (value: string) => void;
}

const CELL_INDEX_LIST = Array.from({ length: INVITE_CODE_LENGTH }, (_, index) => index);

const INVITE_CODE_DISALLOWED_PATTERN = /[^A-Z0-9]/g;

const styles = {
  root: 'relative grid grid-cols-6 gap-2',
  input: 'absolute inset-0 size-full cursor-text opacity-0 disabled:cursor-not-allowed',
  cell: 'flex h-15 min-w-0 items-center justify-center rounded-md border border-border-strong bg-bg-page text-heading-24-bold text-text-primary',
  focusedCell: 'border-border-focus ring-1 ring-inset ring-border-focus',
  invalidCell: 'border-text-danger ring-text-danger',
  lockedCell: 'border-border-default bg-bg-sunken text-text-disabled',
};

// 붙여 넣은 값의 공백·하이픈과 소문자를 서버가 찾는 꼴(대문자 6자)로 맞춘다
const normalizeInviteCode = (value: string): string =>
  value.toUpperCase().replace(INVITE_CODE_DISALLOWED_PATTERN, '').slice(0, INVITE_CODE_LENGTH);

// 칸 여섯은 그림일 뿐이고 입력은 투명한 input 하나가 받는다. 붙여 넣기·지우기·모바일 키보드가 한 칸씩 옮겨 다니지 않아도 된다
export function InviteCodeField({ id, value, variant, describedBy, onChange }: InviteCodeFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const isLocked = variant === 'locked';
  const focusedIndex = isFocused ? Math.min(value.length, INVITE_CODE_LENGTH - 1) : -1;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => onChange(normalizeInviteCode(event.target.value));

  // 가운데에 커서를 두고 고치면 보이는 칸과 지워지는 글자가 어긋나므로 커서를 늘 끝에 둔다
  const keepCaretAtEnd = (event: SyntheticEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const end = input.value.length;
    if (input.selectionStart !== end || input.selectionEnd !== end) input.setSelectionRange(end, end);
  };

  return (
    <div className={styles.root}>
      {CELL_INDEX_LIST.map((index) => (
        <div
          key={index}
          aria-hidden="true"
          className={cn(
            styles.cell,
            index === focusedIndex && styles.focusedCell,
            variant === 'invalid' && styles.invalidCell,
            isLocked && styles.lockedCell
          )}
        >
          {value[index]}
        </div>
      ))}
      <input
        id={id}
        type="text"
        value={value}
        inputMode="text"
        autoComplete="one-time-code"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        disabled={isLocked}
        aria-label={INVITE_CODE_CONFIRM_DIALOG_TEXT.INVITE_CODE_LABEL}
        aria-describedby={describedBy}
        aria-invalid={variant === 'invalid' || undefined}
        className={styles.input}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onSelect={keepCaretAtEnd}
      />
    </div>
  );
}
