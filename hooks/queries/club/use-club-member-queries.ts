import { hashKey, queryOptions, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';

import {
  getClubMembers,
  getRemovedMembers,
  isClubClosedError,
  isClubMemberAlreadyLeftError,
  isClubMemberNotFoundError,
  isForbiddenError,
  isLeaderTransferred,
  isMyMemberRoleChangedError,
  isRemovedMemberAlreadyReleasedError,
  isUnknownResultError,
  releaseRemovedMember,
  removeClubMember,
  transferLeader,
  updateClubMemberRole,
  type ClubMemberRoleUpdateRequest,
} from '@/services/club';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { cancelPreviousFetches } from './use-club-queries';

// 모임원이 아니면(200014) 다시 물어도 같다
export const clubMembersQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.clubMembers(clubId),
    queryFn: () => getClubMembers(clubId),
    retry: false,
  });

// 모임원이 아니거나(200014) 관리자가 아니면(900005) 다시 물어도 같다
export const removedMembersQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.removedMembers(clubId),
    queryFn: () => getRemovedMembers(clubId),
    retry: false,
  });

export const useClubMembers = (clubId: number) => useQuery(clubMembersQueryOptions(clubId));

// 관리자만 부를 수 있어서 화면이 enabled 를 준다. enabled 는 받아 둔 캐시를 지우지 않으므로 렌더 게이트를 함께 건다
export const useRemovedMembers = (clubId: number, options: { enabled?: boolean } = {}) => {
  const enabled = options.enabled ?? true;
  const query = useQuery({ ...removedMembersQueryOptions(clubId), enabled });
  return { ...query, data: enabled ? query.data : undefined };
};

const getClubMemberRoleUpdateQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.clubMembers(clubId),
  queryKeys.club.clubHome(clubId),
  queryKeys.club.meetingRoot(),
];

const getLeaderTransferQueryKeyList = (clubId: number): QueryKey[] => [
  ...getClubMemberRoleUpdateQueryKeyList(clubId),
  queryKeys.club.byId(clubId),
  queryKeys.club.myClubs(),
  queryKeys.club.publicInviteRoot(),
  queryKeys.club.inviteRoot(),
  queryKeys.club.publicIntroduction(clubId),
  queryKeys.club.introduction(clubId),
  // 발제자가 모임원이 아니면 모임 관리자가 발제를 쓰므로 역할과 모임원이 바뀌면 쓸 수 있는 종류도 바뀐다
  queryKeys.record.listRoot(clubId),
  queryKeys.record.meetingNoteRoot(clubId),
  queryKeys.club.announcements(clubId),
  queryKeys.vote.clubRoot(clubId),
  queryKeys.photo.clubRoot(clubId),
  queryKeys.chat.clubRoot(clubId),
  queryKeys.chat.unreadCounts(),
];

const getClubMemberRemoveQueryKeyList = (clubId: number): QueryKey[] => [
  ...getLeaderTransferQueryKeyList(clubId),
  queryKeys.club.removedMembers(clubId),
  queryKeys.club.meetingsRoot(clubId),
  queryKeys.club.myMeetings(),
  queryKeys.club.meetingForm(clubId),
  queryKeys.club.joinRequests(clubId),
  queryKeys.notification.unreadCount(),
];

export const getMyMemberRoleQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.byId(clubId),
  queryKeys.club.clubMembers(clubId),
  queryKeys.club.announcements(clubId),
  queryKeys.vote.clubRoot(clubId),
  queryKeys.photo.clubRoot(clubId),
  queryKeys.chat.clubRoot(clubId),
  queryKeys.chat.unreadCounts(),
];

const getClubClosedQueryKeyList = (clubId: number): QueryKey[] => [
  ...getMyMemberRoleQueryKeyList(clubId),
  queryKeys.club.removedMembers(clubId),
];

export const useInvalidateQueryKeyList = () => {
  const queryClient = useQueryClient();
  // 변경이 끝나야 알럿이 닫히므로, 화면이 바로 보여야 하는 조회만 기다리고 나머지는 다시 받기를 시작만 한다
  return async (queryKeyList: readonly QueryKey[], awaitedQueryKeyList = queryKeyList): Promise<void> => {
    // cancelPreviousFetches 는 키가 똑같은 조회만 끊으므로 뿌리 키는 캐시에 있는 실제 키로 펼쳐 넘긴다
    const cachedQueryKeyList = queryKeyList.flatMap((queryKey) =>
      queryClient
        .getQueryCache()
        .findAll({ queryKey })
        .map((query) => query.queryKey)
    );
    cancelPreviousFetches(queryClient, cachedQueryKeyList);
    const awaitedQueryHashList = awaitedQueryKeyList.map((queryKey) => hashKey(queryKey));
    await Promise.all(
      queryKeyList.map((queryKey) => {
        const invalidation = queryClient.invalidateQueries({ queryKey });
        return awaitedQueryHashList.includes(hashKey(queryKey)) ? invalidation : undefined;
      })
    );
  };
};

export const useUpdateClubMemberRole = (clubId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: ({ accountId, ...body }: ClubMemberRoleUpdateRequest & { accountId: number }) =>
      updateClubMemberRole(clubId, accountId, body),
    onSuccess: () =>
      invalidateQueryKeyList(getClubMemberRoleUpdateQueryKeyList(clubId), [queryKeys.club.clubMembers(clubId)]),
    onError: (error) => {
      if (isClubMemberNotFoundError(error)) return invalidateQueryKeyList([queryKeys.club.clubMembers(clubId)]);
      if (isClubClosedError(error)) return invalidateQueryKeyList(getClubClosedQueryKeyList(clubId));
      if (isMyMemberRoleChangedError(error)) return invalidateQueryKeyList(getMyMemberRoleQueryKeyList(clubId));
    },
  });
};

// 이미 넘긴 뒤의 재요청도 900005 로 돌아와 대상이 모임장이 됐는지로 성공을 가리고, 진행 중이던 조회의 넘기기 전 응답을 받지 않도록 캐시를 거치지 않는다
const transferLeaderWithResultCheck = async (clubId: number, accountId: number): Promise<void> => {
  try {
    await transferLeader(clubId, accountId);
  } catch (error) {
    if (!isForbiddenError(error) && !isUnknownResultError(error)) throw error;
    const clubMembers = await getClubMembers(clubId).catch(() => null);
    if (clubMembers === null || !isLeaderTransferred(clubMembers.memberList, accountId)) throw error;
  }
};

export const useTransferLeader = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: (accountId: number) => transferLeaderWithResultCheck(clubId, accountId),
    onSuccess: () => {
      // 무효화만 하면 공유 팝업이 다시 받는 동안 옛 모임장의 이름으로 공유할 수 있어서, 새로 받은 뒤에 열리도록 자료를 지운다
      queryClient.removeQueries({ queryKey: queryKeys.club.publicInviteRoot(), type: 'inactive' });
      return invalidateQueryKeyList(getLeaderTransferQueryKeyList(clubId), [
        queryKeys.club.clubMembers(clubId),
        queryKeys.club.byId(clubId),
      ]);
    },
    onError: (error) => {
      if (isClubMemberNotFoundError(error)) return invalidateQueryKeyList([queryKeys.club.clubMembers(clubId)]);
      if (isMyMemberRoleChangedError(error)) return invalidateQueryKeyList(getMyMemberRoleQueryKeyList(clubId));
    },
  });
};

export const useRemoveClubMember = (clubId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: (accountId: number) => removeClubMember(clubId, accountId),
    onSuccess: () =>
      invalidateQueryKeyList(getClubMemberRemoveQueryKeyList(clubId), [
        queryKeys.club.clubMembers(clubId),
        queryKeys.club.removedMembers(clubId),
      ]),
    onError: (error) => {
      if (isClubMemberAlreadyLeftError(error)) return invalidateQueryKeyList([queryKeys.club.clubMembers(clubId)]);
      if (isClubClosedError(error)) return invalidateQueryKeyList(getClubClosedQueryKeyList(clubId));
      if (isMyMemberRoleChangedError(error)) return invalidateQueryKeyList(getMyMemberRoleQueryKeyList(clubId));
    },
  });
};

export const useReleaseRemovedMember = (clubId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: (removedMemberId: number) => releaseRemovedMember(clubId, removedMemberId),
    onSuccess: () => invalidateQueryKeyList([queryKeys.club.removedMembers(clubId)]),
    onError: (error) => {
      if (isRemovedMemberAlreadyReleasedError(error)) {
        return invalidateQueryKeyList([queryKeys.club.removedMembers(clubId)]);
      }
      if (isClubClosedError(error)) return invalidateQueryKeyList(getClubClosedQueryKeyList(clubId));
      if (isMyMemberRoleChangedError(error)) return invalidateQueryKeyList(getMyMemberRoleQueryKeyList(clubId));
    },
  });
};
