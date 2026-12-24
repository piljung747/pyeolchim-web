import { useState, type ChangeEvent } from 'react';

import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMaxLength } from '@/hooks/use-max-length';
import { cn } from '@/lib/utils';
import { QUOTE_PAGE_NO_MAX_LENGTH, QUOTE_TEXT_MAX_LENGTH, RECORD_FIELD_ERROR_MESSAGE } from '@/services/record';

import { AutoHeightTextarea } from './auto-height-textarea';
import { RECORD_FORM_ID, RECORD_FORM_TEXT } from './constants';
import type { RecordQuoteFieldProps } from './types';

// 쪽수의 누름 영역은 구절 칸을 덮지 않게 위로는 넓히지 않고, 상자 아래의 빈 간격까지 내려 44 를 채운다.
const styles = {
  root: 'flex flex-col gap-2',
  label: 'self-start text-label-15-semibold text-text-primary',
  row: 'flex gap-2',
  quoteText: 'flex-1',
  quotePageNo: 'w-30 shrink-0',
  error: 'mt-0.5',
  mobileBox:
    'rounded-md border-l-3 border-border-strong bg-bg-subtle focus-within:ring-2 focus-within:ring-border-focus focus-within:ring-inset',
  mobileBoxInvalid: 'not-focus-within:ring-1 not-focus-within:ring-text-danger not-focus-within:ring-inset',
  mobileQuoteText:
    'px-3.5 pt-3 pb-1.5 text-body-14-medium text-text-primary placeholder:text-text-tertiary disabled:text-text-disabled disabled:placeholder:text-text-disabled',
  mobileRow: 'flex gap-0.5 px-3.5 pb-3 text-caption-12-regular text-text-tertiary',
  mobileQuotePageNo:
    'relative flex gap-0.5 before:absolute before:-inset-x-3.5 before:top-0 before:-bottom-7 has-[input:disabled]:text-text-disabled',
  mobileQuotePageNoCell: 'relative inline-grid',
  mobileQuotePageNoSizer: 'invisible col-start-1 row-start-1 pr-px',
  mobileQuotePageNoInput:
    'col-start-1 row-start-1 w-0 min-w-full bg-transparent outline-none placeholder:text-text-tertiary disabled:placeholder:text-text-disabled',
} as const;

const toQuotePageNo = (text: string): string =>
  text.replace(/\D/g, '').replace(/^0+/, '').slice(0, QUOTE_PAGE_NO_MAX_LENGTH);

// 상태에서만 줄바꿈을 바꾸면 React 가 칸을 다시 쓰면서 커서를 끝으로 보낸다. 조합 중인 글자를 건드리지 않게 줄바꿈이 있을 때만 쓴다
const replaceLineBreaks = (field: HTMLTextAreaElement): void => {
  const { value, selectionStart, selectionEnd } = field;
  if (!value.includes('\n')) return;
  field.value = value.replace(/\n/g, ' ');
  field.setSelectionRange(selectionStart, selectionEnd);
};

export function RecordQuoteField({
  isMobile,
  quoteText,
  quotePageNo,
  errorMessage,
  isInputDisabled,
  onValuesChange,
}: RecordQuoteFieldProps) {
  const { isMaxLengthExceeded, limitLength } = useMaxLength(QUOTE_TEXT_MAX_LENGTH);
  // 이미 쪽수가 있던 글은 쪽수 칸을 벗어난 것과 같다. 올리기가 막힌 까닭을 바로 보인다
  const [isQuotePageNoTouched, setIsQuotePageNoTouched] = useState(quotePageNo !== '');
  const isQuoteTextInvalid = isQuotePageNoTouched && errorMessage !== undefined;
  const visibleErrorMessage = isMaxLengthExceeded
    ? RECORD_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(QUOTE_TEXT_MAX_LENGTH)
    : isQuoteTextInvalid
      ? errorMessage
      : undefined;

  const quoteTextProps = {
    id: RECORD_FORM_ID.QUOTE_TEXT,
    value: quoteText,
    disabled: isInputDisabled,
    'aria-invalid': isQuoteTextInvalid,
    'aria-describedby': visibleErrorMessage === undefined ? undefined : RECORD_FORM_ID.QUOTE_MESSAGE,
  };
  const quotePageNoProps = {
    'aria-label': RECORD_FORM_TEXT.QUOTE_PAGE_NO_LABEL,
    inputMode: 'numeric',
    value: quotePageNo,
    disabled: isInputDisabled,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const nextQuotePageNo = toQuotePageNo(event.target.value);
      if (nextQuotePageNo === '') setIsQuotePageNoTouched(false);
      onValuesChange({ quotePageNo: nextQuotePageNo });
    },
    onBlur: () => setIsQuotePageNoTouched(quotePageNo !== ''),
  } as const;

  const error = visibleErrorMessage !== undefined && (
    <FieldError id={RECORD_FORM_ID.QUOTE_MESSAGE} className={styles.error}>
      {visibleErrorMessage}
    </FieldError>
  );

  if (isMobile) {
    return (
      <div>
        <div className={cn(styles.mobileBox, isQuoteTextInvalid && styles.mobileBoxInvalid)}>
          <AutoHeightTextarea
            {...quoteTextProps}
            aria-label={RECORD_FORM_TEXT.QUOTE_LABEL}
            placeholder={RECORD_FORM_TEXT.QUOTE_MOBILE_PLACEHOLDER}
            className={styles.mobileQuoteText}
            // 웹의 구절 칸은 한 줄 입력이라 줄바꿈을 담지 못한다. 고칠 때 말없이 사라지지 않게 처음부터 받지 않는다
            onChange={(event) => {
              replaceLineBreaks(event.target);
              onValuesChange({ quoteText: limitLength(event.target) });
            }}
          />
          <div className={styles.mobileRow}>
            <label className={styles.mobileQuotePageNo}>
              {quotePageNo !== '' && RECORD_FORM_TEXT.QUOTE_PAGE_NO_PREFIX}
              <span className={styles.mobileQuotePageNoCell}>
                <span aria-hidden="true" className={styles.mobileQuotePageNoSizer}>
                  {quotePageNo || RECORD_FORM_TEXT.QUOTE_PAGE_NO_LABEL}
                </span>
                <input
                  {...quotePageNoProps}
                  size={1}
                  placeholder={RECORD_FORM_TEXT.QUOTE_PAGE_NO_LABEL}
                  className={styles.mobileQuotePageNoInput}
                />
              </span>
            </label>
            {RECORD_FORM_TEXT.QUOTE_MOBILE_GUIDE}
          </div>
        </div>
        {error}
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <label htmlFor={RECORD_FORM_ID.QUOTE_TEXT} className={styles.label}>
        {RECORD_FORM_TEXT.QUOTE_LABEL}
      </label>
      <div>
        <div className={styles.row}>
          <Input
            {...quoteTextProps}
            placeholder={RECORD_FORM_TEXT.QUOTE_PLACEHOLDER}
            className={styles.quoteText}
            onChange={(event) => onValuesChange({ quoteText: limitLength(event.target) })}
          />
          <Input
            {...quotePageNoProps}
            prefixText={RECORD_FORM_TEXT.QUOTE_PAGE_NO_PREFIX}
            className={styles.quotePageNo}
          />
        </div>
        {error}
      </div>
    </div>
  );
}
