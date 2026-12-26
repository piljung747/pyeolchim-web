import type { SocialProvider } from '@/services/auth';
import type { MyClubResponse } from '@/services/club';

export interface AccountWithdrawalMessageBoxProps {
  title: string;
  messageList: readonly string[];
}

export interface LeaderClubBoxProps {
  leaderClubList: readonly MyClubResponse[];
}

export interface AccountWithdrawalBottomBarProps {
  isReasonVisible: boolean;
  isCancelDisabled: boolean;
  isSubmitDisabled: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
}

export interface AccountWithdrawalViewProps {
  manualUnlinkProviderList: readonly SocialProvider[];
  leaderClubList: readonly MyClubResponse[];
  isChecked: boolean;
  isInputDisabled: boolean;
  isSubmitting: boolean;
  onCheckedChange: (isChecked: boolean) => void;
  onSubmit: () => void;
}
