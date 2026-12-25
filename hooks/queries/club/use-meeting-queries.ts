import {
  hashKey,
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';

import {
  cancelMeeting,
  deletePreparingMeeting,
  getMeeting,
  getMeetingCount,
  getMeetingForm,
  getMeetings,
  getMyMeetings,
  BOOK_SEARCH_QUERY_MIN_LENGTH,
  isClubClosedError,
  isMeetingNotFoundError,
  isMeetingNotPreparingError,
  isMeetingNotUpdatableError,
  openRsvp,
  registerMeeting,
  searchBooks,
  sendReminder,
  updateMeeting,
  updateMemberRsvp,
  updateMyRsvp,
  type MeetingPeriod,
  type MeetingRegisterRequest,
  type MeetingUpdateRequest,
  type PreparingMeetingDeleteParams,
  type RsvpResponse,
  type RsvpUpdateRequest,
} from '@/services/club';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { useRemoveMyRecordQueriesOnMyRecordChange } from '../record/use-my-record-queries';
import { useInvalidateQueryKeyList } from './use-club-member-queries';
import { cancelPreviousFetches, clubHomeQueryOptions, type RefetchOptions } from './use-club-queries';
import { getRegularScheduleUpdateQueryKeyList, removeQueriesOnScreenLeave } from './use-club-setting-queries';

const FIRST_PAGE = 1;

// 회차 조회의 4xx(200014·200015 등)는 다시 물어도 같아서 재시도로 오류 화면을 늦추지 않는다
export const meetingFormQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.meetingForm(clubId),
    queryFn: () => getMeetingForm(clubId),
    retry: false,
  });

export const meetingsQueryOptions = (clubId: number, meetingPeriod: MeetingPeriod) =>
  infiniteQueryOptions({
    queryKey: queryKeys.club.meetings(clubId, meetingPeriod),
    queryFn: ({ pageParam }) => getMeetings(clubId, meetingPeriod, pageParam),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: ({ pagination }) => (pagination.page < pagination.totalPage ? pagination.page + 1 : undefined),
    retry: false,
  });

export const meetingCountQueryOptions = (clubId: number) =>
  queryOptions({
    queryKey: queryKeys.club.meetingCount(clubId),
    queryFn: () => getMeetingCount(clubId),
    retry: false,
  });

export const meetingQueryOptions = (clubId: number, meetingId: number) =>
  queryOptions({
    queryKey: queryKeys.club.meeting(clubId, meetingId),
    queryFn: () => getMeeting(clubId, meetingId),
    retry: false,
  });

// 응답이 거부된 뒤의 재조회가 끝날 때까지 카드의 버튼이 막히므로, 재시도로 그 시간을 늘리지 않는다
export const myMeetingsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.club.myMeetings(),
    queryFn: getMyMeetings,
    retry: false,
  });

// 책 검색 실패(200019)는 직접 입력으로 넘어가는 안내라 재시도로 늦추지 않는다
export const booksQueryOptions = (query: string) =>
  infiniteQueryOptions({
    queryKey: queryKeys.club.books(query),
    queryFn: ({ pageParam }) => searchBooks(query, pageParam),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage, allPages) => (lastPage.hasNext ? allPages.length + 1 : undefined),
    retry: false,
  });

// 관리자만 부를 수 있어서 화면이 enabled 를 준다. enabled 는 받아 둔 캐시를 지우지 않으므로 렌더 게이트를 함께 건다
export const useMeetingForm = (clubId: number, options: { enabled?: boolean } = {}) => {
  const enabled = options.enabled ?? true;
  const query = useQuery({ ...meetingFormQueryOptions(clubId), enabled });
  return { ...query, data: enabled ? query.data : undefined };
};

// 재조회 주기는 목록·상세 화면만 준다. 편집 화면이 주기를 받으면 의미 없는 요청만 는다
export const useMeetings = (clubId: number, meetingPeriod: MeetingPeriod, options: RefetchOptions = {}) =>
  useInfiniteQuery({ ...meetingsQueryOptions(clubId, meetingPeriod), refetchInterval: options.refetchInterval });

export const useMeetingCount = (clubId: number, options: RefetchOptions = {}) =>
  useQuery({ ...meetingCountQueryOptions(clubId), refetchInterval: options.refetchInterval });

// 수정·취소·응답 받기 시작이 이 키를 캐시에서 지우면, 지켜보던 수정 화면은 다시 받는 동안 같은 키의 마지막 값을 그대로 그린다.
// 그래서 이동 직전에 폼이 로딩으로 바뀌지 않는다. 새로 붙는 상세 화면은 마지막 값이 없어 새 값을 받아 그린다
export const useMeeting = (clubId: number, meetingId: number, options: RefetchOptions = {}) => {
  const queryOptions = meetingQueryOptions(clubId, meetingId);
  return useQuery({
    ...queryOptions,
    refetchInterval: options.refetchInterval,
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryHash === hashKey(queryOptions.queryKey) ? previousData : undefined,
  });
};

export const useMyMeetings = (options: RefetchOptions = {}) =>
  useQuery({ ...myMeetingsQueryOptions(), refetchInterval: options.refetchInterval });

// 확정한 검색어를 받는다. 앞뒤 공백을 지워 2자가 안 되면 부르지 않고, 남은 캐시도 보이지 않게 렌더 게이트를 건다
export const useSearchBooks = (query: string | null) => {
  const trimmedQuery = query?.trim() ?? '';
  const enabled = trimmedQuery.length >= BOOK_SEARCH_QUERY_MIN_LENGTH;
  const infiniteQuery = useInfiniteQuery({ ...booksQueryOptions(trimmedQuery), enabled });
  return { ...infiniteQuery, data: enabled ? infiniteQuery.data : undefined };
};

// 성공 콜백은 무효화를 기다린 뒤에 불린다. 저장한 화면이 붙들고 있는 키를 다시 부르면 이동 전에 화면이 새 값으로
// 다시 그려지므로(다음 회차 번호 등), 그 키는 낡음 표시만 하고 다음 진입에서 받게 한다
const SCREEN_BOUND_INVALIDATION = { refetchType: 'none' } as const;

const useInvalidateAfterMeetingChange = (clubId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return () => {
    cancelPreviousFetches(queryClient, [queryKeys.club.clubHome(clubId), queryKeys.club.myMeetings()]);
    void queryClient.cancelQueries({ queryKey: queryKeys.vote.clubRoot(clubId) });
    return Promise.all([
      // 발제자·일정·취소가 쓸 수 있는 기록 종류와 이미 있는 기록의 쓰기 가능을 함께 바꾼다. 사진첩의 묶음 이름에는 회차의 날짜와 책이 있다
      invalidateQueryKeyList([queryKeys.record.clubRoot(clubId), queryKeys.photo.clubRoot(clubId)]),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.meetingsRoot(clubId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.meetingForm(clubId), ...SCREEN_BOUND_INVALIDATION }),
      // 투표 결과로 회차를 만들 수 있는지와 준비 중 회차가 바뀐다. 결과의 책을 채운 폼도 이 키를 붙들고 있다
      queryClient.invalidateQueries({ queryKey: queryKeys.vote.clubRoot(clubId), ...SCREEN_BOUND_INVALIDATION }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.myClubs() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.clubHome(clubId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.myMeetings() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.inviteRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.club.publicInviteRoot() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.notification.unreadCount() }),
    ]);
  };
};

// 바꾼 회차와 시작했거나 취소된 회차(200017), 준비 중이 아닌 회차(200043)의 상세 캐시는 낡았다. 낡음 표시만 하면 이동한 상세가 옛 값을 먼저 그리고,
// 다시 받기를 기다리면 수정 화면이 이동 전에 '고칠 수 없어요' 로 바뀐다. 그래서 기다리지 않고 지워 상세가 새로 받게 한다
export const useRemoveMeetingQueriesOnMeetingChange = (clubId: number, meetingId: number) => {
  const queryClient = useQueryClient();
  return () => queryClient.removeQueries({ queryKey: queryKeys.club.meeting(clubId, meetingId), exact: true });
};

// 모임이나 회차 조회가 바뀌면 누른 자리가 사라져 mutate 에 준 실패 콜백이 불리지 않을 수 있으므로 기다리지 않는다
const useRefetchOnClubClosed = (clubId: number, screenQueryKeyList: readonly QueryKey[] = []) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return (error: unknown): void => {
    if (!isClubClosedError(error)) return;
    void invalidateQueryKeyList([
      queryKeys.club.byId(clubId),
      queryKeys.record.clubRoot(clubId),
      queryKeys.club.announcements(clubId),
      queryKeys.vote.clubRoot(clubId),
      queryKeys.photo.clubRoot(clubId),
      queryKeys.chat.clubRoot(clubId),
      queryKeys.chat.unreadCounts(),
      ...screenQueryKeyList,
    ]);
  };
};

export const useRegisterMeeting = (clubId: number) => {
  const invalidateAfterMeetingChange = useInvalidateAfterMeetingChange(clubId);
  const refetchOnClubClosed = useRefetchOnClubClosed(clubId, [queryKeys.club.meetingForm(clubId)]);
  return useMutation({
    mutationFn: (body: MeetingRegisterRequest) => registerMeeting(clubId, body),
    onSuccess: invalidateAfterMeetingChange,
    onError: refetchOnClubClosed,
  });
};

export const useUpdateMeeting = (clubId: number, meetingId: number) => {
  const invalidateAfterMeetingChange = useInvalidateAfterMeetingChange(clubId);
  const removeMeetingQueriesOnMeetingChange = useRemoveMeetingQueriesOnMeetingChange(clubId, meetingId);
  const refetchOnClubClosed = useRefetchOnClubClosed(clubId, [
    queryKeys.club.meetingForm(clubId),
    queryKeys.club.meeting(clubId, meetingId),
  ]);
  return useMutation({
    mutationFn: (body: MeetingUpdateRequest) => updateMeeting(clubId, meetingId, body),
    onSuccess: () => {
      removeMeetingQueriesOnMeetingChange();
      return invalidateAfterMeetingChange();
    },
    onError: (error) => {
      if (isMeetingNotUpdatableError(error)) removeMeetingQueriesOnMeetingChange();
      refetchOnClubClosed(error);
    },
  });
};

export const useCancelMeeting = (clubId: number, meetingId: number) => {
  const invalidateAfterMeetingChange = useInvalidateAfterMeetingChange(clubId);
  const removeMeetingQueriesOnMeetingChange = useRemoveMeetingQueriesOnMeetingChange(clubId, meetingId);
  const refetchOnClubClosed = useRefetchOnClubClosed(clubId, [
    queryKeys.club.meetingForm(clubId),
    queryKeys.club.meeting(clubId, meetingId),
  ]);
  return useMutation({
    mutationFn: () => cancelMeeting(clubId, meetingId),
    onSuccess: () => {
      removeMeetingQueriesOnMeetingChange();
      return invalidateAfterMeetingChange();
    },
    onError: (error) => {
      if (isMeetingNotUpdatableError(error)) removeMeetingQueriesOnMeetingChange();
      refetchOnClubClosed(error);
    },
  });
};

// 낡음 표시만 하면 이동한 목록이 다시 받는 동안 지운 회차를 그린다. 지우면 돌고 있던 재조회의 옛 응답도 버려진다
const useCleanUpDeletedMeeting = (clubId: number, meetingId: number) => {
  const queryClient = useQueryClient();
  const invalidateAfterMeetingChange = useInvalidateAfterMeetingChange(clubId);
  return (): void => {
    removeQueriesOnScreenLeave(queryClient, [queryKeys.club.meeting(clubId, meetingId)]);
    queryClient.removeQueries({ queryKey: queryKeys.club.meetingsRoot(clubId), type: 'inactive' });
    void invalidateAfterMeetingChange();
  };
};

// 서버가 모임을 끝내며 준비 중 회차도 지웠으므로, 모임 홈도 지운 회차가 담긴 캐시를 그리지 않게 한다
export const useCleanUpOnClubClosed = (clubId: number, meetingId: number) => {
  const queryClient = useQueryClient();
  const cleanUpDeletedMeeting = useCleanUpDeletedMeeting(clubId, meetingId);
  return (): void => {
    queryClient.removeQueries({ queryKey: queryKeys.club.clubHome(clubId), type: 'inactive' });
    cleanUpDeletedMeeting();
    void queryClient.invalidateQueries({ queryKey: queryKeys.club.byId(clubId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.club.announcements(clubId) });
  };
};

export const useOpenRsvp = (clubId: number, meetingId: number) => {
  const invalidateAfterMeetingChange = useInvalidateAfterMeetingChange(clubId);
  const removeMeetingQueriesOnMeetingChange = useRemoveMeetingQueriesOnMeetingChange(clubId, meetingId);
  const cleanUpOnClubClosed = useCleanUpOnClubClosed(clubId, meetingId);
  return useMutation({
    mutationFn: (body: MeetingRegisterRequest) => openRsvp(clubId, meetingId, body),
    onSuccess: () => {
      removeMeetingQueriesOnMeetingChange();
      return invalidateAfterMeetingChange();
    },
    onError: (error) => {
      if (isMeetingNotPreparingError(error)) removeMeetingQueriesOnMeetingChange();
      if (isClubClosedError(error)) cleanUpOnClubClosed();
    },
  });
};

export const useDeletePreparingMeeting = (clubId: number, meetingId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const cleanUpDeletedMeeting = useCleanUpDeletedMeeting(clubId, meetingId);
  const cleanUpOnClubClosed = useCleanUpOnClubClosed(clubId, meetingId);
  const cleanUpAfterDelete = ({ deleteRegularSchedule }: PreparingMeetingDeleteParams): void => {
    cleanUpDeletedMeeting();
    if (deleteRegularSchedule) void invalidateQueryKeyList(getRegularScheduleUpdateQueryKeyList(clubId));
  };
  const mutation = useMutation({
    mutationFn: (params: PreparingMeetingDeleteParams) => deletePreparingMeeting(clubId, meetingId, params),
    onSuccess: (_data, params) => cleanUpAfterDelete(params),
    onError: (error, params) => {
      // 이미 지워진 회차라 지우기가 성공한 것과 같다
      if (isMeetingNotFoundError(error)) return cleanUpAfterDelete(params);
      if (isClubClosedError(error)) return cleanUpOnClubClosed();
      if (isMeetingNotPreparingError(error)) {
        void invalidateQueryKeyList([queryKeys.club.meeting(clubId, meetingId)]);
      }
    },
  });
  // 지웠거나 모임이 끝나 회차가 없어진 뒤 다른 화면으로 옮겨 가는 동안에도 지우는 중으로 둔다
  const isDeleting =
    mutation.isPending ||
    mutation.isSuccess ||
    isMeetingNotFoundError(mutation.error) ||
    isClubClosedError(mutation.error);
  return { ...mutation, isDeleting };
};

// 돌려준 약속이 끝날 때까지 isPending 이 이어진다. 화면을 떠난 뒤에도 불린다
type MutationErrorHandler = (error: Error) => Promise<void> | void;

// 홈의 응답할 회차 카드는 캐시가 바뀌면 사라지고, mutate 에 준 콜백은 사라진 컴포넌트에서 불리지 않으므로 콜백을 훅 옵션으로 받는다
export interface MyRsvpMutationOptions {
  onMutate?: () => void;
  onSuccess?: (myRsvp: RsvpResponse) => void;
  onError: MutationErrorHandler;
}

// 화면을 다시 받는 동안 누른 요청이 옛 요청 번호를 싣지 않게 먼저 캐시를 바꾸고, 무효화로 진행 중이던 재조회를 끊는다
export const useUpdateMyRsvp = (
  clubId: number,
  meetingId: number,
  { onMutate, onSuccess, onError }: MyRsvpMutationOptions
) => {
  const queryClient = useQueryClient();
  const refetchOnClubClosed = useRefetchOnClubClosed(clubId, [queryKeys.club.myClubs()]);
  const removeMyRecordQueriesOnMyRecordChange = useRemoveMyRecordQueriesOnMyRecordChange();
  const { queryKey: meetingKey } = meetingQueryOptions(clubId, meetingId);
  const { queryKey: clubHomeKey } = clubHomeQueryOptions(clubId);
  const { queryKey: myMeetingsKey } = myMeetingsQueryOptions();
  const recordsKey = queryKeys.record.list(clubId, meetingId);
  return useMutation({
    mutationFn: (body: RsvpUpdateRequest) => updateMyRsvp(clubId, meetingId, body),
    onMutate,
    onSuccess: (myRsvp) => {
      removeMyRecordQueriesOnMyRecordChange();
      cancelPreviousFetches(queryClient, [meetingKey, clubHomeKey, myMeetingsKey, recordsKey]);
      queryClient.setQueryData(meetingKey, (meeting) => meeting && { ...meeting, myRsvp });
      queryClient.setQueryData(clubHomeKey, (clubHome) =>
        clubHome?.nextMeeting?.meetingId === meetingId
          ? { ...clubHome, nextMeeting: { ...clubHome.nextMeeting, myRsvp } }
          : clubHome
      );
      queryClient.setQueryData(
        myMeetingsKey,
        (myMeetings) =>
          myMeetings && {
            ...myMeetings,
            rsvpTargetMeetingIdList: myMeetings.rsvpTargetMeetingIdList.filter(
              (rsvpTargetMeetingId) => rsvpTargetMeetingId !== meetingId
            ),
            upcomingMeetingList: myMeetings.upcomingMeetingList.map((myMeeting) =>
              myMeeting.meetingId === meetingId ? { ...myMeeting, myRsvp } : myMeeting
            ),
          }
      );
      void queryClient.invalidateQueries({ queryKey: meetingKey });
      void queryClient.invalidateQueries({ queryKey: queryKeys.club.meetingsRoot(clubId) });
      void queryClient.invalidateQueries({ queryKey: clubHomeKey });
      void queryClient.invalidateQueries({ queryKey: myMeetingsKey });
      void queryClient.invalidateQueries({ queryKey: recordsKey });
      void queryClient.invalidateQueries({ queryKey: queryKeys.notification.unreadCount() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.record.myRoot() });
      onSuccess?.(myRsvp);
    },
    onError: (error) => {
      refetchOnClubClosed(error);
      return onError(error);
    },
  });
};

// 행이 닫히기 전에 숫자와 승격 결과까지 맞추려고 상세를 다시 받은 뒤에 끝낸다. 그 조회가 실패해도 바꾼 응답과 요청 번호는 새 값이어야 해서 캐시를 먼저 바꾼다
export const useUpdateMemberRsvp = (clubId: number, meetingId: number, onError: MutationErrorHandler) => {
  const queryClient = useQueryClient();
  const refetchOnClubClosed = useRefetchOnClubClosed(clubId);
  const { queryKey } = meetingQueryOptions(clubId, meetingId);
  const recordsKey = queryKeys.record.list(clubId, meetingId);
  return useMutation({
    mutationFn: ({ accountId, ...body }: RsvpUpdateRequest & { accountId: number }) =>
      updateMemberRsvp(clubId, meetingId, accountId, body),
    onSuccess: (rsvp, { accountId }) => {
      cancelPreviousFetches(queryClient, [
        queryKey,
        queryKeys.club.clubHome(clubId),
        queryKeys.club.myMeetings(),
        recordsKey,
      ]);
      queryClient.setQueryData(
        queryKey,
        (meeting) =>
          meeting && {
            ...meeting,
            myRsvp: meeting.memberRsvpList.some((memberRsvp) => memberRsvp.myself && memberRsvp.accountId === accountId)
              ? rsvp
              : meeting.myRsvp,
            memberRsvpList: meeting.memberRsvpList.map((memberRsvp) =>
              memberRsvp.accountId === accountId ? { ...memberRsvp, ...rsvp } : memberRsvp
            ),
          }
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.club.meetingsRoot(clubId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.club.clubHome(clubId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.club.myMeetings() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.notification.unreadCount() });
      void queryClient.invalidateQueries({ queryKey: recordsKey });
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      refetchOnClubClosed(error);
      return onError(error);
    },
  });
};

export const useSendReminder = (clubId: number, meetingId: number, onError: MutationErrorHandler) => {
  const queryClient = useQueryClient();
  const refetchOnClubClosed = useRefetchOnClubClosed(clubId);
  return useMutation({
    mutationFn: () => sendReminder(clubId, meetingId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notification.unreadCount() });
      return queryClient.invalidateQueries({ queryKey: queryKeys.club.meeting(clubId, meetingId) });
    },
    onError: (error) => {
      refetchOnClubClosed(error);
      return onError(error);
    },
  });
};
