import type { MouseEvent, ReactNode, RefObject } from 'react';

import type { AccountResponse, EmailNotificationType, LoginMethodResponse } from '@/services/account';
import type { SocialProvider } from '@/services/auth';

export interface AccountViewProps {
  contentRef: RefObject<HTMLDivElement | null>;
  isAccountPending: boolean;
  isAccountFailed: boolean;
  isLoggingOut: boolean;
  children: ReactNode;
  onAccountRetry: () => void;
  onLogoutClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

export interface ProfileSectionProps {
  accountId: number;
  account: AccountResponse;
  imageChangeButtonRef: RefObject<HTMLButtonElement | null>;
  isImagePending: boolean;
  nicknameInputRef: RefObject<HTMLInputElement | null>;
  nickname: string;
  isNicknameInvalid: boolean;
  isNicknameSaving: boolean;
  onImageButtonClick: (event: MouseEvent<HTMLButtonElement>) => void;
  onImageSelect: (file: File) => void;
  onImageDelete: () => void;
  onNicknameChange: (nickname: string) => void;
  onNicknameSave: (event: MouseEvent<HTMLButtonElement>) => void;
}

export interface EmailNotificationSwitch {
  emailNotificationType: EmailNotificationType;
  isChecked: boolean;
  isSaving: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

export interface EmailNotificationSectionProps {
  isAgreed: boolean;
  switchList: readonly EmailNotificationSwitch[];
}

export interface LoginMethodSectionProps {
  loginMethodList: readonly LoginMethodResponse[];
  pendingProvider: SocialProvider | null;
  onSocialLink: (provider: SocialProvider, event: MouseEvent<HTMLButtonElement>) => void;
  onSocialUnlink: (provider: SocialProvider, event: MouseEvent<HTMLButtonElement>) => void;
}
