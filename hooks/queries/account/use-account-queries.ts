import {
  queryOptions,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { cancelPreviousFetches } from '@/hooks/queries/club/use-club-queries';
import { sessionQueryOptions } from '@/hooks/queries/session/use-session-queries';
import {
  deleteProfileImage,
  getAccountWithdrawalResult,
  getMyAccount,
  updateEmailNotification,
  updateNickname,
  updateProfileImage,
  withdrawAccount,
  type AccountResponse,
  type EmailNotificationType,
} from '@/services/account';
import { getSessionChangeCount, isLeaderWithdrawalNotAllowedError } from '@/services/auth';
import {
  ALLOWED_PROFILE_IMAGE_EXTENSION_LIST,
  ALLOWED_PROFILE_IMAGE_TYPE_LIST,
  MAX_PROFILE_IMAGE_LONG_SIDE_PX,
  MAX_UPLOAD_SIZE_BYTES,
  uploadFile,
} from '@/services/file';
import type { SessionResponse } from '@/services/session';
import { isAllowedImageFile } from '@/shared/lib/image/is-allowed-image-file';
import { toCenteredSquareJpeg } from '@/shared/lib/image/to-centered-square-jpeg';
import { queryKeys } from '@/shared/lib/query-key-factory';

const EMAIL_NOTIFICATION_FIELD = {
  NEW_MEETING: 'newMeetingEmailEnabled',
  RSVP_REMINDER: 'rsvpReminderEmailEnabled',
  RECORD_COMMENT: 'recordCommentEmailEnabled',
} as const satisfies Record<EmailNotificationType, keyof AccountResponse>;

export const myAccountQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.account.me(),
    queryFn: getMyAccount,
  });

export const useMyAccount = (options: { refetchOnMount?: 'always' } = {}) =>
  useQuery({ ...myAccountQueryOptions(), refetchOnMount: options.refetchOnMount });

// 다시 받지 못해도 저장한 값이 화면과 헤더에 보이게 다시 받기 전에 채운다. 보낸 뒤 로그인이나 로그아웃이 있었으면 앞 계정의 값이라 채우지 않는다
export const updateMyAccountInCache = (
  queryClient: QueryClient,
  sentSessionChangeCount: number,
  toAccount: (account: AccountResponse) => AccountResponse,
  toSession?: (session: SessionResponse) => SessionResponse
): void => {
  if (getSessionChangeCount() !== sentSessionChangeCount) return;
  const { queryKey: accountKey } = myAccountQueryOptions();
  const { queryKey: sessionKey } = sessionQueryOptions();
  // 끊은 첫 조회는 다시 받아야 끝나므로, 부른 곳이 다시 받는 키만 끊는다
  cancelPreviousFetches(queryClient, toSession ? [accountKey, sessionKey] : [accountKey]);
  queryClient.setQueryData(accountKey, (account) => account && toAccount(account));
  if (toSession) queryClient.setQueryData(sessionKey, (session) => session && toSession(session));
};

const updateMyProfileInCache = (
  queryClient: QueryClient,
  sentSessionChangeCount: number,
  profile: Partial<Pick<AccountResponse, 'nickname' | 'profileFileId'>>
): void =>
  updateMyAccountInCache(
    queryClient,
    sentSessionChangeCount,
    (account) => ({ ...account, ...profile }),
    (session) => ({ ...session, ...profile })
  );

// 닉네임은 모임 · 기록 · 채팅의 응답에도 들어 있어 어느 캐시가 낡았는지 고를 수 없다
export const useUpdateNickname = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateNickname,
    onMutate: getSessionChangeCount,
    onSuccess: (_data, { nickname }, sentSessionChangeCount) => {
      updateMyProfileInCache(queryClient, sentSessionChangeCount, { nickname });
      return queryClient.invalidateQueries();
    },
  });
};

const uploadProfileImage = async (file: File): Promise<string> => {
  const openedSessionChangeCount = getSessionChangeCount();
  const isAllowed = isAllowedImageFile(file, {
    maxSizeBytes: MAX_UPLOAD_SIZE_BYTES,
    typeList: ALLOWED_PROFILE_IMAGE_TYPE_LIST,
    extensionList: ALLOWED_PROFILE_IMAGE_EXTENSION_LIST,
  });
  if (!isAllowed) throw new Error('프로필 사진으로 받지 않는 파일이다');
  const jpeg = await toCenteredSquareJpeg(file, MAX_PROFILE_IMAGE_LONG_SIDE_PX);
  return uploadFile({ file: jpeg, filename: file.name, filePurpose: 'PROFILE_IMAGE', openedSessionChangeCount });
};

const useInvalidateAfterProfileImageChange = () => {
  const queryClient = useQueryClient();
  return (profileFileId: string | null, sentSessionChangeCount: number) => {
    updateMyProfileInCache(queryClient, sentSessionChangeCount, { profileFileId });
    void queryClient.invalidateQueries({ queryKey: queryKeys.account.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.session.all });
  };
};

export const useUpdateProfileImage = () => {
  const invalidateAfterProfileImageChange = useInvalidateAfterProfileImageChange();
  return useMutation({
    mutationKey: queryKeys.account.profileImage(),
    mutationFn: async (file: File) => {
      const fileId = await uploadProfileImage(file);
      await updateProfileImage({ fileId });
      return fileId;
    },
    networkMode: 'always',
    onMutate: getSessionChangeCount,
    onSuccess: (fileId, _file, sentSessionChangeCount) =>
      invalidateAfterProfileImageChange(fileId, sentSessionChangeCount),
  });
};

export const useDeleteProfileImage = () => {
  const invalidateAfterProfileImageChange = useInvalidateAfterProfileImageChange();
  return useMutation({
    mutationKey: queryKeys.account.profileImage(),
    mutationFn: deleteProfileImage,
    onMutate: getSessionChangeCount,
    onSuccess: (_data, _variables, sentSessionChangeCount) =>
      invalidateAfterProfileImageChange(null, sentSessionChangeCount),
  });
};

// 화면을 떠났다 돌아오면 앞의 화면이 시작한 변경이 컴포넌트 상태에 남지 않는다
export const useIsProfileImageChanging = (): boolean =>
  useIsMutating({ mutationKey: queryKeys.account.profileImage() }) > 0;

export const useUpdateEmailNotification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateEmailNotification,
    onMutate: getSessionChangeCount,
    onSuccess: (_data, { emailNotificationType, enabled }, sentSessionChangeCount) => {
      updateMyAccountInCache(queryClient, sentSessionChangeCount, (account) => ({
        ...account,
        [EMAIL_NOTIFICATION_FIELD[emailNotificationType]]: enabled,
        emailNotificationAgreed: account.emailNotificationAgreed || enabled,
      }));
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.all });
    },
  });
};

// 성공해도 여기서 캐시를 지우지 않는다. 세션 종료 절차가 보이지 않는 조회를, 다음 로그인이 나머지를 지운다
export const useWithdrawAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: withdrawAccount,
    onError: (error) =>
      isLeaderWithdrawalNotAllowedError(error)
        ? queryClient.invalidateQueries({ queryKey: queryKeys.club.myClubs() })
        : undefined,
  });
};

export const useGetAccountWithdrawalResult = () => useMutation({ mutationFn: getAccountWithdrawalResult });
