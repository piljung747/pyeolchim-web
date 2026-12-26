import type {
  InquiryFieldErrorKey,
  InquiryFormValues,
  InquiryRegisterRequest,
  InquiryResponse,
  InquiryType,
} from '@/services/inquiry';

export interface InquiriesContentProps {
  hasSessionMarker: boolean;
}

export type InquiryFieldErrorMessages = Partial<Record<InquiryFieldErrorKey, string>>;

export interface InquiryFormState {
  inquiryRegisterReqId: string;
  inquiryType: InquiryType | null;
  inquiryText: string;
  // 가입 이메일로 채우거나 사람이 적기 전이면 null 이다
  replyEmail: string | null;
  isResultUnknown: boolean;
  fieldErrorMessages: InquiryFieldErrorMessages;
}

export interface InquiryFormProps {
  values: InquiryFormValues;
  fieldErrorMessages: InquiryFieldErrorMessages;
  isReplyEmailPending: boolean;
  isInputDisabled: boolean;
  isSubmitting: boolean;
  onValuesChange: (patch: Partial<InquiryFormValues>) => void;
  onSubmit: (body: Omit<InquiryRegisterRequest, 'inquiryRegisterReqId'>) => void;
  onCancel: () => void;
}

export interface InquirySectionProps {
  inquiryList: readonly InquiryResponse[] | undefined;
  isFailed: boolean;
  expandedByInquiryId: Readonly<Record<number, boolean>>;
  onToggle: (inquiryId: number) => void;
  onRetry: () => void;
}

export interface InquiriesViewProps extends InquirySectionProps {
  formProps: InquiryFormProps | null;
  onRegister: () => void;
}

export interface InquiryRowProps {
  inquiry: InquiryResponse;
  isExpanded: boolean;
  onToggle: () => void;
}

export interface InquiryEmailMessageBoxProps {
  onCopy: () => void;
}
