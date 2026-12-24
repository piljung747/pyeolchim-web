import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query';

import { isClubClosedError, isMyMemberRoleChangedError } from '@/services/club';
import {
  closeVote,
  deleteMyBallot,
  deleteVoteCandidate,
  getVote,
  getVotes,
  hasSameCandidateIdList,
  isVoteCandidateNotFoundError,
  isVoteChangedError,
  mergeBallotUpdate,
  registerVote,
  registerVoteCandidate,
  updateMyBallot,
  type BallotUpdateResponse,
  type VoteCandidateRegisterRequest,
  type VoteItemResponse,
  type VoteListResponse,
  type VoteRegisterRequest,
} from '@/services/vote';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { getMyMemberRoleQueryKeyList, useInvalidateQueryKeyList } from '../club/use-club-member-queries';

// 쪽을 이어 받는 사이에 투표가 마감되면 같은 투표가 두 쪽에 들 수 있다
const selectVotes = ({ pages }: InfiniteData<VoteListResponse>) => {
  const { openVoteList, closedVoteCount, voteRegisterAvailability } = pages[0];
  const closedVoteById = new Map<number, VoteItemResponse>();
  for (const vote of pages.flatMap(({ closedVoteList }) => closedVoteList)) {
    if (!closedVoteById.has(vote.voteId)) closedVoteById.set(vote.voteId, vote);
  }
  return { openVoteList, closedVoteList: [...closedVoteById.values()], closedVoteCount, voteRegisterAvailability };
};

// 모임원이 아니면(200014) 다시 물어도 같다
export const votesQueryOptions = (clubId: number) =>
  infiniteQueryOptions({
    queryKey: queryKeys.vote.list(clubId),
    queryFn: ({ pageParam }: { pageParam: number | undefined }) => getVotes(clubId, pageParam),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.closedVoteList.at(-1)?.voteId : undefined),
    retry: false,
  });

// 4xx(200014·200054)는 다시 물어도 같다
export const voteQueryOptions = (clubId: number, voteId: number) =>
  queryOptions({
    queryKey: queryKeys.vote.byId(clubId, voteId),
    queryFn: () => getVote(clubId, voteId),
    retry: false,
  });

// 모임 홈의 [모두 보기] 로 들어오면 받아 둔 목록에는 그 투표가 아직 없을 수 있다
export const useVotes = (clubId: number) =>
  useInfiniteQuery({ ...votesQueryOptions(clubId), select: selectVotes, refetchOnMount: 'always' });

// 조회 결과에는 낡음 표시가 없어 부르는 때의 캐시에서 읽는다
export const useIsVotesInvalidated = (clubId: number) => {
  const queryClient = useQueryClient();
  return (): boolean => queryClient.getQueryState(queryKeys.vote.list(clubId))?.isInvalidated ?? false;
};

export const useIsVoteInvalidated = (clubId: number, voteId: number) => {
  const queryClient = useQueryClient();
  return (): boolean => queryClient.getQueryState(queryKeys.vote.byId(clubId, voteId))?.isInvalidated ?? false;
};

// 부를 때마다 서버가 후보 수만큼 표지를 외부에서 찾으므로 재조회 주기를 두지 않는다
export const useVote = (clubId: number, voteId: number, options: { enabled?: boolean } = {}) => {
  const enabled = options.enabled ?? true;
  const query = useQuery({ ...voteQueryOptions(clubId, voteId), enabled });
  // enabled 는 받아 둔 캐시를 지우지 않아서 렌더 게이트를 함께 건다
  return { ...query, data: enabled ? query.data : undefined };
};

const getVoteChangeQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.vote.clubRoot(clubId),
  queryKeys.club.clubHome(clubId),
];

// 모임 조회가 바뀌면 누른 자리가 사라져 mutate 에 준 실패 콜백이 불리지 않을 수 있으므로 다시 받기를 기다리지 않는다
const useRefetchOnVoteRejected = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return (error: unknown): void => {
    if (isClubClosedError(error) || isMyMemberRoleChangedError(error)) {
      return void invalidateQueryKeyList([
        ...getMyMemberRoleQueryKeyList(clubId),
        queryKeys.club.clubHome(clubId),
      ]);
    }
    if (isVoteChangedError(error)) return void invalidateQueryKeyList(getVoteChangeQueryKeyList(clubId));
    // 이미 돌던 조회는 바꾸기 전의 값을 받아 와 낡음 표시를 지울 수 있어 먼저 끊는다
    void queryClient.cancelQueries({ queryKey: queryKeys.vote.clubRoot(clubId) });
    // 남은 실패에는 저장됐는지 모르는 요청도 있다. 언제 다시 받을지는 [다시 확인] 을 둔 화면이 정한다
    for (const queryKey of getVoteChangeQueryKeyList(clubId)) {
      void queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
    }
  };
};

// 성공하면 상세로 옮겨 가므로 다시 받기를 기다리지 않는다
export const useRegisterVote = (clubId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: (body: VoteRegisterRequest) => registerVote(clubId, body),
    onSuccess: () => {
      void invalidateQueryKeyList([
        queryKeys.vote.list(clubId),
        queryKeys.club.clubHome(clubId),
        queryKeys.notification.unreadCount(),
        queryKeys.notification.list(),
      ]);
    },
    onError: useRefetchOnVoteRejected(clubId),
  });
};

// 알럿이 닫힐 때 결과가 이미 보여야 해서 상세를 다시 받을 때까지 기다린다
export const useCloseVote = (clubId: number, voteId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: () => closeVote(clubId, voteId),
    onSuccess: () =>
      invalidateQueryKeyList(
        [
          queryKeys.vote.byId(clubId, voteId),
          queryKeys.vote.list(clubId),
          queryKeys.club.clubHome(clubId),
          queryKeys.notification.unreadCount(),
          queryKeys.notification.list(),
        ],
        [queryKeys.vote.byId(clubId, voteId)]
      ),
    onError: useRefetchOnVoteRejected(clubId),
  });
};

// 후보 줄이 바뀐 뒤에 초점을 옮길 수 있게 상세를 다시 받을 때까지 기다린다
const useInvalidateAfterCandidateChange = (clubId: number, voteId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return () =>
    invalidateQueryKeyList(
      [queryKeys.vote.byId(clubId, voteId), queryKeys.club.clubHome(clubId)],
      [queryKeys.vote.byId(clubId, voteId)]
    );
};

export const useRegisterVoteCandidate = (clubId: number, voteId: number) =>
  useMutation({
    mutationFn: (body: VoteCandidateRegisterRequest) => registerVoteCandidate(clubId, voteId, body),
    onSuccess: useInvalidateAfterCandidateChange(clubId, voteId),
    onError: useRefetchOnVoteRejected(clubId),
  });

// 이미 내려간 후보를 내리면 200055 로 돌아온다. 내려간 것은 같으므로 성공으로 본다
const deleteVoteCandidateOnce = async (clubId: number, voteId: number, candidateId: number): Promise<void> => {
  try {
    await deleteVoteCandidate(clubId, voteId, candidateId);
  } catch (error) {
    if (!isVoteCandidateNotFoundError(error)) throw error;
  }
};

export const useDeleteVoteCandidate = (clubId: number, voteId: number) =>
  useMutation({
    mutationFn: (candidateId: number) => deleteVoteCandidateOnce(clubId, voteId, candidateId),
    onSuccess: useInvalidateAfterCandidateChange(clubId, voteId),
    onError: useRefetchOnVoteRejected(clubId),
  });

const useMyBallotMutation = (
  clubId: number,
  voteId: number,
  mutationFn: (candidateId: number) => Promise<BallotUpdateResponse>
) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = voteQueryOptions(clubId, voteId);
  const mergeIntoVote = (ballotUpdate: BallotUpdateResponse) =>
    queryClient.setQueryData(queryKey, (vote) => vote && mergeBallotUpdate(vote, ballotUpdate));
  return useMutation({
    mutationFn,
    onMutate: () => queryClient.getQueryData(queryKey),
    onSuccess: async (ballotUpdate, _candidateId, requestedVote) => {
      const changedQueryKeyList = [queryKeys.vote.list(clubId), queryKeys.club.clubHome(clubId)];
      // 요청을 낸 뒤에 다시 받은 상세는 이 응답보다 새 값일 수 있어 덮지 않고 한 번 더 받는다
      if (queryClient.getQueryData(queryKey) !== requestedVote) {
        await invalidateQueryKeyList([queryKey, ...changedQueryKeyList], [queryKey]);
        if (!queryClient.getQueryState(queryKey)?.isInvalidated) return;
        // 다시 받지 못했으면 저장된 표라도 보이게 합치고, 합치면 지워지는 낡음 표시를 되돌린다
        mergeIntoVote(ballotUpdate);
        return queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
      }
      // 응답에는 표 말고 바뀐 것이 없어서, 끊은 조회와 합치면 지워지는 낡음 표시가 알리던 변화는 다시 받아야 보인다
      const voteState = queryClient.getQueryState(queryKey);
      const isVoteRefetchLost = voteState?.fetchStatus !== 'idle' || voteState.isInvalidated;
      // 돌고 있던 다시 받기가 투표하기 전의 값으로 덮지 않게 먼저 끊는다
      await queryClient.cancelQueries({ queryKey });
      const vote = mergeIntoVote(ballotUpdate);
      const isCandidateChanged = vote === undefined || !hasSameCandidateIdList(vote, ballotUpdate);
      void invalidateQueryKeyList([
        ...(isCandidateChanged || isVoteRefetchLost ? [queryKey] : []),
        ...changedQueryKeyList,
      ]);
    },
    onError: useRefetchOnVoteRejected(clubId),
  });
};

export const useUpdateMyBallot = (clubId: number, voteId: number) =>
  useMyBallotMutation(clubId, voteId, (candidateId) => updateMyBallot(clubId, voteId, candidateId));

export const useDeleteMyBallot = (clubId: number, voteId: number) =>
  useMyBallotMutation(clubId, voteId, (candidateId) => deleteMyBallot(clubId, voteId, candidateId));
