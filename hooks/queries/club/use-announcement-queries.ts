import {
  infiniteQueryOptions,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
  type MutationKey,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';

import {
  deleteAnnouncement,
  getAnnouncements,
  isAnnouncementNotFoundError,
  isClubClosedError,
  isMyMemberRoleChangedError,
  registerAnnouncement,
  updateAnnouncement,
  type AnnouncementListResponse,
  type AnnouncementRegisterRequest,
  type AnnouncementUpdateRequest,
} from '@/services/club';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { useInvalidateQueryKeyList } from './use-club-member-queries';

// 쪽을 이어 받는 사이에 고정이 바뀌면 고정 공지가 뒤쪽 목록에도 들어 있을 수 있어서 뺀다
const selectAnnouncements = ({ pages }: InfiniteData<AnnouncementListResponse>) => {
  const { pinnedAnnouncement, announcementRegisterable } = pages[0];
  return {
    pinnedAnnouncement,
    announcementRegisterable,
    announcementList: pages
      .flatMap(({ announcementList }) => announcementList)
      .filter(({ announcementId }) => announcementId !== pinnedAnnouncement?.announcementId),
  };
};

// 모임원이 아니면(200014) 다시 물어도 같다
export const announcementsQueryOptions = (clubId: number) =>
  infiniteQueryOptions({
    queryKey: queryKeys.club.announcements(clubId),
    queryFn: ({ pageParam }: { pageParam: number | undefined }) => getAnnouncements(clubId, pageParam),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.announcementList.at(-1)?.announcementId : undefined),
    retry: false,
  });

// 모임 홈의 고정 공지 카드로 들어오면 받아 둔 목록에는 그 공지가 아직 없을 수 있다
export const useAnnouncements = (clubId: number) =>
  useInfiniteQuery({
    ...announcementsQueryOptions(clubId),
    select: selectAnnouncements,
    refetchOnMount: 'always',
  });

// 결과를 모르는 변경이 남긴 낡음 표시다. 조회 결과에는 이 값이 없어 부르는 때의 캐시에서 읽는다
export const useIsAnnouncementsInvalidated = (clubId: number) => {
  const queryClient = useQueryClient();
  return (): boolean => queryClient.getQueryState(queryKeys.club.announcements(clubId))?.isInvalidated ?? false;
};

export const waitForMutation = (queryClient: QueryClient, mutationKey: MutationKey): Promise<void> =>
  new Promise((resolve) => {
    const isMutating = (): boolean => queryClient.isMutating({ mutationKey }) > 0;
    if (!isMutating()) return resolve();
    const unsubscribe = queryClient.getMutationCache().subscribe((event) => {
      // 끝나기 전에 빠지는 것은 다른 탭에서 계정이 바뀐 때뿐이다. 이어 가면 앞 화면의 다음 요청이 새 계정으로 나간다
      if (event.type === 'removed' && event.mutation.state.status === 'pending') return unsubscribe();
      if (isMutating()) return;
      unsubscribe();
      resolve();
    });
  });

// 저장 중에 떠났다 돌아온 화면은 앞 화면의 변경을 모르므로, 진행 중인 변경을 캐시에서 찾는다
export const useAnnouncementChange = (clubId: number) => {
  const queryClient = useQueryClient();
  const mutationKey = queryKeys.club.announcements(clubId);
  const isAnnouncementChanging = (): boolean => queryClient.isMutating({ mutationKey }) > 0;
  const waitForAnnouncementChange = (): Promise<void> => waitForMutation(queryClient, mutationKey);
  return { isAnnouncementChanging, waitForAnnouncementChange };
};

const getAnnouncementChangeQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.announcements(clubId),
  queryKeys.club.clubHome(clubId),
];

// 기다리면 다시 받기가 끝날 때까지 실패 토스트가 늦어지므로 시작만 한다
const useRefetchOnAnnouncementRejected = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const changedQueryKeyList = getAnnouncementChangeQueryKeyList(clubId);
  return (error: unknown): void => {
    if (isClubClosedError(error) || isMyMemberRoleChangedError(error)) {
      return void invalidateQueryKeyList([
        queryKeys.club.byId(clubId),
        queryKeys.vote.clubRoot(clubId),
        queryKeys.photo.clubRoot(clubId),
        queryKeys.chat.clubRoot(clubId),
        queryKeys.chat.unreadCounts(),
        ...changedQueryKeyList,
      ]);
    }
    if (isAnnouncementNotFoundError(error)) return void invalidateQueryKeyList(changedQueryKeyList);
    // 남은 실패에는 저장됐는지 모르는 요청도 있다. 바로 다시 받으면 쓰던 상자의 자리가 바뀔 수 있어 낡음 표시만 한다.
    // 이미 돌던 조회는 바꾸기 전의 목록을 받아 와 그 표시를 지울 수 있어 먼저 끊는다
    void queryClient.cancelQueries({ queryKey: queryKeys.club.announcements(clubId) });
    for (const queryKey of changedQueryKeyList) {
      void queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
    }
  };
};

// 상자를 닫을 때 새 줄이 이미 있어야 초점을 옮길 수 있으므로 공지 목록을 다시 받을 때까지 기다린다
const useInvalidateAfterAnnouncementChange = (clubId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return ({ isPinned }: { isPinned: boolean }) =>
    invalidateQueryKeyList(
      [
        ...getAnnouncementChangeQueryKeyList(clubId),
        // 고정 알림은 고정한 본인에게도 온다
        ...(isPinned ? [queryKeys.notification.unreadCount(), queryKeys.notification.list()] : []),
      ],
      [queryKeys.club.announcements(clubId)]
    );
};

export const useRegisterAnnouncement = (clubId: number) => {
  const invalidateAfterAnnouncementChange = useInvalidateAfterAnnouncementChange(clubId);
  return useMutation({
    mutationKey: queryKeys.club.announcements(clubId),
    mutationFn: (body: AnnouncementRegisterRequest) => registerAnnouncement(clubId, body),
    onSuccess: (_data, { pinned }) => invalidateAfterAnnouncementChange({ isPinned: pinned }),
    onError: useRefetchOnAnnouncementRejected(clubId),
  });
};

export const useUpdateAnnouncement = (clubId: number) => {
  const invalidateAfterAnnouncementChange = useInvalidateAfterAnnouncementChange(clubId);
  return useMutation({
    mutationKey: queryKeys.club.announcements(clubId),
    mutationFn: ({ announcementId, ...body }: AnnouncementUpdateRequest & { announcementId: number }) =>
      updateAnnouncement(clubId, announcementId, body),
    onSuccess: (_data, { pinned }) => invalidateAfterAnnouncementChange({ isPinned: pinned }),
    onError: useRefetchOnAnnouncementRejected(clubId),
  });
};

// 이미 지워진 공지를 지우면 200053 으로 돌아온다. 지워진 것은 같으므로 성공으로 본다
const deleteAnnouncementOnce = async (clubId: number, announcementId: number): Promise<void> => {
  try {
    await deleteAnnouncement(clubId, announcementId);
  } catch (error) {
    if (!isAnnouncementNotFoundError(error)) throw error;
  }
};

export const useDeleteAnnouncement = (clubId: number) => {
  const invalidateAfterAnnouncementChange = useInvalidateAfterAnnouncementChange(clubId);
  return useMutation({
    mutationKey: queryKeys.club.announcements(clubId),
    mutationFn: (announcementId: number) => deleteAnnouncementOnce(clubId, announcementId),
    onSuccess: () => invalidateAfterAnnouncementChange({ isPinned: false }),
    onError: useRefetchOnAnnouncementRejected(clubId),
  });
};
