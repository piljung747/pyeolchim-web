import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';

import { isUnauthorizedError } from '@/services/auth';
import {
  closeClub,
  deleteClub,
  deleteRegularSchedule,
  getClubSetting,
  isBadRequestError,
  isClubClosedError,
  isClubMemberAlreadyLeftError,
  isClubMemberCountExceededError,
  isClubMemberRequiredError,
  isForbiddenError,
  isLeaderLeaveNotAllowedError,
  isMaxMemberCountBelowOccupiedCountError,
  isMeetingNotEndedError,
  isRecruitClosedError,
  isSameRegularScheduleRule,
  leaveMyClub,
  reissueInviteLink,
  updateBasicInfo,
  updateChatEnabled,
  updateCoverImage,
  updateJoinSetting,
  updateOpenChatUri,
  updateRecruit,
  updateRegularSchedule,
  updateRepresentativeImage,
  updateVisibility,
  type BasicInfoUpdateRequest,
  type ChatEnabledUpdateRequest,
  type ClubImageUpdateRequest,
  type ClubResponse,
  type ClubSettingResponse,
  type JoinSettingUpdateRequest,
  type OpenChatUriUpdateRequest,
  type RecruitUpdateRequest,
  type RegularScheduleRequest,
  type VisibilityUpdateRequest,
} from '@/services/club';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { useRemoveMyRecordQueriesOnMyRecordChange } from '../record/use-my-record-queries';
import { useInvalidateQueryKeyList } from './use-club-member-queries';
import { clubQueryOptions, inviteLinkQueryOptions } from './use-club-queries';

// 정원 하한과 신청 수는 다른 사람의 동작으로도 바뀌므로 화면을 열 때마다 다시 받는다. 4xx(200014·900005)는 다시 물어도 같다
export const clubSettingQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.clubSetting(clubId),
    queryFn: () => getClubSetting(clubId),
    staleTime: 0,
    retry: false,
  });

// 관리자만 부를 수 있어서 화면이 enabled 를 준다. enabled 는 받아 둔 캐시를 지우지 않으므로 렌더 게이트를 함께 건다
export const useClubSetting = (clubId: number, options: { enabled?: boolean } = {}) => {
  const enabled = options.enabled ?? true;
  const query = useQuery({ ...clubSettingQueryOptions(clubId), enabled });
  return { ...query, data: enabled ? query.data : undefined };
};

const getClubSearchQueryKeyList = (): QueryKey[] => [
  queryKeys.club.publicSearchRoot(),
  queryKeys.club.searchRoot(),
];

const getClubIntroductionQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.publicIntroduction(clubId),
  queryKeys.club.introduction(clubId),
];

const getClubInviteQueryKeyList = (): QueryKey[] => [queryKeys.club.publicInviteRoot(), queryKeys.club.inviteRoot()];

const getPublicClubInfoQueryKeyList = (clubId: number): QueryKey[] => [
  ...getClubSearchQueryKeyList(),
  queryKeys.club.recommendedClubs(),
  ...getClubIntroductionQueryKeyList(clubId),
  ...getClubInviteQueryKeyList(),
];

const getBasicInfoUpdateQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.clubSetting(clubId),
  queryKeys.club.byId(clubId),
  queryKeys.club.myClubs(),
  ...getPublicClubInfoQueryKeyList(clubId),
  queryKeys.club.clubMembers(clubId),
  queryKeys.club.meetingForm(clubId),
  queryKeys.club.meetingsRoot(clubId),
  queryKeys.club.meetingRoot(),
  queryKeys.club.myMeetings(),
  queryKeys.club.clubHome(clubId),
  queryKeys.notification.unreadCount(),
];

const getVisibilityUpdateQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.clubSetting(clubId),
  queryKeys.club.byId(clubId),
  queryKeys.club.myClubs(),
  queryKeys.club.joinRequests(clubId),
  ...getPublicClubInfoQueryKeyList(clubId),
];

const getRecruitUpdateQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.clubSetting(clubId),
  ...getPublicClubInfoQueryKeyList(clubId),
];

// 정기 일정을 바꾸거나 끝내면, 또 모임을 끝내면 서버가 준비 중 회차를 함께 고치거나 지운다
const getPreparingMeetingQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.meetingsRoot(clubId),
  queryKeys.club.meetingRoot(),
  queryKeys.club.clubHome(clubId),
  queryKeys.club.myMeetings(),
];

export const getRegularScheduleUpdateQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.clubSetting(clubId),
  queryKeys.club.byId(clubId),
  queryKeys.club.myClubs(),
  queryKeys.club.meetingForm(clubId),
  ...getClubSearchQueryKeyList(),
  ...getClubIntroductionQueryKeyList(clubId),
  ...getClubInviteQueryKeyList(),
];

const getClubImageUpdateQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.byId(clubId),
  queryKeys.club.myClubs(),
  ...getPublicClubInfoQueryKeyList(clubId),
  queryKeys.notification.list(),
];

const getClubCloseQueryKeyList = (clubId: number): QueryKey[] => [
  ...getVisibilityUpdateQueryKeyList(clubId),
  ...getPreparingMeetingQueryKeyList(clubId),
  queryKeys.club.myParticipation(),
  queryKeys.club.meetingForm(clubId),
  queryKeys.record.clubRoot(clubId),
  queryKeys.club.announcements(clubId),
  queryKeys.club.bookshelfRoot(clubId),
  queryKeys.vote.clubRoot(clubId),
  queryKeys.photo.clubRoot(clubId),
  queryKeys.chat.clubRoot(clubId),
  queryKeys.chat.unreadCounts(),
  queryKeys.notification.all,
];

const getAfterClubLeaveQueryKeyList = (): QueryKey[] => [
  queryKeys.club.myClubs(),
  queryKeys.club.myParticipation(),
  queryKeys.club.myMeetings(),
  queryKeys.club.myJoinRequests(),
  ...getClubSearchQueryKeyList(),
  queryKeys.club.recommendedClubs(),
  queryKeys.chat.unreadCounts(),
  queryKeys.notification.all,
  queryKeys.record.myRoot(),
];

// 초대 정보와 회차 상세는 모임만으로 키를 고를 수 없어 뿌리로 지운다. 다른 모임의 것은 다음에 열 때 다시 받는다
const getClubQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.club.byId(clubId),
  queryKeys.club.clubSetting(clubId),
  queryKeys.club.clubHome(clubId),
  queryKeys.club.clubMembers(clubId),
  queryKeys.club.removedMembers(clubId),
  queryKeys.club.joinRequests(clubId),
  queryKeys.club.inviteLink(clubId),
  queryKeys.club.inviteCodes(clubId),
  queryKeys.club.meetingForm(clubId),
  queryKeys.club.meetingsRoot(clubId),
  queryKeys.club.meetingRoot(),
  queryKeys.record.clubRoot(clubId),
  queryKeys.club.announcements(clubId),
  queryKeys.club.bookshelfRoot(clubId),
  queryKeys.vote.clubRoot(clubId),
  queryKeys.photo.clubRoot(clubId),
  queryKeys.chat.clubRoot(clubId),
  ...getClubIntroductionQueryKeyList(clubId),
  ...getClubInviteQueryKeyList(),
];

// 화면이 보고 있는 조회를 지우면 다음 렌더가 다시 불러 모임원 전용 화면이 잠깐 보인다. 보던 조회는 화면을 떠나 관찰이 끝날 때 지운다
export const removeQueriesOnScreenLeave = (queryClient: QueryClient, queryKeyList: readonly QueryKey[]): void => {
  const queryCache = queryClient.getQueryCache();
  const removeInactiveQueries = (): boolean => {
    for (const queryKey of queryKeyList) queryClient.removeQueries({ queryKey, type: 'inactive' });
    return queryKeyList.every((queryKey) => queryCache.findAll({ queryKey, type: 'active' }).length === 0);
  };
  if (removeInactiveQueries()) return;
  const unsubscribe = queryCache.subscribe(({ type }) => {
    if (type === 'observerRemoved' && removeInactiveQueries()) unsubscribe();
  });
};

// 모임 조회가 바뀌면 누른 자리가 사라져 mutate 에 준 실패 콜백이 불리지 않을 수 있으므로, 다시 받기를 기다리지 않는다
const useRefetchOnClubSettingFailed = (clubId: number, unknownResultQueryKeyList: readonly QueryKey[] = []) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return (error: unknown): void => {
    if (isUnauthorizedError(error) || isBadRequestError(error)) return;
    if (isClubMemberRequiredError(error)) return void invalidateQueryKeyList([queryKeys.club.byId(clubId)]);
    if (isForbiddenError(error) || isClubClosedError(error)) {
      return void invalidateQueryKeyList([
        queryKeys.club.byId(clubId),
        queryKeys.club.clubSetting(clubId),
        queryKeys.club.announcements(clubId),
        queryKeys.vote.clubRoot(clubId),
        queryKeys.photo.clubRoot(clubId),
        queryKeys.chat.clubRoot(clubId),
        queryKeys.chat.unreadCounts(),
      ]);
    }
    // 결과를 모르는 요청은 서버에 저장됐을 수 있어, 화면이 옛 값을 보이지 않게 다시 받는다
    void invalidateQueryKeyList(unknownResultQueryKeyList);
  };
};

interface ClubSettingMutationOptions<TVariables> {
  mutationFn: (variables: TVariables) => Promise<void>;
  queryKeyList: readonly QueryKey[];
  awaitedQueryKeyList: readonly QueryKey[];
  isClubSettingStaleError?: (error: unknown) => boolean;
  getClubSettingPatch?: (variables: TVariables, clubSetting: ClubSettingResponse) => Partial<ClubSettingResponse>;
  getClubPatch?: (variables: TVariables) => Partial<ClubResponse>;
}

const useClubSettingMutation = <TVariables = void>(
  clubId: number,
  {
    mutationFn,
    queryKeyList,
    awaitedQueryKeyList,
    isClubSettingStaleError,
    getClubSettingPatch,
    getClubPatch,
  }: ClubSettingMutationOptions<TVariables>
) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const refetchOnClubSettingFailed = useRefetchOnClubSettingFailed(clubId, [
    queryKeys.club.clubSetting(clubId),
    queryKeys.club.byId(clubId),
  ]);
  return useMutation({
    mutationFn,
    onSuccess: (_data, variables) => {
      // 다시 받기가 실패해도 성공 토스트와 옛 값이 함께 보이지 않게 저장한 값을 먼저 넣는다
      if (getClubSettingPatch) {
        queryClient.setQueryData(
          clubSettingQueryOptions(clubId).queryKey,
          (clubSetting) => clubSetting && { ...clubSetting, ...getClubSettingPatch(variables, clubSetting) }
        );
      }
      if (getClubPatch) {
        queryClient.setQueryData(
          clubQueryOptions(clubId).queryKey,
          (club) => club && { ...club, ...getClubPatch(variables) }
        );
      }
      return invalidateQueryKeyList(queryKeyList, awaitedQueryKeyList);
    },
    onError: (error) => {
      if (isClubSettingStaleError?.(error)) return invalidateQueryKeyList([queryKeys.club.clubSetting(clubId)]);
      refetchOnClubSettingFailed(error);
    },
  });
};

export const useUpdateBasicInfo = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: BasicInfoUpdateRequest) => updateBasicInfo(clubId, body),
    queryKeyList: getBasicInfoUpdateQueryKeyList(clubId),
    awaitedQueryKeyList: [queryKeys.club.clubSetting(clubId), queryKeys.club.byId(clubId)],
    isClubSettingStaleError: isMaxMemberCountBelowOccupiedCountError,
    getClubSettingPatch: (body) => body,
    getClubPatch: ({ clubName, maxMemberCount }) => ({ clubName, maxMemberCount }),
  });

export const useUpdateVisibility = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: VisibilityUpdateRequest) => updateVisibility(clubId, body),
    queryKeyList: getVisibilityUpdateQueryKeyList(clubId),
    awaitedQueryKeyList: [queryKeys.club.clubSetting(clubId), queryKeys.club.byId(clubId)],
    getClubSettingPatch: ({ visibility }) =>
      visibility === 'PUBLIC'
        ? { visibility, joinApprovalEnabled: true }
        : { visibility, recruitUpdateAvailability: null, pendingJoinRequestCount: 0 },
    getClubPatch: ({ visibility }) => ({ visibility }),
  });

export const useUpdateRecruit = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: RecruitUpdateRequest) => updateRecruit(clubId, body),
    queryKeyList: getRecruitUpdateQueryKeyList(clubId),
    awaitedQueryKeyList: [queryKeys.club.clubSetting(clubId)],
    // 900004 는 그새 비공개로 바뀐 것이다
    isClubSettingStaleError: (error) =>
      isBadRequestError(error) || isClubMemberCountExceededError(error) || isRecruitClosedError(error),
    getClubSettingPatch: ({ recruitClosedByManager }) => ({
      recruitUpdateAvailability: recruitClosedByManager ? 'REOPEN_AVAILABLE' : 'CLOSE_AVAILABLE',
    }),
  });

export const useUpdateChatEnabled = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: ChatEnabledUpdateRequest) => updateChatEnabled(clubId, body),
    queryKeyList: [
      queryKeys.club.clubSetting(clubId),
      queryKeys.club.byId(clubId),
      queryKeys.chat.unreadCounts(),
    ],
    awaitedQueryKeyList: [queryKeys.club.clubSetting(clubId)],
    getClubSettingPatch: ({ chatEnabled }) => (chatEnabled ? { chatEnabled, openChatUri: null } : { chatEnabled }),
    getClubPatch: ({ chatEnabled }) => (chatEnabled ? { chatEnabled, openChatUri: null } : { chatEnabled }),
  });

export const useUpdateOpenChatUri = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: OpenChatUriUpdateRequest) => updateOpenChatUri(clubId, body),
    queryKeyList: [queryKeys.club.clubSetting(clubId), queryKeys.club.byId(clubId)],
    awaitedQueryKeyList: [queryKeys.club.clubSetting(clubId)],
    // 형식은 화면이 먼저 검사하므로 900004 는 그새 채팅이 켜진 것이다
    isClubSettingStaleError: isBadRequestError,
    getClubSettingPatch: (body) => body,
    getClubPatch: (body) => body,
  });

export const useUpdateJoinSetting = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: JoinSettingUpdateRequest) => updateJoinSetting(clubId, body),
    queryKeyList: getRecruitUpdateQueryKeyList(clubId),
    awaitedQueryKeyList: [queryKeys.club.clubSetting(clubId)],
    // 질문 길이는 화면이 먼저 막으므로 900004 는 그새 공개로 바뀐 것이다
    isClubSettingStaleError: isBadRequestError,
    getClubSettingPatch: ({ joinApprovalEnabled, joinQuestion }) => ({
      joinApprovalEnabled,
      joinQuestion: joinApprovalEnabled ? joinQuestion : null,
    }),
  });

export const useUpdateRegularSchedule = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: RegularScheduleRequest) => updateRegularSchedule(clubId, body),
    queryKeyList: [...getRegularScheduleUpdateQueryKeyList(clubId), ...getPreparingMeetingQueryKeyList(clubId)],
    awaitedQueryKeyList: [queryKeys.club.clubSetting(clubId)],
    // 날짜는 서버가 센다. 규칙이 바뀌었으면 옛 날짜를 남기지 않고 비워 둔다
    getClubSettingPatch: (body, { regularSchedule }) => ({
      regularSchedule: {
        ...body,
        nextDtList:
          regularSchedule !== null && isSameRegularScheduleRule(body, regularSchedule)
            ? regularSchedule.nextDtList
            : [],
      },
    }),
    getClubPatch: ({ repeatType, dayOfWeek, weekOfMonth, startTm, endTm }) => ({
      regularSchedule: { repeatType, dayOfWeek, weekOfMonth, startTm, endTm },
    }),
  });

export const useDeleteRegularSchedule = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: () => deleteRegularSchedule(clubId),
    queryKeyList: [...getRegularScheduleUpdateQueryKeyList(clubId), ...getPreparingMeetingQueryKeyList(clubId)],
    awaitedQueryKeyList: [queryKeys.club.clubSetting(clubId)],
    getClubSettingPatch: () => ({ regularSchedule: null }),
    getClubPatch: () => ({ regularSchedule: null }),
  });

export const useReissueInviteLink = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = inviteLinkQueryOptions(clubId);
  const refetchOnClubSettingFailed = useRefetchOnClubSettingFailed(clubId, [queryKeys.club.clubSetting(clubId)]);
  return useMutation({
    mutationFn: () => reissueInviteLink(clubId),
    onSuccess: (inviteLink) => {
      // 다시 받기가 실패해도 링크 칸과 [복사] 가 막힌 옛 링크를 쓰지 않게 응답을 먼저 넣는다
      queryClient.setQueryData(queryKey, inviteLink);
      for (const inviteQueryKey of getClubInviteQueryKeyList()) {
        queryClient.removeQueries({ queryKey: inviteQueryKey, type: 'inactive' });
      }
      void invalidateQueryKeyList([queryKey]);
    },
    onError: (error) => {
      const isRejected =
        isUnauthorizedError(error) ||
        isClubMemberRequiredError(error) ||
        isForbiddenError(error) ||
        isClubClosedError(error);
      // 거부가 분명하지 않으면(5xx 봉투 포함) 옛 링크가 이미 막혔을 수 있어, 다시 받을 때까지 복사할 수 없게 지우고 받는다
      if (!isRejected) void queryClient.resetQueries({ queryKey });
      refetchOnClubSettingFailed(error);
    },
  });
};

export const useUpdateRepresentativeImage = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: ClubImageUpdateRequest) => updateRepresentativeImage(clubId, body),
    queryKeyList: getClubImageUpdateQueryKeyList(clubId),
    awaitedQueryKeyList: [queryKeys.club.byId(clubId)],
    getClubPatch: ({ clubImage }) => ({ representativeImage: clubImage }),
  });

export const useUpdateCoverImage = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: (body: ClubImageUpdateRequest) => updateCoverImage(clubId, body),
    queryKeyList: getClubImageUpdateQueryKeyList(clubId),
    awaitedQueryKeyList: [queryKeys.club.byId(clubId)],
    getClubPatch: ({ clubImage }) => ({ coverImage: clubImage }),
  });

// 이동한 모임 홈이 끝난 날 없는 안내를 잠깐 그리지 않게 모임 조회를 기다린다
export const useCloseClub = (clubId: number) =>
  useClubSettingMutation(clubId, {
    mutationFn: () => closeClub(clubId),
    queryKeyList: getClubCloseQueryKeyList(clubId),
    awaitedQueryKeyList: [queryKeys.club.byId(clubId)],
    isClubSettingStaleError: isMeetingNotEndedError,
    // 끝난 날은 서버만 알아서 비워 두고, 다시 받으면 채워진다
    getClubPatch: () => ({ clubClosed: true, clubCloseDt: null }),
  });

const useCleanUpAfterClubLeave = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const removeMyRecordQueriesOnMyRecordChange = useRemoveMyRecordQueriesOnMyRecordChange();
  return (): void => {
    removeQueriesOnScreenLeave(queryClient, getClubQueryKeyList(clubId));
    removeMyRecordQueriesOnMyRecordChange();
    void invalidateQueryKeyList(getAfterClubLeaveQueryKeyList());
  };
};

export const useDeleteClub = (clubId: number) => {
  const cleanUpAfterClubLeave = useCleanUpAfterClubLeave(clubId);
  // 결과를 모를 때 다시 받으면 삭제된 모임의 200014 가 알럿을 내려, 다시 눌러 성공할 수 없다
  const refetchOnClubSettingFailed = useRefetchOnClubSettingFailed(clubId);
  return useMutation({
    mutationFn: () => deleteClub(clubId),
    onSuccess: cleanUpAfterClubLeave,
    onError: (error) => {
      // 다른 사람이 이미 삭제했다. 모임 조회를 다시 부르면 떠나기 전에 모임원 전용 화면이 보인다
      if (isClubMemberRequiredError(error)) return cleanUpAfterClubLeave();
      refetchOnClubSettingFailed(error);
    },
  });
};

// 이미 나간 뒤의 재요청은 200035 나 200014 로 돌아온다. 나간 것은 같으므로 성공으로 본다
const leaveMyClubOnce = async (clubId: number): Promise<void> => {
  try {
    await leaveMyClub(clubId);
  } catch (error) {
    if (!isClubMemberAlreadyLeftError(error) && !isClubMemberRequiredError(error)) throw error;
  }
};

export const useLeaveMyClub = (clubId: number) => {
  const cleanUpAfterClubLeave = useCleanUpAfterClubLeave(clubId);
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return useMutation({
    mutationFn: () => leaveMyClubOnce(clubId),
    onSuccess: cleanUpAfterClubLeave,
    // 모임 조회가 바뀌면 메뉴와 알럿이 사라져 화면의 실패 콜백이 불리지 않을 수 있으므로 기다리지 않는다
    onError: (error) => {
      if (isLeaderLeaveNotAllowedError(error)) void invalidateQueryKeyList([queryKeys.club.byId(clubId)]);
    },
  });
};
