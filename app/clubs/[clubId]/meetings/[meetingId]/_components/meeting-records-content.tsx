'use client';

import { useEffect } from 'react';

import { useRecords } from '@/hooks/queries/record/use-record-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError, isMeetingNotFoundError } from '@/services/club';

import { MEETING_REFETCH_INTERVAL_MS } from '../../constants';
import type { MeetingRecordsContentProps } from '../types';
import { MeetingView } from './meeting-view';

const REFETCH_OPTIONS = { refetchInterval: MEETING_REFETCH_INTERVAL_MS } as const;

// 준비 중 회차의 기록 조회는 200015 다. 회차 상태를 안 뒤에만 부르려고 회차 조회와 컴포넌트를 나눴다
export function MeetingRecordsContent({ onMeetingRefetch, ...viewProps }: MeetingRecordsContentProps) {
  const { data, error, errorUpdatedAt, isPending, refetch } = useRecords(
    viewProps.clubId,
    viewProps.meeting.meetingId,
    REFETCH_OPTIONS
  );
  const isMeetingInaccessible = isClubMemberRequiredError(error) || isMeetingNotFoundError(error);
  const inaccessibleDtm = isMeetingInaccessible ? errorUpdatedAt : 0;

  // 없는 회차와 모임원 전용 화면은 회차 조회가 정한다. 기록 조회가 먼저 알았으면 회차를 다시 받아 그 화면으로 바꾼다
  useEffect(() => {
    if (inaccessibleDtm > 0) onMeetingRefetch();
  }, [inaccessibleDtm, onMeetingRefetch]);

  return (
    <MeetingView
      {...viewProps}
      records={data ?? null}
      isRecordsPending={isPending || isMeetingInaccessible || isUnauthorizedError(error)}
      onRecordsRetry={() => void refetch()}
    />
  );
}
