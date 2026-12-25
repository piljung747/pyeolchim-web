import { useEffect, useRef, useState } from 'react';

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

import {
  isClubClosedError,
  isClubMemberRequiredError,
  isForbiddenError,
  isMeetingNotFoundError,
  isUnknownResultError,
} from '@/services/club';
import {
  deleteRecord,
  deleteRecordAnswer,
  deleteRecordComment,
  getBookRecord,
  getLeftClubRecord,
  getMeetingNote,
  getMyRecords,
  getMyRecordSummary,
  getReadingStatistics,
  getRecord,
  getRecordComments,
  getRecords,
  isRecordAnswerNotFoundError,
  isRecordCommentNotFoundError,
  isRecordNotFoundError,
  isRecordQuestionNotFoundError,
  registerRecord,
  registerRecordAnswer,
  registerRecordComment,
  updateMeetingNoteSummary,
  updateRecord,
  updateRecordAnswer,
  type MeetingNoteResponse,
  type MeetingNoteSummaryUpdateRequest,
  type MyRecordItemResponse,
  type MyRecordSearchRequest,
  type RecordAnswerRequest,
  type RecordCommentRegisterRequest,
  type RecordRegisterRequest,
  type RecordResponse,
  type RecordUpdateRequest,
} from '@/services/record';
import { queryKeys } from '@/shared/lib/query-key-factory';

import { waitForMutation } from '../club/use-announcement-queries';
import { getMyMemberRoleQueryKeyList, useInvalidateQueryKeyList } from '../club/use-club-member-queries';
import type { RefetchOptions } from '../club/use-club-queries';
import { removeQueriesOnScreenLeave } from '../club/use-club-setting-queries';
import { useRemoveMyRecordQueriesOnMyRecordChange } from './use-my-record-queries';

const FIRST_PAGE = 1;

// 기록 조회의 4xx(200014·200015·200044)는 다시 물어도 같아서 재시도로 없는 페이지 화면을 늦추지 않는다
export const recordsQueryOptions = (clubId: number, meetingId: number) =>
  queryOptions({
    queryKey: queryKeys.record.list(clubId, meetingId),
    queryFn: () => getRecords(clubId, meetingId),
    retry: false,
  });

// 내보내진 것은 서버만 알아서, 기록 상세의 두 조회는 화면을 열 때마다 다시 받아 앞서 받은 다른 모임원의 글이 남지 않게 한다
export const recordQueryOptions = (clubId: number, recordId: number) =>
  queryOptions({
    queryKey: queryKeys.record.byId(clubId, recordId),
    queryFn: () => getRecord(clubId, recordId),
    retry: false,
    refetchOnMount: 'always',
  });

export const recordCommentsQueryOptions = (clubId: number, recordId: number) =>
  queryOptions({
    queryKey: queryKeys.record.comments(clubId, recordId),
    queryFn: () => getRecordComments(clubId, recordId),
    retry: false,
    refetchOnMount: 'always',
  });

// 노트 조회의 4xx(200014·200015)도 다시 물어도 같다
export const meetingNoteQueryOptions = (clubId: number, meetingId: number) =>
  queryOptions({
    queryKey: queryKeys.record.meetingNote(clubId, meetingId),
    queryFn: () => getMeetingNote(clubId, meetingId),
    retry: false,
  });

// 쪽을 이어 받는 사이에 새 글이 생기면 같은 행이 두 쪽에 들 수 있다
const selectMyRecords = ({ pages }: InfiniteData<Awaited<ReturnType<typeof getMyRecords>>>): MyRecordItemResponse[] => {
  const myRecordById = new Map<string, MyRecordItemResponse>();
  for (const myRecord of pages.flatMap(({ list }) => list)) {
    const id = `${myRecord.recordId}-${myRecord.answerId}`;
    if (!myRecordById.has(id)) myRecordById.set(id, myRecord);
  }
  return [...myRecordById.values()];
};

// 회차가 시작해 참석한 회차가 되는 것은 서버만 알아서, 내 기록의 조회는 모두 화면을 열 때마다 다시 받는다
export const myRecordsQueryOptions = (params: Pick<MyRecordSearchRequest, 'clubId'>) =>
  infiniteQueryOptions({
    queryKey: queryKeys.record.myRecords(params),
    queryFn: ({ pageParam }) => getMyRecords({ ...params, page: pageParam }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: ({ pagination }) => (pagination.page < pagination.totalPage ? pagination.page + 1 : undefined),
    retry: false,
    refetchOnMount: 'always',
  });

export const myRecordSummaryQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.record.myRecordSummary(),
    queryFn: getMyRecordSummary,
    retry: false,
    refetchOnMount: 'always',
  });

export const readingStatisticsQueryOptions = (year: number) =>
  queryOptions({
    queryKey: queryKeys.record.readingStatistics(year),
    queryFn: () => getReadingStatistics({ year }),
    retry: false,
    refetchOnMount: 'always',
  });

export const bookRecordQueryOptions = (meetingId: number) =>
  queryOptions({
    queryKey: queryKeys.record.bookRecord(meetingId),
    queryFn: () => getBookRecord(meetingId),
    retry: false,
    refetchOnMount: 'always',
  });

export const leftClubRecordQueryOptions = (recordId: number) =>
  queryOptions({
    queryKey: queryKeys.record.leftClubRecord(recordId),
    queryFn: () => getLeftClubRecord(recordId),
    retry: false,
    refetchOnMount: 'always',
  });

// 재조회 주기는 회차 상세만 준다. 쓰기 화면은 폼을 연 때의 종류를 지키므로 주기를 받으면 의미 없는 요청만 는다
export const useRecords = (clubId: number, meetingId: number, options: RefetchOptions = {}) =>
  useQuery({ ...recordsQueryOptions(clubId, meetingId), refetchInterval: options.refetchInterval });

export const useRecord = (clubId: number, recordId: number) => useQuery(recordQueryOptions(clubId, recordId));

export const useRecordComments = (clubId: number, recordId: number) =>
  useQuery(recordCommentsQueryOptions(clubId, recordId));

export const useMeetingNote = (clubId: number, meetingId: number) =>
  useQuery(meetingNoteQueryOptions(clubId, meetingId));

export const useMyRecords = (params: Pick<MyRecordSearchRequest, 'clubId'> = {}) => {
  const queryClient = useQueryClient();
  const options = myRecordsQueryOptions(params);
  const query = useInfiniteQuery({ ...options, select: selectMyRecords });

  // 쪽을 이어 받는 사이에 글이 지워지면 뒤의 줄이 앞 쪽으로 당겨져 빠지므로, 전체 수가 달라졌으면 한 번만 처음부터 다시 받는다
  const fetchNextPage = async () => {
    const result = await query.fetchNextPage();
    const pages = queryClient.getQueryData(options.queryKey)?.pages ?? [];
    const isTotalChanged = new Set(pages.map(({ pagination }) => pagination.total)).size > 1;
    if (!isTotalChanged) return result;
    void queryClient.invalidateQueries({ queryKey: queryKeys.record.myRoot() });
    return query.refetch({ cancelRefetch: false });
  };

  return { ...query, fetchNextPage };
};

export const useMyRecordSummary = () => useQuery(myRecordSummaryQueryOptions());

export const useReadingStatistics = (year: number) => useQuery(readingStatisticsQueryOptions(year));

export const useBookRecord = (meetingId: number) => useQuery(bookRecordQueryOptions(meetingId));

export const useLeftClubRecord = (recordId: number) => useQuery(leftClubRecordQueryOptions(recordId));

// 내보내진 뒤에도 앞서 받은 다른 모임원의 글이 캐시에 남는다. 화면이 보고 있는 기록 조회는 removeQueries 나 resetQueries 로 지우면 다시 나가므로 값만 비운다
const useRemoveRecordQueriesOnClubMemberRequired = (
  clubId: number,
  recordId: number,
  isClubMemberRequired: boolean
): void => {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!isClubMemberRequired) return;
    const recordQuery = queryClient.getQueryCache().find({ queryKey: queryKeys.record.byId(clubId, recordId) });
    if (recordQuery !== undefined) {
      const { dataUpdateCount, errorUpdateCount } = recordQuery.state;
      recordQuery.reset();
      // reset 은 받은 횟수도 0 으로 돌린다. 그대로 두면 isFetchedAfterMount 가 다음 거부를 앞 화면이 남긴 것으로 본다
      recordQuery.setState({ dataUpdateCount, errorUpdateCount });
    }
    queryClient.removeQueries({ queryKey: queryKeys.record.comments(clubId, recordId) });
  }, [clubId, recordId, isClubMemberRequired, queryClient]);
};

export const useIsRecordClubMemberRequired = (clubId: number, recordId: number): boolean => {
  const { data: record, error, isFetchedAfterMount } = useRecord(clubId, recordId);
  const [isClubMemberRequired, setIsClubMemberRequired] = useState(false);

  // 앞 화면이 남긴 오류로 판정하면 그사이 다시 모임원이 된 사람을 막고, 값을 비우며 방금 보낸 조회까지 끊는다
  const isRejected = isFetchedAfterMount && isClubMemberRequiredError(error);
  // 값을 비우면 오류도 함께 비므로, 읽던 화면이 사라지지 않게 새 답이 올 때까지 판정을 지킨다
  const isAccepted = !isRejected && (record !== undefined || isRecordNotFoundError(error));
  if (isRejected && !isClubMemberRequired) setIsClubMemberRequired(true);
  if (isAccepted && isClubMemberRequired) setIsClubMemberRequired(false);

  useRemoveRecordQueriesOnClubMemberRequired(clubId, recordId, isRejected);

  return isClubMemberRequired;
};

// 낡음 표시와 떠난 화면이 보낸 저장은 조회 결과에 없어 부르는 때의 캐시에서 읽는다
export const useIsMeetingNoteOutdated = (clubId: number, meetingId: number) => {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.record.meetingNote(clubId, meetingId);
  return (): boolean => {
    const noteState = queryClient.getQueryState(queryKey);
    const isRefetchRequired = noteState?.fetchStatus !== 'idle' || noteState.isInvalidated;
    return isRefetchRequired || queryClient.isMutating({ mutationKey: queryKey }) > 0;
  };
};

// 저장보다 먼저 떠난 조회의 응답을 받지 않게, 진행 중인 저장은 기다리고 돌던 조회는 끊는다
export const useRefetchMeetingNote = (clubId: number, meetingId: number) => {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.record.meetingNote(clubId, meetingId);
  return async (): Promise<MeetingNoteResponse> => {
    await waitForMutation(queryClient, queryKey);
    await queryClient.cancelQueries({ queryKey });
    return queryClient.fetchQuery({
      ...meetingNoteQueryOptions(clubId, meetingId),
      staleTime: 0,
      networkMode: 'always',
    });
  };
};

const getRecordCommentChangeQueryKeyList = (clubId: number): QueryKey[] => [
  queryKeys.record.listRoot(clubId),
  queryKeys.club.clubHome(clubId),
];

const getRecordChangeQueryKeyList = (clubId: number): QueryKey[] => [
  ...getRecordCommentChangeQueryKeyList(clubId),
  queryKeys.record.meetingNoteRoot(clubId),
  queryKeys.record.myRoot(),
];

// 화면의 조회가 바뀌면 누른 자리가 사라져 mutate 에 준 실패 콜백이 불리지 않을 수 있으므로 다시 받기를 기다리지 않는다
const useRefetchOnRecordRejected = (clubId: number, screenQueryKey: QueryKey) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  return (error: unknown): void => {
    if (isClubClosedError(error) || isClubMemberRequiredError(error)) {
      return void invalidateQueryKeyList([
        queryKeys.club.byId(clubId),
        queryKeys.club.announcements(clubId),
        queryKeys.vote.clubRoot(clubId),
        queryKeys.photo.clubRoot(clubId),
        queryKeys.chat.clubRoot(clubId),
        queryKeys.chat.unreadCounts(),
        screenQueryKey,
      ]);
    }
    if (isRecordNotFoundError(error) || isMeetingNotFoundError(error)) {
      return void invalidateQueryKeyList([screenQueryKey]);
    }
    // 바로 다시 받으면 쓸 수 없게 된 화면이 쓰던 글을 치우므로 낡음 표시만 한다. 결과를 모르는 요청도 저장됐을 수 있다
    void queryClient.invalidateQueries({ queryKey: screenQueryKey, refetchType: 'none' });
  };
};

// 이미 지워진 것을 지우면 없다는 코드로 돌아온다. 지워진 것은 같으므로 성공으로 본다
const deleteOnce = async (
  requestDelete: () => Promise<void>,
  isAlreadyDeletedError: (error: unknown) => boolean
): Promise<void> => {
  try {
    await requestDelete();
  } catch (error) {
    if (!isAlreadyDeletedError(error)) throw error;
  }
};

export const useRegisterRecord = (clubId: number, meetingId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = recordsQueryOptions(clubId, meetingId);
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKey);
  const removeMyRecordQueriesOnMyRecordChange = useRemoveMyRecordQueriesOnMyRecordChange();
  const isScreenLeftRef = useRef(false);
  useEffect(() => {
    isScreenLeftRef.current = false;
    return () => {
      isScreenLeftRef.current = true;
    };
  }, []);

  return useMutation({
    mutationFn: (body: RecordRegisterRequest) => registerRecord(clubId, meetingId, body),
    // 이동이 끝날 때까지 쓰기 화면의 목록을 다시 받지 않고, 옮겨 간 회차 상세가 옛 목록을 그리지 않게 화면을 떠날 때 지운다
    onSuccess: async () => {
      removeMyRecordQueriesOnMyRecordChange();
      void invalidateQueryKeyList([
        queryKeys.club.clubHome(clubId),
        queryKeys.club.meetingsRoot(clubId),
        queryKeys.club.bookshelfRoot(clubId),
        queryKeys.record.meetingNote(clubId, meetingId),
        queryKeys.record.myRoot(),
      ]);
      // 올리는 중에 떠났으면 먼저 열린 회차 상세가 옛 목록을 보고 있을 수 있다
      if (isScreenLeftRef.current) {
        queryClient.removeQueries({ queryKey, type: 'inactive' });
        return void invalidateQueryKeyList([queryKey]);
      }
      await queryClient.cancelQueries({ queryKey });
      await queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
      removeQueriesOnScreenLeave(queryClient, [queryKey]);
    },
    onError: refetchOnRecordRejected,
  });
};

interface RecordUpdateVariables {
  body: RecordUpdateRequest;
  // 저장된 기록이 body 와 같으면 null, 다르면 저장된 질문의 ID 로 맞춘 body 를 돌려준다
  matchUnsavedBody: (savedRecord: RecordResponse) => RecordUpdateRequest | null;
}

export const useUpdateRecord = (clubId: number, recordId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = recordQueryOptions(clubId, recordId);
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKey);
  const removeMyRecordQueriesOnMyRecordChange = useRemoveMyRecordQueriesOnMyRecordChange();
  const isResultUnknownRef = useRef(false);

  // 진행 중이던 조회는 저장 전의 글일 수 있고, 연결이 끊긴 동안의 조회는 실패하지 않고 멈춰 있어서 캐시를 거치지 않는다
  const readSavedRecord = async (): Promise<RecordResponse> => {
    const savedRecord = await getRecord(clubId, recordId);
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, savedRecord);
    return savedRecord;
  };

  const updateRecordWithResultCheck = async ({ body, matchUnsavedBody }: RecordUpdateVariables): Promise<void> => {
    // 결과를 모르는 저장은 다시 읽은 뒤에 늦게 끝날 수도 있어서, 그 뒤의 저장은 늘 다시 읽고 낸다
    const unsavedBody = isResultUnknownRef.current ? matchUnsavedBody(await readSavedRecord()) : body;
    if (unsavedBody === null) return;
    try {
      await updateRecord(clubId, recordId, unsavedBody);
    } catch (error) {
      if (!isUnknownResultError(error)) throw error;
      isResultUnknownRef.current = true;
      if (matchUnsavedBody(await readSavedRecord()) !== null) throw error;
    }
  };

  return useMutation({
    mutationFn: updateRecordWithResultCheck,
    // 이동한 상세가 고치기 전의 글을 먼저 그리지 않게 기록 조회를 기다린다
    onSuccess: () => {
      removeMyRecordQueriesOnMyRecordChange();
      return invalidateQueryKeyList([queryKey, ...getRecordChangeQueryKeyList(clubId)], [queryKey]);
    },
    onError: refetchOnRecordRejected,
  });
};

export const useDeleteRecord = (clubId: number, recordId: number) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = recordQueryOptions(clubId, recordId);
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKey);
  const mutation = useMutation({
    mutationFn: () => deleteOnce(() => deleteRecord(clubId, recordId), isRecordNotFoundError),
    onSuccess: () => {
      removeQueriesOnScreenLeave(queryClient, [queryKey, queryKeys.record.comments(clubId, recordId)]);
      // 낡음 표시만 하면 옮겨 간 회차 상세와 모임 홈이 다시 받는 동안 지운 기록을 그린다
      for (const changedQueryKey of getRecordChangeQueryKeyList(clubId)) {
        queryClient.removeQueries({ queryKey: changedQueryKey, type: 'inactive' });
      }
      void invalidateQueryKeyList([
        ...getRecordChangeQueryKeyList(clubId),
        queryKeys.club.meetingsRoot(clubId),
        queryKeys.club.bookshelfRoot(clubId),
      ]);
    },
    onError: refetchOnRecordRejected,
  });
  // 지운 뒤 회차 상세로 옮겨 가는 동안에도 지우는 중으로 둔다
  return { ...mutation, isDeleting: mutation.isPending || mutation.isSuccess };
};

export const useRegisterRecordAnswer = (clubId: number, recordId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = recordQueryOptions(clubId, recordId);
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKey);
  const removeMyRecordQueriesOnMyRecordChange = useRemoveMyRecordQueriesOnMyRecordChange();
  return useMutation({
    mutationFn: ({ questionId, ...body }: RecordAnswerRequest & { questionId: number }) =>
      registerRecordAnswer(clubId, recordId, questionId, body),
    onSuccess: () => {
      removeMyRecordQueriesOnMyRecordChange();
      return invalidateQueryKeyList([queryKey, ...getRecordChangeQueryKeyList(clubId)], [queryKey]);
    },
    onError: (error) => {
      if (isRecordQuestionNotFoundError(error)) return void invalidateQueryKeyList([queryKey]);
      refetchOnRecordRejected(error);
    },
  });
};

export const useUpdateRecordAnswer = (clubId: number, recordId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = recordQueryOptions(clubId, recordId);
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKey);
  const removeMyRecordQueriesOnMyRecordChange = useRemoveMyRecordQueriesOnMyRecordChange();
  return useMutation({
    mutationFn: ({ answerId, ...body }: RecordAnswerRequest & { answerId: number }) =>
      updateRecordAnswer(clubId, recordId, answerId, body),
    onSuccess: () => {
      removeMyRecordQueriesOnMyRecordChange();
      return invalidateQueryKeyList(
        [queryKey, queryKeys.record.meetingNoteRoot(clubId), queryKeys.record.myRoot()],
        [queryKey]
      );
    },
    onError: (error) => {
      if (isRecordAnswerNotFoundError(error)) return void invalidateQueryKeyList([queryKey]);
      refetchOnRecordRejected(error);
    },
  });
};

export const useDeleteRecordAnswer = (clubId: number, recordId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = recordQueryOptions(clubId, recordId);
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKey);
  const removeMyRecordQueriesOnMyRecordChange = useRemoveMyRecordQueriesOnMyRecordChange();
  return useMutation({
    mutationFn: (answerId: number) =>
      deleteOnce(() => deleteRecordAnswer(clubId, recordId, answerId), isRecordAnswerNotFoundError),
    onSuccess: () => {
      removeMyRecordQueriesOnMyRecordChange();
      return invalidateQueryKeyList([queryKey, ...getRecordChangeQueryKeyList(clubId)], [queryKey]);
    },
    onError: refetchOnRecordRejected,
  });
};

// 댓글이 거부된 까닭(끝난 모임·지워진 기록)은 기록 조회가 화면에 보이므로 거부되면 기록을 다시 받는다
export const useRegisterRecordComment = (clubId: number, recordId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKeys.record.byId(clubId, recordId));
  const { queryKey } = recordCommentsQueryOptions(clubId, recordId);
  return useMutation({
    mutationFn: (body: RecordCommentRegisterRequest) => registerRecordComment(clubId, recordId, body),
    onSuccess: () => invalidateQueryKeyList([queryKey, ...getRecordCommentChangeQueryKeyList(clubId)], [queryKey]),
    onError: refetchOnRecordRejected,
  });
};

export const useDeleteRecordComment = (clubId: number, recordId: number) => {
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKeys.record.byId(clubId, recordId));
  const { queryKey } = recordCommentsQueryOptions(clubId, recordId);
  return useMutation({
    mutationFn: (commentId: number) =>
      deleteOnce(() => deleteRecordComment(clubId, recordId, commentId), isRecordCommentNotFoundError),
    onSuccess: () => invalidateQueryKeyList([queryKey, ...getRecordCommentChangeQueryKeyList(clubId)], [queryKey]),
    onError: refetchOnRecordRejected,
  });
};

// onSaved 는 서버가 저장한 때, mutate 의 onSuccess 는 노트까지 다시 받은 때에 불린다
export const useUpdateMeetingNoteSummary = (
  clubId: number,
  meetingId: number,
  { onSaved }: { onSaved: () => void }
) => {
  const queryClient = useQueryClient();
  const invalidateQueryKeyList = useInvalidateQueryKeyList();
  const { queryKey } = meetingNoteQueryOptions(clubId, meetingId);
  const refetchOnRecordRejected = useRefetchOnRecordRejected(clubId, queryKey);
  return useMutation({
    mutationKey: queryKey,
    // 오프라인에서 연결을 기다리면 입력칸이 잠긴 채 남으므로 바로 보내 결과 모름으로 끝낸다
    networkMode: 'always',
    mutationFn: (body: MeetingNoteSummaryUpdateRequest) => updateMeetingNoteSummary(clubId, meetingId, body),
    onSuccess: () => {
      onSaved();
      return invalidateQueryKeyList([queryKey]);
    },
    onError: (error) => {
      if (isForbiddenError(error)) {
        return void invalidateQueryKeyList([...getMyMemberRoleQueryKeyList(clubId), queryKey]);
      }
      if (!isUnknownResultError(error)) return refetchOnRecordRejected(error);
      // 이미 돌던 조회는 저장 전의 글을 받아 와 낡음 표시를 지울 수 있어 먼저 끊는다
      void queryClient.cancelQueries({ queryKey });
      refetchOnRecordRejected(error);
      // 처음 받던 조회는 끊기면 저절로 다시 나가지 않아 화면이 불러오는 중에 멈춘다
      void queryClient.refetchQueries({ queryKey, type: 'active', predicate: ({ state }) => state.data === undefined });
    },
  });
};
