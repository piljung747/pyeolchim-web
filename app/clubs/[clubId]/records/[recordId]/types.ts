import type { ReactNode, Ref, RefObject } from 'react';

import type {
  RecordAnswerResponse,
  RecordCommentResponse,
  RecordQuestionResponse,
  RecordResponse,
} from '@/services/record';

export interface RecordContentProps {
  clubId: number;
  recordId: number;
}

export interface RecordViewProps {
  clubId: number;
  record: RecordResponse;
  onDelete: (pressedButton: HTMLButtonElement | null) => void;
  children: ReactNode;
}

export interface RecordMobileHeaderProps {
  title: string;
  backHref: string;
  // 고치고 지울 수 없는 사람에게는 ··· 메뉴를 두지 않는다
  updateHref: string | null;
  onDelete: (menuButton: HTMLButtonElement | null) => void;
}

export interface RecordMenuProps {
  label: string;
  variant?: 'default' | 'mobileHeader';
  className?: string;
  menuButtonRef?: Ref<HTMLButtonElement | null>;
  // 기록은 고치는 화면으로 가고(updateHref) 답은 그 자리에서 고친다(onUpdate). 댓글은 고칠 수 없어 둘 다 주지 않는다
  updateHref?: string;
  onUpdate?: () => void;
  onDelete: (menuButton: HTMLButtonElement | null) => void;
}

export interface RecordQuoteBoxProps {
  quoteText: string;
  quotePageNo: number | null;
}

export interface RecordQuestionSectionProps {
  questionCount: number;
  children: ReactNode;
}

export interface RecordQuestionBoxProps {
  clubId: number;
  recordId: number;
  question: RecordQuestionResponse;
  isWritable: boolean;
  refetchRecord: () => Promise<{ data: RecordResponse | undefined }>;
}

export interface RecordAnswerCardProps {
  answer: RecordAnswerResponse;
  menuLabel: string;
  isWritable: boolean;
  cardRef?: Ref<HTMLElement>;
  updateButtonRef: Ref<HTMLButtonElement>;
  menuButtonRef: Ref<HTMLButtonElement | null>;
  onUpdate: () => void;
  onDelete: (pressedButton: HTMLButtonElement | null) => void;
}

export interface RecordAnswerFormProps {
  variant: 'register' | 'update';
  label: string;
  answerText: string;
  isPending: boolean;
  // 결과를 모르는 동안이다. 칸은 잠그고 같은 답을 다시 내는 버튼만 누를 수 있다
  isUnknownResult?: boolean;
  // 지워진 답에서 옮겨 온 글이다
  isMovedText?: boolean;
  onChange: (answerText: string) => void;
  onSubmit: (answerText: string) => void;
  onCancel: () => void;
}

export interface RecordCommentSectionProps {
  clubId: number;
  recordId: number;
  // 처음 받기 전과 받지 못했을 때는 undefined 다
  commentList: RecordCommentResponse[] | undefined;
  isFailed: boolean;
  isWritable: boolean;
  onRetry: () => void;
}

export interface RecordCommentRowProps {
  comment: RecordCommentResponse;
  isWritable: boolean;
  onDelete: (menuButton: HTMLButtonElement | null) => void;
}

export interface RecordCommentFormProps {
  clubId: number;
  recordId: number;
  inputRef: RefObject<HTMLInputElement | null>;
}

export interface RecordDeleteAlertProps {
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onFocusReturn: () => void;
}
