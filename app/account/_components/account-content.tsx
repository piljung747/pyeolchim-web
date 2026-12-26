'use client';

import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import {
  clearSocialLinkResult,
  readSocialLinkResult,
  saveSocialLink,
  useEndSession,
  type SocialLinkResultStorageValue,
} from '@/features/auth';
import {
  useDeleteProfileImage,
  useIsProfileImageChanging,
  useMyAccount,
  useUpdateNickname,
  useUpdateProfileImage,
} from '@/hooks/queries/account/use-account-queries';
import { useIssueSocialLinkAuthorization, useLogout, useUnlinkSocial } from '@/hooks/queries/auth/use-auth-queries';
import { useSession } from '@/hooks/queries/session/use-session-queries';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { useSingleRequest } from '@/hooks/use-single-request';
import { nicknameSchema } from '@/services/account';
import {
  AUTH_ERROR_CODE,
  SIGNUP_METHOD_TEXT,
  SOCIAL_LINKED_MESSAGE,
  isLastLoginMethodUnlinkNotAllowedError,
  isUnauthorizedError,
  toProviderUnlinkMessage,
  type SocialProvider,
} from '@/services/auth';
import { isBadRequestError } from '@/services/club';

import { ACCOUNT_TEXT } from '../constants';
import { AccountView } from './account-view';
import { EmailNotificationSection } from './email-notification-section';
import { LoginMethodSection } from './login-method-section';
import { ProfileSection } from './profile-section';
import { useEmailNotificationSwitch } from './use-email-notification-switch';

const toSocialLinkResultMessage = ({ provider, errorCode }: SocialLinkResultStorageValue): string => {
  if (errorCode === null) return SOCIAL_LINKED_MESSAGE[provider];
  return errorCode === AUTH_ERROR_CODE.SOCIAL_ALREADY_LINKED
    ? ACCOUNT_TEXT.ALREADY_LINKED(SIGNUP_METHOD_TEXT[provider])
    : COMMON_MESSAGE.REQ_FAILED;
};

export function AccountContent() {
  const { showToast, showNextToast } = useToast();
  const endSession = useEndSession();
  const accountId = Number(useSession({ enabled: false }).data?.userId);
  const { data: account, error: accountError, refetch: refetchAccount } = useMyAccount();
  const isAccountFailed = account === undefined && accountError !== null && !isUnauthorizedError(accountError);

  const updateNicknameMutation = useUpdateNickname();
  const { mutateAsync: updateProfileImage } = useUpdateProfileImage();
  const { mutate: deleteProfileImage } = useDeleteProfileImage();
  const isProfileImagePending = useIsProfileImageChanging();
  const issueSocialLinkAuthorizationMutation = useIssueSocialLinkAuthorization();
  const unlinkSocialMutation = useUnlinkSocial();
  const logoutMutation = useLogout();

  const nicknameRequest = useSingleRequest();
  const profileImageRequest = useSingleRequest();
  const loginMethodRequest = useSingleRequest();
  const logoutRequest = useSingleRequest();

  const [editedNickname, setEditedNickname] = useState<string | null>(null);
  const [isNicknameRejected, setIsNicknameRejected] = useState(false);

  const contentRef = useRef<HTMLDivElement>(null);
  const nicknameInputRef = useRef<HTMLInputElement>(null);
  const imageChangeButtonRef = useRef<HTMLButtonElement>(null);

  const nickname = editedNickname ?? account?.nickname ?? '';
  const isNicknameInvalid = isNicknameRejected || !nicknameSchema.safeParse({ nickname }).success;
  // 제공자로 떠나는 사이 다른 버튼을 누르면 먼저 받은 인가 상태 쿠키를 덮어써 돌아온 응답이 거부되므로 성공도 처리 중으로 본다
  const isSocialLinkStarting =
    issueSocialLinkAuthorizationMutation.isPending || issueSocialLinkAuthorizationMutation.isSuccess;
  const linkingProvider = isSocialLinkStarting ? (issueSocialLinkAuthorizationMutation.variables ?? null) : null;
  const unlinkingProvider = unlinkSocialMutation.isPending ? unlinkSocialMutation.variables : null;
  const pendingProvider = linkingProvider ?? unlinkingProvider;

  const focusContent = () => contentRef.current?.focus({ preventScroll: true });
  const rememberNicknameSaveButton = useReturnFocus(updateNicknameMutation.isPending, () =>
    nicknameInputRef.current?.focus({ preventScroll: true })
  );
  const rememberImageButton = useReturnFocus(isProfileImagePending, () =>
    imageChangeButtonRef.current?.focus({ preventScroll: true })
  );
  const rememberLoginMethodButton = useReturnFocus(pendingProvider !== null, focusContent);
  const rememberLogoutButton = useReturnFocus(logoutMutation.isPending, focusContent);

  const newMeetingSwitch = useEmailNotificationSwitch({
    emailNotificationType: 'NEW_MEETING',
    isEnabled: account?.newMeetingEmailEnabled ?? false,
    focusFallback: focusContent,
  });
  const rsvpReminderSwitch = useEmailNotificationSwitch({
    emailNotificationType: 'RSVP_REMINDER',
    isEnabled: account?.rsvpReminderEmailEnabled ?? false,
    focusFallback: focusContent,
  });
  const recordCommentSwitch = useEmailNotificationSwitch({
    emailNotificationType: 'RECORD_COMMENT',
    isEnabled: account?.recordCommentEmailEnabled ?? false,
    focusFallback: focusContent,
  });

  // 읽자마자 지워야 효과가 두 번 돌거나 새로고침하거나 뒤로 와도 토스트가 한 번만 뜬다
  useEffect(() => {
    const socialLinkResult = readSocialLinkResult();
    clearSocialLinkResult();
    if (socialLinkResult !== null) showToast({ message: toSocialLinkResultMessage(socialLinkResult) });
  }, [showToast]);

  const resetSocialLink = useEffectEvent(() => {
    issueSocialLinkAuthorizationMutation.reset();
    loginMethodRequest.finish();
    void refetchAccount();
  });

  // 뒤로 와서 되살아난 화면은 처리 중 상태와 떠나기 전의 연결 상태 그대로이므로, 버튼을 다시 열고 연결을 다시 받는다
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      resetSocialLink();
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const handleRequestError = (error: unknown) => {
    if (!isUnauthorizedError(error)) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const handleNicknameChange = (value: string) => {
    setEditedNickname(value);
    setIsNicknameRejected(false);
  };

  const handleNicknameSave = (event: MouseEvent<HTMLButtonElement>) => {
    if (!nicknameRequest.start()) return;
    rememberNicknameSaveButton(event);
    updateNicknameMutation.mutate(
      { nickname },
      {
        onSuccess: () => {
          setEditedNickname(null);
          showToast({ message: ACCOUNT_TEXT.SAVED });
        },
        onError: (error) => {
          if (isBadRequestError(error)) setIsNicknameRejected(true);
          else handleRequestError(error);
        },
        onSettled: nicknameRequest.finish,
      }
    );
  };

  const handleProfileImageSelect = async (file: File) => {
    if (!profileImageRequest.start()) return;
    try {
      await updateProfileImage(file);
      showToast({ message: ACCOUNT_TEXT.SAVED });
    } catch (error) {
      if (!isUnauthorizedError(error)) showToast({ message: ACCOUNT_TEXT.PROFILE_IMAGE_UPLOAD_FAILED });
    } finally {
      profileImageRequest.finish();
    }
  };

  const handleProfileImageDelete = () => {
    if (!profileImageRequest.start()) return;
    deleteProfileImage(undefined, {
      onSuccess: () => showToast({ message: ACCOUNT_TEXT.SAVED }),
      onError: handleRequestError,
      onSettled: profileImageRequest.finish,
    });
  };

  const handleSocialLink = (provider: SocialProvider, event: MouseEvent<HTMLButtonElement>) => {
    if (!loginMethodRequest.start()) return;
    rememberLoginMethodButton(event);
    issueSocialLinkAuthorizationMutation.mutate(provider, {
      onSuccess: ({ authorizationUri }) => {
        saveSocialLink(provider);
        window.location.assign(authorizationUri);
      },
      onError: (error) => {
        loginMethodRequest.finish();
        handleRequestError(error);
      },
    });
  };

  const handleSocialUnlink = (provider: SocialProvider, event: MouseEvent<HTMLButtonElement>) => {
    if (!loginMethodRequest.start()) return;
    rememberLoginMethodButton(event);
    unlinkSocialMutation.mutate(provider, {
      onSuccess: ({ failedUnlinkProviderList }) => {
        showToast({ message: ACCOUNT_TEXT.UNLINKED(SIGNUP_METHOD_TEXT[provider]) });
        // 제공자 쪽 연결까지 끊는 것은 카카오뿐이다
        if (provider !== 'KAKAO' || failedUnlinkProviderList.includes(provider)) {
          showNextToast({ message: toProviderUnlinkMessage(provider) });
        }
      },
      onError: (error) => {
        // 다시 받은 목록이 안내 상자와 비활성 버튼으로 이유를 보인다
        if (!isLastLoginMethodUnlinkNotAllowedError(error)) handleRequestError(error);
      },
      onSettled: loginMethodRequest.finish,
    });
  };

  const handleLogout = (event: MouseEvent<HTMLButtonElement>) => {
    if (!logoutRequest.start()) return;
    rememberLogoutButton(event);
    logoutMutation.mutate(undefined, {
      onSuccess: () => endSession(ROUTES.HOME),
      onError: handleRequestError,
      onSettled: logoutRequest.finish,
    });
  };

  return (
    <AccountView
      contentRef={contentRef}
      isAccountPending={account === undefined && !isAccountFailed}
      isAccountFailed={isAccountFailed}
      isLoggingOut={logoutMutation.isPending}
      onAccountRetry={() => void refetchAccount()}
      onLogoutClick={handleLogout}
    >
      {account !== undefined && (
        <>
          <ProfileSection
            accountId={accountId}
            account={account}
            imageChangeButtonRef={imageChangeButtonRef}
            isImagePending={isProfileImagePending}
            nicknameInputRef={nicknameInputRef}
            nickname={nickname}
            isNicknameInvalid={isNicknameInvalid}
            isNicknameSaving={updateNicknameMutation.isPending}
            onImageButtonClick={rememberImageButton}
            onImageSelect={(file) => void handleProfileImageSelect(file)}
            onImageDelete={handleProfileImageDelete}
            onNicknameChange={handleNicknameChange}
            onNicknameSave={handleNicknameSave}
          />
          <EmailNotificationSection
            isAgreed={account.emailNotificationAgreed}
            switchList={[newMeetingSwitch, rsvpReminderSwitch, recordCommentSwitch]}
          />
          <LoginMethodSection
            loginMethodList={account.loginMethodList}
            pendingProvider={pendingProvider}
            onSocialLink={handleSocialLink}
            onSocialUnlink={handleSocialUnlink}
          />
        </>
      )}
    </AccountView>
  );
}
