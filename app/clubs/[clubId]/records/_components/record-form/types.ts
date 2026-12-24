import type { TextareaHTMLAttributes } from 'react';

import type { RecordFormValues, RecordType, RecordUpdateRequest } from '@/services/record';

export type RecordFormVariant = 'register' | 'update';

// 질문을 지우면 뒤 질문의 순서가 바뀌므로, 칸의 오류와 초점이 다른 질문으로 옮겨 가지 않게 칸마다 고유 값을 둔다
export type RecordQuestionFieldValue = RecordFormValues['questionList'][number] & { fieldKey: string };

export type RecordFormState = Omit<RecordFormValues, 'questionList'> & { questionList: RecordQuestionFieldValue[] };

export interface RecordFormProps {
  variant: RecordFormVariant;
  clubName: string;
  meetingNo: number;
  bookTitle: string;
  recordType: RecordType;
  recordTypeList: readonly RecordType[];
  values: RecordFormState;
  answeredQuestionIdList?: readonly number[];
  statText: string | null;
  isChanged: boolean;
  isInputDisabled: boolean;
  isSubmitting: boolean;
  closeHref: string;
  onRecordTypeChange?: (recordType: RecordType) => void;
  onValuesChange: (patch: Partial<RecordFormState>) => void;
  onSubmit: (body: RecordUpdateRequest) => void;
  onClose: () => void;
}

export interface RecordTypeFieldProps {
  recordType: RecordType;
  recordTypeList: readonly RecordType[];
  isInputDisabled: boolean;
  onRecordTypeChange: (recordType: RecordType) => void;
  onTemplateInsert: () => void;
}

export interface RecordQuestionFieldsProps {
  questionList: readonly RecordQuestionFieldValue[];
  answeredQuestionIdList: readonly number[];
  blankErrorKeyList: readonly string[];
  isInputDisabled: boolean;
  onQuestionListChange: (questionList: RecordQuestionFieldValue[]) => void;
  onBlankErrorCheck: (errorKey: string, text: string) => void;
  onBlankErrorClear: (errorKey: string) => void;
}

export interface RecordQuestionFieldProps {
  id: string;
  questionNo: number;
  questionText: string;
  hasBlankError: boolean;
  isInputDisabled: boolean;
  onQuestionTextChange: (questionText: string) => void;
  onBlur: () => void;
  onDelete?: () => void;
}

export interface RecordQuoteFieldProps {
  isMobile: boolean;
  quoteText: string;
  quotePageNo: string;
  errorMessage: string | undefined;
  isInputDisabled: boolean;
  onValuesChange: (patch: Partial<Pick<RecordFormState, 'quoteText' | 'quotePageNo'>>) => void;
}

export interface RecordFormViewProps extends RecordTypeFieldProps {
  variant: RecordFormVariant;
  clubName: string;
  meetingNo: number;
  bookTitle: string;
  values: RecordFormState;
  questionFields: RecordQuestionFieldsProps;
  quoteField: Omit<RecordQuoteFieldProps, 'isMobile'>;
  recordTextErrorMessage: string | undefined;
  isRecordTextInvalid: boolean;
  lengthText: string;
  statText: string | null;
  isSubmittable: boolean;
  isSubmitting: boolean;
  closeHref: string;
  onRecordTextChange: (field: HTMLTextAreaElement) => void;
  onRecordTextBlur: () => void;
  onSubmit: () => void;
  onCloseClick: () => void;
}

export interface RecordFormMobileHeaderProps {
  title: string;
  submitLabel: string;
  isSubmittable: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
  onCloseClick: () => void;
}

export interface RecordFormLeaveAlertProps {
  variant: RecordFormVariant;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export interface AutoHeightTextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'rows' | 'maxLength'> {
  value: string;
  rootClassName?: string;
}
