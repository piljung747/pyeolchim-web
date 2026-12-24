import type { Ref } from 'react';

import type { PhotoGroupResponse, PhotoResponse } from '@/services/photo';

export interface PhotoViewDialogProps {
  clubId: number;
  photoGroup: PhotoGroupResponse;
  photoId: number;
  photoHideable: boolean;
  onPhotoChange: (photoId: number) => void;
  // null 이면 마지막에 본 사진이 없어진 것이다
  onClose: (lastPhotoId: number | null) => void;
}

// [이전] 으로 넘긴 사진이 남아 있는지 확인할 때까지 둔다
export interface PrevPhotoMove {
  // 앞 사진이 모두 지워졌으면 돌아갈 사진이다. 돌아간 뒤에는 null 이다
  startPhotoId: number | null;
  // 지워진 사진이 이어져도 같은 토스트를 다시 띄우지 않게 한다
  toastMessage: string | null;
}

export interface PhotoViewImageProps {
  photo: PhotoResponse;
  blobUri: string | null;
  isPending: boolean;
  isFailed: boolean;
  onRetry: () => void;
}

export type PhotoMenuAction = 'hide' | 'unhide' | 'delete';

export interface PhotoMenuProps {
  menuActionList: readonly PhotoMenuAction[];
  isOpen: boolean;
  isProcessing: boolean;
  isDisabled: boolean;
  menuButtonRef: Ref<HTMLButtonElement>;
  onOpenChange: (isOpen: boolean) => void;
  onSelect: (action: PhotoMenuAction) => void;
}

export interface PhotoViewProps extends PhotoViewImageProps {
  meetingNo: PhotoGroupResponse['meetingNo'];
  photoNo: number;
  photoCount: number;
  isPrevDisabled: boolean;
  isNextDisabled: boolean;
  isSaving: boolean;
  closeButtonRef: Ref<HTMLButtonElement>;
  menuProps: PhotoMenuProps;
  onPrevClick: () => void;
  onNextClick: () => void;
  onSave: () => void;
}

export interface PhotoDeleteAlertProps {
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onFocusReturn: () => void;
}

export interface PendingPhotoAction {
  action: 'updateHidden' | 'delete';
  photoId: number;
}

export interface UnknownResultPhotoAction {
  photoId: number;
  onRetry: () => void;
}

export type PhotoFileTarget = Pick<PhotoResponse, 'photoId' | 'previewFileId'>;

export interface UsePhotoActionsParams {
  clubId: number;
  meetingId: PhotoGroupResponse['meetingId'];
  onPhotoExclude: (photoId: number, message: string) => void;
  onDeleteAlertClose: () => void;
  requestFocus: () => void;
}
