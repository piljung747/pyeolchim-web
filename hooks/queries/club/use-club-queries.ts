import {
  queryOptions,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import {
  CLUB_ERROR_CODE,
  cancelInviteCode,
  confirmInviteCode,
  getBookshelf,
  getClub,
  getClubHome,
  getClubIntroduction,
  getClubInvite,
  getErrorCode,
  getInviteCodes,
  getInviteLink,
  getMyClubParticipation,
  getMyClubs,
  getPublicClubIntroduction,
  getPublicClubInvite,
  getRecommendedClubs,
  getRegions,
  getRegularScheduleNextDts,
  isClubClosedError,
  joinClubByInviteCode,
  joinClubByInviteLink,
  registerClub,
  registerInviteCode,
  searchClubs,
  searchPublicClubs,
  type ClubSearchRequest,
  type InviteJoinResponse,
  type RegularScheduleNextDtParams,
} from '@/services/club';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { useRemoveMyRecordQueriesOnMyRecordChange } from '../record/use-my-record-queries';

const NEXT_DT_REQUEST_DELAY_MS = 300;

export interface RefetchOptions {
  refetchInterval?: number;
}

// 무효화는 화면이 보고 있고 자료가 있는 조회의 요청만 끊는다. 떠난 화면과 첫 로딩의 요청은 저장 전의 응답으로 늦게 캐시를 덮으므로 여기서 끊는다
export const cancelPreviousFetches = (queryClient: QueryClient, queryKeyList: readonly QueryKey[]): void => {
  for (const queryKey of queryKeyList) {
    void queryClient.cancelQueries({
      queryKey,
      exact: true,
      predicate: (query) => !query.isActive() || query.state.data === undefined,
    });
  }
};

// 없는 모임(200003)은 다시 물어도 같아서, 재시도가 모임원 전용 화면을 몇 초 늦추기만 한다
export const clubQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.byId(clubId),
    queryFn: () => getClub(clubId),
    retry: false,
  });

// 모임원이 아니면(200014) 다시 물어도 같다
export const clubHomeQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.clubHome(clubId),
    queryFn: () => getClubHome(clubId),
    retry: false,
  });

// 모임원이 아니면(200014) 다시 물어도 같다
export const bookshelfQueryOptions = (clubId: number, query: string) =>
  queryOptions({
    queryKey: queryKeys.club.bookshelf(clubId, query),
    queryFn: () => getBookshelf(clubId, query),
    retry: false,
  });

export const myClubParticipationQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.club.myParticipation(),
    queryFn: getMyClubParticipation,
  });

export const myClubsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.club.myClubs(),
    queryFn: getMyClubs,
  });

// 없는 링크(200004)는 다시 물어도 같고, 인증 조회의 401 은 화면이 공개 조회로 바꿔 부르므로 재시도하지 않는다
export const publicClubInviteQueryOptions = (inviteLinkToken: string) =>
  queryOptions({
    queryKey: queryKeys.club.publicInvite(inviteLinkToken),
    queryFn: () => getPublicClubInvite(inviteLinkToken),
    retry: false,
  });

export const clubInviteQueryOptions = (inviteLinkToken: string) =>
  queryOptions({
    queryKey: queryKeys.club.invite(inviteLinkToken),
    queryFn: () => getClubInvite(inviteLinkToken),
    retry: false,
  });

export const inviteLinkQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.inviteLink(clubId),
    queryFn: () => getInviteLink(clubId),
  });

export const inviteCodesQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.inviteCodes(clubId),
    queryFn: () => getInviteCodes(clubId),
  });

export const regionsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.club.regions(),
    queryFn: getRegions,
  });

// 900004 는 주소의 질의가 틀린 것이라 다시 물어도 같다
export const searchPublicClubsQueryOptions = (params: ClubSearchRequest) =>
  queryOptions({
    queryKey: queryKeys.club.publicSearch(params),
    queryFn: () => searchPublicClubs(params),
    retry: false,
  });

// 401 은 화면이 공개 찾기로 바꿔 부르므로 재시도하지 않는다
export const searchClubsQueryOptions = (params: ClubSearchRequest) =>
  queryOptions({
    queryKey: queryKeys.club.search(params),
    queryFn: () => searchClubs(params),
    retry: false,
  });

// 비공개·없는 모임(200014)은 다시 물어도 같고, 로그인 조회의 401 은 화면이 공개 조회로 바꿔 부르므로 재시도하지 않는다
export const publicClubIntroductionQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.publicIntroduction(clubId),
    queryFn: () => getPublicClubIntroduction(clubId),
    retry: false,
  });

export const clubIntroductionQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.introduction(clubId),
    queryFn: () => getClubIntroduction(clubId),
    retry: false,
  });

export const recommendedClubsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.club.recommendedClubs(),
    queryFn: getRecommendedClubs,
  });

export const regularScheduleNextDtsQueryOptions = (params: RegularScheduleNextDtParams | null) =>
  queryOptions({
    queryKey: params ? queryKeys.club.regularScheduleNextDts(params) : queryKeys.club.regularScheduleNextDtsRoot(),
    queryFn: params ? () => getRegularScheduleNextDts(params) : skipToken,
  });

export const useClub = (clubId: number, options: RefetchOptions & { refetchOnMount?: 'always' } = {}) =>
  useQuery({
    ...clubQueryOptions(clubId),
    refetchInterval: options.refetchInterval,
    refetchOnMount: options.refetchOnMount,
  });

export const useClubHome = (clubId: number, options: RefetchOptions = {}) =>
  useQuery({ ...clubHomeQueryOptions(clubId), refetchInterval: options.refetchInterval });

export const useBookshelf = (clubId: number, query: string) => useQuery(bookshelfQueryOptions(clubId, query));

export const useMyClubParticipation = (options: { enabled?: boolean } = {}) =>
  useQuery({ ...myClubParticipationQueryOptions(), enabled: options.enabled ?? true });

export const useMyClubs = (options: RefetchOptions & { refetchOnMount?: 'always' } = {}) =>
  useQuery({
    ...myClubsQueryOptions(),
    refetchInterval: options.refetchInterval,
    refetchOnMount: options.refetchOnMount,
  });

export const usePublicClubInvite = (inviteLinkToken: string, options: { enabled?: boolean } = {}) =>
  useQuery({ ...publicClubInviteQueryOptions(inviteLinkToken), enabled: options.enabled ?? true });

export const useClubInvite = (inviteLinkToken: string, options: { enabled?: boolean } = {}) =>
  useQuery({ ...clubInviteQueryOptions(inviteLinkToken), enabled: options.enabled ?? true });

export const useInviteLink = (clubId: number, options: { enabled?: boolean } = {}) =>
  useQuery({ ...inviteLinkQueryOptions(clubId), enabled: options.enabled ?? true });

export const useInviteCodes = (clubId: number, options: { enabled?: boolean } = {}) =>
  useQuery({ ...inviteCodesQueryOptions(clubId), enabled: options.enabled ?? true });

export const useRegions = () => useQuery(regionsQueryOptions());

export const useSearchPublicClubs = (params: ClubSearchRequest, options: { enabled?: boolean } = {}) =>
  useQuery({ ...searchPublicClubsQueryOptions(params), enabled: options.enabled ?? true });

export const useSearchClubs = (params: ClubSearchRequest, options: { enabled?: boolean } = {}) =>
  useQuery({ ...searchClubsQueryOptions(params), enabled: options.enabled ?? true });

export const usePublicClubIntroduction = (clubId: number, options: { enabled?: boolean } = {}) =>
  useQuery({ ...publicClubIntroductionQueryOptions(clubId), enabled: options.enabled ?? true });

export const useClubIntroduction = (clubId: number, options: { enabled?: boolean } = {}) =>
  useQuery({ ...clubIntroductionQueryOptions(clubId), enabled: options.enabled ?? true });

export const useRecommendedClubs = (options: RefetchOptions = {}) =>
  useQuery({ ...recommendedClubsQueryOptions(), refetchInterval: options.refetchInterval });

const isSameParams = (a: RegularScheduleNextDtParams | null, b: RegularScheduleNextDtParams | null): boolean =>
  a?.repeatType === b?.repeatType && a?.dayOfWeek === b?.dayOfWeek && a?.weekOfMonth === b?.weekOfMonth;

// 칸 값이 정해지지 않았으면 null 을 받는다. 셀렉트를 연달아 바꿀 때마다 부르지 않게 마지막 값만 잠시 뒤 부른다
export const useRegularScheduleNextDts = (params: RegularScheduleNextDtParams | null) => {
  const [requestedParams, setRequestedParams] = useState(params);

  useEffect(() => {
    const timer = setTimeout(() => setRequestedParams(params), NEXT_DT_REQUEST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [params?.repeatType, params?.dayOfWeek, params?.weekOfMonth]);

  const isRequestable = requestedParams !== null && isSameParams(requestedParams, params);
  const query = useQuery({ ...regularScheduleNextDtsQueryOptions(requestedParams), enabled: isRequestable });
  // enabled 는 받아 둔 캐시를 지우지 않으므로, 지금 칸 값과 다른 날짜가 남아 보이지 않게 렌더 게이트를 함께 건다
  return { ...query, data: isRequestable ? query.data : undefined };
};

export const useRegisterClub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registerClub,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.club.myClubs() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.club.myParticipation() }),
      ]),
  });
};

const useInvalidateAfterJoin = () => {
  const queryClient = useQueryClient();
  const removeMyRecordQueriesOnMyRecordChange = useRemoveMyRecordQueriesOnMyRecordChange();
  return ({ clubId }: InviteJoinResponse) => {
    removeMyRecordQueriesOnMyRecordChange();
    cancelPreviousFetches(queryClient, [
      queryKeys.club.clubHome(clubId),
      queryKeys.club.myMeetings(),
      queryKeys.club.recommendedClubs(),
    ]);
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.club.myClubs() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.myParticipation() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.byId(clubId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.clubHome(clubId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.record.clubRoot(clubId) }),
      // 나갔던 모임이면 내 기록의 나간 모임 표시가 풀린다
      queryClient.invalidateQueries({ queryKey: queryKeys.record.myRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.announcements(clubId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.vote.clubRoot(clubId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.photo.clubRoot(clubId) }),
      // 다시 가입하면 채팅방 나감과 알림이 기본값으로 돌아간다
      queryClient.invalidateQueries({ queryKey: queryKeys.chat.clubRoot(clubId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCounts() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.myMeetings() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.inviteRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.publicInviteRoot() }),
      // 서버가 같은 쓰기에서 이 모임의 승인 대기 신청을 지우므로 신청 상태를 보이는 조회도 다시 받는다
      queryClient.invalidateQueries({ queryKey: queryKeys.club.myJoinRequests() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.introductionRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.publicIntroductionRoot() }),
      // 추천 목록은 이미 들어간 모임을 빼므로 들어간 모임이 홈 추천에 남지 않게 다시 받는다
      queryClient.invalidateQueries({ queryKey: queryKeys.club.recommendedClubs() }),
    ]);
  };
};

export const useJoinClubByInviteLink = () => {
  const invalidateAfterJoin = useInvalidateAfterJoin();
  return useMutation({ mutationFn: joinClubByInviteLink, onSuccess: invalidateAfterJoin });
};

export const useConfirmInviteCode = () => useMutation({ mutationFn: confirmInviteCode });

export const useJoinClubByInviteCode = () => {
  const invalidateAfterJoin = useInvalidateAfterJoin();
  return useMutation({ mutationFn: joinClubByInviteCode, onSuccess: invalidateAfterJoin });
};

// 모임 조회를 다시 받으면 초대 팝업이 사라져 mutate 에 준 실패 콜백이 불리지 않을 수 있으므로 기다리지 않는다
const refetchOnInviteCodeClubClosed = (queryClient: QueryClient, clubId: number): void => {
  void queryClient.invalidateQueries({ queryKey: queryKeys.club.byId(clubId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.club.inviteCodes(clubId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.club.clubSetting(clubId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.club.announcements(clubId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.vote.clubRoot(clubId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.photo.clubRoot(clubId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.chat.clubRoot(clubId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCounts() });
};

export const useRegisterInviteCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registerInviteCode,
    onSuccess: (_data, clubId) => queryClient.invalidateQueries({ queryKey: queryKeys.club.inviteCodes(clubId) }),
    onError: (error, clubId) => {
      if (isClubClosedError(error)) refetchOnInviteCodeClubClosed(queryClient, clubId);
    },
  });
};

// 이미 쓴(200006)·끝난(200007) 코드는 실패 문구가 새 목록(쓴 사람 닉네임)을 읽으므로 화면의 실패 처리보다 먼저 다시 받는다
const INVITE_CODES_STALE_ERROR_CODE_LIST: readonly string[] = [
  CLUB_ERROR_CODE.INVITE_CODE_USED,
  CLUB_ERROR_CODE.INVITE_CODE_EXPIRED,
];

export const useCancelInviteCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelInviteCode,
    onSuccess: (_data, { clubId }) => queryClient.invalidateQueries({ queryKey: queryKeys.club.inviteCodes(clubId) }),
    onError: (error, { clubId }) => {
      if (isClubClosedError(error)) return refetchOnInviteCodeClubClosed(queryClient, clubId);
      const code = getErrorCode(error);
      if (code === null || !INVITE_CODES_STALE_ERROR_CODE_LIST.includes(code)) return;
      return queryClient.invalidateQueries({ queryKey: queryKeys.club.inviteCodes(clubId) });
    },
  });
};
