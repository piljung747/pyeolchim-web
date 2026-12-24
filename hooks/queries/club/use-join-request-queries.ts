import { queryOptions, useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';

import {
  approveJoinRequest,
  cancelMyJoinRequest,
  getJoinRequests,
  getMyJoinRequests,
  isClubMemberCountExceededError,
  isJoinRequestAlreadyApprovedError,
  isJoinRequestAlreadyExistsError,
  isJoinRequestNotFoundError,
  isJoinRequestRegisterRejectedError,
  isMyMemberRoleChangedError,
  isRecruitClosedError,
  registerJoinRequest,
  registerJoinRequestByInviteLink,
  rejectJoinRequest,
  type JoinRequestRegisterRequest,
} from '@/services/club';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { getMyMemberRoleQueryKeyList, useInvalidateQueryKeyList } from './use-club-member-queries';
import { cancelPreviousFetches } from './use-club-queries';

// 모임원이 아니거나(200014) 관리자가 아니면(900005) 다시 물어도 같다
export const joinRequestsQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.joinRequests(clubId),
    queryFn: () => getJoinRequests(clubId),
    retry: false,
  });

export const myJoinRequestsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.club.myJoinRequests(),
    queryFn: getMyJoinRequests,
  });

// 관리자만 부를 수 있어서 화면이 enabled 를 준다. enabled 는 받아 둔 캐시를 지우지 않으므로 렌더 게이트를 함께 건다
export const useJoinRequests = (clubId: number, options: { enabled?: boolean } = {}) => {
  const enabled = options.enabled ?? true;
  const query = useQuery({ ...joinRequestsQueryOptions(clubId), enabled });
  return { ...query, data: enabled ? query.data : undefined };
};

export const useMyJoinRequests = () => useQuery(myJoinRequestsQueryOptions());

// 신청·취소는 보는 사람의 참여 가능 상태와 신청 목록을 바꾼다. 소개·초대 조회는 모임마다 키가 갈리므로 뿌리로 무효화한다
const useInvalidateAfterJoinRequestChange = () => {
  const queryClient = useQueryClient();
  return (clubId: number | null) => {
    const clubKeyList: QueryKey[] =
      clubId === null ? [] : [queryKeys.club.introduction(clubId), queryKeys.club.publicIntroduction(clubId)];
    cancelPreviousFetches(queryClient, [
      ...clubKeyList,
      queryKeys.club.myJoinRequests(),
      queryKeys.club.recommendedClubs(),
    ]);
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.club.introductionRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.publicIntroductionRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.inviteRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.myJoinRequests() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.recommendedClubs() }),
    ]);
  };
};

// 정원 참·이미 신청함·거부 묶음은 다시 받은 참여 가능 상태가 이유를 보이므로 실패여도 다시 받는다
const isJoinRequestStateChangedError = (error: unknown): boolean =>
  isClubMemberCountExceededError(error) ||
  isJoinRequestAlreadyExistsError(error) ||
  isJoinRequestRegisterRejectedError(error);

const useJoinRequestRegisterMutation = (
  mutationFn: (body: JoinRequestRegisterRequest) => Promise<void>,
  clubId: number | null
) => {
  const queryClient = useQueryClient();
  const invalidateAfterJoinRequestChange = useInvalidateAfterJoinRequestChange();
  return useMutation({
    mutationFn,
    // 신청한 사람도 모임 관리자이면 같은 알림을 받을 수 있다
    onSuccess: () =>
      Promise.all([
        invalidateAfterJoinRequestChange(clubId),
        queryClient.invalidateQueries({ queryKey: queryKeys.notification.unreadCount() }),
      ]),
    onError: (error) => {
      if (isJoinRequestStateChangedError(error)) return invalidateAfterJoinRequestChange(clubId);
    },
  });
};

export const useRegisterJoinRequest = (clubId: number) =>
  useJoinRequestRegisterMutation((body) => registerJoinRequest(clubId, body), clubId);

export const useRegisterJoinRequestByInviteLink = (inviteLinkToken: string) =>
  useJoinRequestRegisterMutation((body) => registerJoinRequestByInviteLink(inviteLinkToken, body), null);

// 내 모임의 신청 중 카드는 카드마다 모임이 달라서 모임 ID 를 변수로 받는다
export const useCancelMyJoinRequest = () => {
  const queryClient = useQueryClient();
  const invalidateAfterJoinRequestChange = useInvalidateAfterJoinRequestChange();
  return useMutation({
    mutationFn: cancelMyJoinRequest,
    onSuccess: (_data, clubId) => invalidateAfterJoinRequestChange(clubId),
    // 그새 승인돼 모임원이 됐으므로 신청 상태와 함께 내 모임 목록도 다시 받는다
    onError: (error, clubId) => {
      if (!isJoinRequestAlreadyApprovedError(error)) return;
      return Promise.all([
        invalidateAfterJoinRequestChange(clubId),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.myClubs() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.myParticipation() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.myMeetings() }),
      ]);
    },
  });
};

// 정원 참·시작한 한 번 모임·이미 처리된 신청은 다시 받은 목록이 [승인] 비활성이나 빠진 행으로 보인다
const isJoinRequestListStaleError = (error: unknown): boolean =>
  isClubMemberCountExceededError(error) || isRecruitClosedError(error) || isJoinRequestNotFoundError(error);

export const useApproveJoinRequest = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: (joinRequestId: number) => approveJoinRequest(clubId, joinRequestId),
    onSuccess: () => {
      cancelPreviousFetches(queryClient, [
        queryKeys.club.joinRequests(clubId),
        queryKeys.club.clubMembers(clubId),
        queryKeys.club.myClubs(),
        queryKeys.club.clubHome(clubId),
        queryKeys.club.myMeetings(),
      ]);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.club.joinRequests(clubId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.myClubs() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.clubMembers(clubId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.byId(clubId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.clubHome(clubId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notification.unreadCount() }),
        // 한 번 모임은 승인과 함께 남은 회차의 참석 응답이 들어가 회차 목록·상세·다가오는 회차의 참석 수가 바뀐다
        queryClient.invalidateQueries({ queryKey: queryKeys.club.meetingsRoot(clubId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.meetingRoot() }),
        // 나갔던 발제자가 다시 들어오면 발제를 쓸 수 있는 사람이 바뀐다
        queryClient.invalidateQueries({ queryKey: queryKeys.record.listRoot(clubId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.record.meetingNoteRoot(clubId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.myMeetings() }),
        // 투표의 모임원 수가 는다. 사진첩은 모임원이 바뀌는 자리마다 투표와 함께 다시 받는다
        invalidateQueryKeyList([queryKeys.vote.clubRoot(clubId), queryKeys.photo.clubRoot(clubId)]),
      ]);
    },
    onError: (error) => {
      if (isJoinRequestListStaleError(error)) {
        return queryClient.invalidateQueries({ queryKey: queryKeys.club.joinRequests(clubId) });
      }
      if (isMyMemberRoleChangedError(error)) return invalidateQueryKeyList(getMyMemberRoleQueryKeyList(clubId));
    },
  });
};

export const useRejectJoinRequest = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: (joinRequestId: number) => rejectJoinRequest(clubId, joinRequestId),
    onSuccess: () => {
      cancelPreviousFetches(queryClient, [queryKeys.club.joinRequests(clubId), queryKeys.club.myClubs()]);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.club.joinRequests(clubId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.myClubs() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.notification.unreadCount() }),
      ]);
    },
    onError: (error) => {
      if (isJoinRequestNotFoundError(error)) {
        return queryClient.invalidateQueries({ queryKey: queryKeys.club.joinRequests(clubId) });
      }
      if (isMyMemberRoleChangedError(error)) return invalidateQueryKeyList(getMyMemberRoleQueryKeyList(clubId));
    },
  });
};
