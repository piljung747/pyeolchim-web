import type { MouseEvent } from 'react';

import type { useAnnouncements } from '@/hooks/queries/club/use-announcement-queries';
import type {
  AnnouncementFormValues,
  AnnouncementRegisterRequest,
  AnnouncementResponse,
  AnnouncementUpdateRequest,
} from '@/services/club';

export type AnnouncementFormVariant = 'register' | 'update';

// 고치기 상자는 고칠 공지의 ID 로 가리킨다
export type AnnouncementFormTarget = 'register' | number;

export interface AnnouncementFormState {
  // 쓰기면 null 이다. 고치는 동안 목록에서 사라져도 상자를 둘 자리를 알 수 있게 연 때의 공지를 담는다
  announcement: AnnouncementResponse | null;
  announcementRegisterReqId: string;
  initialValues: AnnouncementFormValues;
  values: AnnouncementFormValues;
  unknownResultBody: AnnouncementRegisterRequest | null;
  hasUnknownResult: boolean;
}

export interface AnnouncementItem {
  announcement: AnnouncementResponse;
  isPinned: boolean;
}

export interface ClubAnnouncementsContentProps {
  clubId: number;
}

export interface ClubAnnouncementsViewProps {
  announcementItemList: readonly AnnouncementItem[] | null;
  isFailed: boolean;
  isRegisterable: boolean;
  isRegisterFormOpen: boolean;
  updatingAnnouncementId: number | null;
  formProps: AnnouncementFormProps | null;
  expandedByAnnouncementId: Readonly<Record<number, boolean>>;
  isSubmitting: boolean;
  hasNextPage: boolean;
  isMorePending: boolean;
  onRetry: () => void;
  onRegister: () => void;
  onToggle: (item: AnnouncementItem) => void;
  onUpdate: (item: AnnouncementItem) => void;
  onDelete: (announcementId: number) => void;
  onMoreClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

export interface AnnouncementRowProps extends AnnouncementItem {
  isExpanded: boolean;
  isActionDisabled: boolean;
  onToggle: () => void;
  onUpdate: () => void;
  onDelete: () => void;
}

export interface AnnouncementFormProps {
  variant: AnnouncementFormVariant;
  values: AnnouncementFormValues;
  isPinnedGuideVisible: boolean;
  isInputDisabled: boolean;
  isSubmitting: boolean;
  onValuesChange: (patch: Partial<AnnouncementFormValues>) => void;
  onSubmit: (body: AnnouncementUpdateRequest) => void;
  onCancel: () => void;
}

export interface AnnouncementAlertProps {
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onFocusReturn: () => void;
}

export interface UseAnnouncementFormParams
  extends Pick<ReturnType<typeof useAnnouncements>, 'data' | 'fetchStatus' | 'refetch'> {
  clubId: number;
  requestFocus: (idList: readonly string[]) => void;
  setFocusTarget: (idList: readonly string[]) => void;
}
