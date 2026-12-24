import { useState } from 'react';
import { flushSync } from 'react-dom';

import { useIsMobile } from '@/hooks/use-is-mobile';
import { useMaxLength } from '@/hooks/use-max-length';
import {
  RECORD_FIELD_ERROR_MESSAGE,
  getRecordFieldErrorMessages,
  getRecordSchema,
  getRecordTextMaxLength,
  type RecordFieldErrorMessages,
  type RecordType,
} from '@/services/record';
import { isBlankText } from '@/shared/lib/blank-text';

import { RECORD_FORM_ID, RECORD_FORM_TEXT, REFLECTION_TEMPLATE_TEXT } from './constants';
import { RecordFormLeaveAlert } from './record-form-leave-alert';
import { RecordFormMobileView } from './record-form-mobile-view';
import { RecordFormView } from './record-form-view';
import type { RecordFormProps, RecordFormViewProps } from './types';

const QUESTION_ERROR_KEY_PREFIX = 'questionList.';

const getTemplateSeparator = (recordText: string): string => {
  if (recordText === '' || recordText.endsWith('\n\n')) return '';
  return recordText.endsWith('\n') ? '\n' : '\n\n';
};

export function RecordForm({
  variant,
  clubName,
  meetingNo,
  bookTitle,
  recordType,
  recordTypeList,
  values,
  answeredQuestionIdList = [],
  statText,
  isChanged,
  isInputDisabled,
  isSubmitting,
  closeHref,
  onRecordTypeChange,
  onValuesChange,
  onSubmit,
  onClose,
}: RecordFormProps) {
  const isMobile = useIsMobile();
  const recordTextMaxLength = getRecordTextMaxLength(recordType);
  const { isMaxLengthExceeded, setIsMaxLengthExceeded, limitLength } = useMaxLength(recordTextMaxLength);
  // 질문 칸은 fieldKey, 본문은 종류를 키로 쓴다
  const [blankErrorKeyList, setBlankErrorKeyList] = useState<readonly string[]>([]);
  const [isLeaveAlertOpen, setIsLeaveAlertOpen] = useState(false);

  const parsed = getRecordSchema(recordType).safeParse(values);
  const fieldErrors: RecordFieldErrorMessages = parsed.success ? {} : getRecordFieldErrorMessages(parsed.error);
  const { recordText, quoteText, quotePageNo, questionList } = values;
  const isQuestionRequired =
    recordType === 'PRESENTATION' && questionList.every(({ questionText }) => isBlankText(questionText));
  // 비워 둔 질문 칸은 올리기를 눌렀을 때 그 칸에서 알리므로 버튼을 막지 않는다
  const isSubmittable =
    !isSubmitting &&
    !isQuestionRequired &&
    Object.keys(fieldErrors).every((key) => key.startsWith(QUESTION_ERROR_KEY_PREFIX));

  const isRecordTextInvalid = blankErrorKeyList.includes(recordType);
  const recordTextErrorMessage = isMaxLengthExceeded
    ? RECORD_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(recordTextMaxLength)
    : isRecordTextInvalid
      ? RECORD_FIELD_ERROR_MESSAGE.BLANK
      : undefined;

  const showBlankErrors = (errorKeyList: readonly string[]) =>
    setBlankErrorKeyList((current) => [...new Set([...current, ...errorKeyList])]);

  const checkBlankError = (errorKey: string, text: string) => {
    if (text !== '' && isBlankText(text)) showBlankErrors([errorKey]);
  };

  const clearBlankError = (errorKey: string) =>
    setBlankErrorKeyList((current) => (current.includes(errorKey) ? current.filter((key) => key !== errorKey) : current));

  const handleRecordTypeChange = (nextRecordType: RecordType) => {
    setIsMaxLengthExceeded(false);
    onRecordTypeChange?.(nextRecordType);
  };

  const handleRecordTextChange = (field: HTMLTextAreaElement) => {
    clearBlankError(recordType);
    onValuesChange({ recordText: limitLength(field) });
  };

  const handleTemplateInsert = () => {
    const keptText = recordText + getTemplateSeparator(recordText);
    const nextRecordText = keptText + REFLECTION_TEMPLATE_TEXT;
    if (nextRecordText.length > recordTextMaxLength) return setIsMaxLengthExceeded(true);
    flushSync(() => {
      clearBlankError(recordType);
      onValuesChange({ recordText: nextRecordText });
    });
    const field = document.getElementById(RECORD_FORM_ID.RECORD_TEXT);
    if (!(field instanceof HTMLTextAreaElement)) return;
    const firstLineEnd = keptText.length + REFLECTION_TEMPLATE_TEXT.indexOf('\n');
    // 초점보다 커서를 먼저 옮겨야 브라우저가 초점을 줄 때 커서가 있는 줄까지 스크롤한다
    field.setSelectionRange(firstLineEnd, firstLineEnd);
    field.focus();
  };

  const handleSubmit = () => {
    if (parsed.success) return onSubmit(parsed.data);
    const blankFieldKeyList = questionList
      .filter(({ questionText }) => isBlankText(questionText))
      .map(({ fieldKey }) => fieldKey);
    if (blankFieldKeyList.length === 0) return;
    showBlankErrors(blankFieldKeyList);
    document.getElementById(RECORD_FORM_ID.QUESTION(blankFieldKeyList[0]))?.focus();
  };

  const viewProps: RecordFormViewProps = {
    variant,
    clubName,
    meetingNo,
    bookTitle,
    recordType,
    recordTypeList,
    values,
    questionFields: {
      questionList,
      answeredQuestionIdList,
      blankErrorKeyList,
      isInputDisabled,
      onQuestionListChange: (nextQuestionList) => onValuesChange({ questionList: nextQuestionList }),
      onBlankErrorCheck: checkBlankError,
      onBlankErrorClear: clearBlankError,
    },
    quoteField: {
      quoteText,
      quotePageNo,
      errorMessage: fieldErrors.quoteText,
      isInputDisabled,
      onValuesChange,
    },
    recordTextErrorMessage,
    isRecordTextInvalid,
    lengthText: RECORD_FORM_TEXT.RECORD_TEXT_LENGTH(recordText.length, recordTextMaxLength),
    statText,
    isInputDisabled,
    isSubmittable,
    isSubmitting,
    closeHref,
    onRecordTypeChange: handleRecordTypeChange,
    onTemplateInsert: handleTemplateInsert,
    onRecordTextChange: handleRecordTextChange,
    onRecordTextBlur: () => checkBlankError(recordType, recordText),
    onSubmit: handleSubmit,
    onCloseClick: () => (isChanged ? setIsLeaveAlertOpen(true) : onClose()),
  };

  return (
    <>
      {isMobile ? <RecordFormMobileView {...viewProps} /> : <RecordFormView {...viewProps} />}
      <RecordFormLeaveAlert
        variant={variant}
        isOpen={isLeaveAlertOpen}
        onClose={() => setIsLeaveAlertOpen(false)}
        onConfirm={onClose}
      />
    </>
  );
}
