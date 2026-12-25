import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';

import { ArrowUpIcon } from '@/components/common/icons/arrow-up-icon';
import { Button } from '@/components/ui/button';
import { useMaxLength } from '@/hooks/use-max-length';
import { isFocusLost } from '@/hooks/use-return-focus';
import { cn } from '@/lib/utils';
import { CHAT_MESSAGE_TEXT_MAX_LENGTH } from '@/services/chat';
import { trimText } from '@/shared/lib/blank-text';

import { CHAT_ID, CHAT_MESSAGE_FORM_TEXT } from '../constants';
import type { ChatMessageFormProps } from '../types';

const GUIDE_ID = `${CHAT_ID.MESSAGE_TEXT}-guide`;

const TEXT_CLASS_NAME =
  'col-start-1 row-start-1 min-h-11.5 max-h-31.5 w-full border px-4 py-3 text-label-15-regular whitespace-pre-wrap wrap-anywhere max-md:min-h-10 max-md:max-h-30 max-md:py-2.25 max-md:text-label-14-regular max-md:leading-5';

// 높이는 같은 글을 담은 보이지 않는 의사요소가 정한다
const styles = {
  root: 'flex shrink-0 flex-col gap-2 border-t border-border-default px-5 py-4 max-md:gap-1 max-md:px-4 max-md:pt-2 max-md:pb-[calc(7px+env(safe-area-inset-bottom))]',
  row: 'flex items-end gap-3 max-md:gap-2',
  field: 'grid min-w-0 flex-1',
  mirror: `${TEXT_CLASS_NAME} pointer-events-none invisible overflow-hidden border-transparent after:content-[attr(data-text)_'_']`,
  input: `${TEXT_CLASS_NAME} h-full resize-none rounded-md border-border-default bg-bg-page text-text-primary outline-none placeholder:text-text-tertiary focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus focus-visible:ring-inset disabled:cursor-not-allowed disabled:border-border-default disabled:bg-bg-sunken disabled:text-text-disabled disabled:placeholder:text-text-disabled max-md:rounded-[20px]`,
  submit:
    'mb-0.75 max-md:mb-0 max-md:size-10 max-md:rounded-full max-md:p-0 max-md:aria-disabled:bg-bg-disabled max-md:aria-disabled:text-text-disabled',
  submitText: 'max-md:hidden',
  submitIcon: 'md:hidden',
  guide: 'text-caption-12-regular text-text-tertiary max-md:order-first',
  keyGuide: 'max-md:hidden',
  maxLengthExceeded: 'text-text-danger',
} as const;

export function ChatMessageForm({
  messageTextRef,
  isMessageTextDisabled,
  isDisconnected,
  isSending,
  onSubmit,
}: ChatMessageFormProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isFocusedRef = useRef(false);
  const [messageText, setMessageText] = useState(() => messageTextRef.current);
  const { isMaxLengthExceeded, setIsMaxLengthExceeded, limitLength } = useMaxLength(CHAT_MESSAGE_TEXT_MAX_LENGTH);
  const submittableText = trimText(messageText);
  const isSubmitDisabled = isMessageTextDisabled || isSending;

  // 쓰던 중에 연결이 끊겨 비활성이 되면 초점을 잃으므로, 다시 쓸 수 있을 때 되돌린다
  useEffect(() => {
    if (!isMessageTextDisabled && isFocusedRef.current && isFocusLost()) inputRef.current?.focus({ preventScroll: true });
  }, [isMessageTextDisabled]);

  const changeMessageText = (changedText: string) => {
    messageTextRef.current = changedText;
    setMessageText(changedText);
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => changeMessageText(limitLength(event.target));

  const submit = () => {
    if (isSubmitDisabled) return;
    inputRef.current?.focus({ preventScroll: true });
    if (submittableText === '') return;
    onSubmit(submittableText);
    changeMessageText('');
    setIsMaxLengthExceeded(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Safari 는 조합을 끝내는 Enter 에 isComposing 을 주지 않고 229 만 남긴다
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    submit();
  };

  const renderGuide = () => {
    if (isDisconnected) return CHAT_MESSAGE_FORM_TEXT.DISCONNECTED;
    if (isMaxLengthExceeded) return CHAT_MESSAGE_FORM_TEXT.MAX_LENGTH_EXCEEDED(CHAT_MESSAGE_TEXT_MAX_LENGTH);
    return CHAT_MESSAGE_FORM_TEXT.KEY_GUIDE;
  };

  return (
    <div data-bottom-bar="" className={styles.root}>
      <div className={styles.row}>
        <div className={styles.field}>
          <div aria-hidden="true" data-text={messageText} className={styles.mirror} />
          <textarea
            ref={inputRef}
            id={CHAT_ID.MESSAGE_TEXT}
            rows={1}
            value={messageText}
            aria-label={CHAT_MESSAGE_FORM_TEXT.LABEL}
            aria-describedby={GUIDE_ID}
            placeholder={CHAT_MESSAGE_FORM_TEXT.PLACEHOLDER}
            disabled={isMessageTextDisabled}
            className={styles.input}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              isFocusedRef.current = true;
            }}
            onBlur={() => {
              isFocusedRef.current = false;
            }}
          />
        </div>
        <Button
          type="button"
          aria-label={CHAT_MESSAGE_FORM_TEXT.SUBMIT}
          aria-disabled={submittableText === '' || undefined}
          disabled={isSubmitDisabled}
          className={styles.submit}
          onClick={submit}
        >
          <span className={styles.submitText}>{CHAT_MESSAGE_FORM_TEXT.SUBMIT}</span>
          <ArrowUpIcon className={styles.submitIcon} />
        </Button>
      </div>
      <p
        id={GUIDE_ID}
        aria-live="polite"
        className={cn(
          styles.guide,
          !isDisconnected && (isMaxLengthExceeded ? styles.maxLengthExceeded : styles.keyGuide)
        )}
      >
        {renderGuide()}
      </p>
    </div>
  );
}
