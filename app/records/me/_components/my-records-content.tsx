'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useMyRecords, useMyRecordSummary } from '@/hooks/queries/record/use-record-queries';
import { focusFirst } from '@/hooks/use-focus-after-render';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { isUnauthorizedError } from '@/services/auth';

import { MY_RECORDS_ID } from '../constants';
import { MyRecordsView } from './my-records-view';

// 401 은 로그인으로 보내는 중이라 실패로 그리지 않는다
const isFailedQuery = ({ data, error }: { data: unknown; error: unknown }): boolean =>
  data === undefined && error !== null && !isUnauthorizedError(error);

export function MyRecordsContent() {
  const { showToast } = useToast();
  const [chosenClubId, setChosenClubId] = useState<number | null>(null);
  const myRecordSummary = useMyRecordSummary();
  // 고른 모임의 글을 모두 지우면 칩이 사라지므로 전체 모임으로 돌아간다
  const isChosenClubListed = myRecordSummary.data?.clubList.some(({ clubId }) => clubId === chosenClubId) ?? false;
  const selectedClubId = isChosenClubListed ? chosenClubId : null;
  const { data, error, hasNextPage, isFetching, isRefetchError, fetchNextPage, refetch } = useMyRecords(
    selectedClubId === null ? {} : { clubId: selectedClubId }
  );
  const [morePending, setMorePending] = useState<{ clubId: number | null } | null>(null);
  const isMorePending = morePending !== null && morePending.clubId === selectedClubId;
  const shownRowIdListRef = useRef<string[]>([]);
  const selectedClubIdRef = useRef(selectedClubId);

  useEffect(() => {
    selectedClubIdRef.current = selectedClubId;
  }, [selectedClubId]);

  // 마지막 쪽을 받으면 누른 [더 보기] 가 사라지므로 초점을 새로 보인 첫 기록으로 옮긴다
  const rememberMoreButton = useReturnFocus(isMorePending, () => {
    const nextRowId = data?.map(MY_RECORDS_ID.ROW).find((rowId) => !shownRowIdListRef.current.includes(rowId));
    focusFirst([nextRowId, MY_RECORDS_ID.LIST].map((id) => (id === undefined ? null : document.getElementById(id))));
  });

  const handleMoreClick = async (event: MouseEvent<HTMLButtonElement>) => {
    const pending = { clubId: selectedClubId };
    rememberMoreButton(event);
    shownRowIdListRef.current = (data ?? []).map(MY_RECORDS_ID.ROW);
    setMorePending(pending);
    // fetchNextPage 는 돌고 있는 다시 받기를 끊어 첫 쪽을 옛 값으로 남기므로 전체를 먼저 다시 받는다
    const refetched = isFetching || isRefetchError ? await refetch({ cancelRefetch: false }) : null;
    // 기다리는 사이 다른 모임을 골랐으면 fetchNextPage 가 새로 고른 모임의 다음 쪽을 받는다
    const isClubChanged = selectedClubIdRef.current !== pending.clubId;
    const result = isClubChanged || refetched?.isError ? refetched : await fetchNextPage();
    setMorePending((current) => (current === pending ? null : current));
    if (!isClubChanged && result?.isError && !isUnauthorizedError(result.error)) {
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    }
  };

  return (
    <MyRecordsView
      myRecordSummary={myRecordSummary.data ?? null}
      isMyRecordSummaryFailed={isFailedQuery(myRecordSummary)}
      selectedClubId={selectedClubId}
      myRecordList={data ?? null}
      isMyRecordListFailed={isFailedQuery({ data, error })}
      hasNextPage={hasNextPage}
      isMorePending={isMorePending}
      onMyRecordSummaryRetry={() => void myRecordSummary.refetch()}
      onMyRecordListRetry={() => void refetch()}
      onClubChange={setChosenClubId}
      onMoreClick={(event) => void handleMoreClick(event)}
    />
  );
}
