import { useEffect, useRef, useState } from 'react';

import type { UseQueryResult } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { useToast } from '@/components/common/toast/use-toast';
import { ROUTES } from '@/constants/routes';
import { useClub } from '@/hooks/queries/club/use-club-queries';
import { useCleanUpOnClubClosed } from '@/hooks/queries/club/use-meeting-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_CLOSED_MESSAGE,
  isClubNotFoundError,
  isMeetingNotFoundError,
  type ClubResponse,
  type MeetingResponse,
} from '@/services/club';

type ClubCheckResult = 'CLUB_CLOSED' | 'MEETING_NOT_FOUND' | 'CLUB_INACCESSIBLE';

interface PreparingMeetingNotFoundOptions {
  clubId: number;
  meetingId: number;
  meeting: Pick<UseQueryResult<MeetingResponse>, 'data' | 'error'>;
  // 보낸 요청의 결과를 기다리거나 다른 화면으로 옮겨 가는 동안이다. 이때는 다시 받은 상세가 아니라 그 결과가 화면을 정한다
  isScreenKept: boolean;
}

// 접근할 수 없는 모임(200003)은 ClubFrame 이, 끝난 세션은 SessionGuard 가 화면을 정하므로 없는 페이지로 덮지 않는다
const toClubCheckResult = ({ data, error }: Pick<UseQueryResult<ClubResponse>, 'data' | 'error'>): ClubCheckResult => {
  if (isClubNotFoundError(error) || isUnauthorizedError(error)) return 'CLUB_INACCESSIBLE';
  return error === null && data?.clubClosed ? 'CLUB_CLOSED' : 'MEETING_NOT_FOUND';
};

// 모임을 끝내도, 회차만 지워도 준비 중 회차의 상세는 똑같이 200015 다. 보고 있던 준비 중 회차가 없어지면 모임 조회를 새로 받아 둘을 가른다
export const usePreparingMeetingNotFound = ({
  clubId,
  meetingId,
  meeting: { data: meeting, error },
  isScreenKept,
}: PreparingMeetingNotFoundOptions) => {
  const router = useRouter();
  const { showToast } = useToast();
  const { refetch: refetchClub, fetchStatus: clubFetchStatus } = useClub(clubId);
  const cleanUpOnClubClosed = useCleanUpOnClubClosed(clubId, meetingId);
  const [hasSeenPreparingMeeting, setHasSeenPreparingMeeting] = useState(false);
  const [clubCheckResult, setClubCheckResult] = useState<ClubCheckResult | null>(null);
  const [isLeavingToClubHome, setIsLeavingToClubHome] = useState(false);
  const isLeavingToClubHomeRef = useRef(false);

  const isMissing = isMeetingNotFoundError(error);
  const isPreparing = meeting?.meetingStat === 'PREPARING';
  // 전에 200015 를 받은 캐시로 다시 연 화면은 처음부터 없는 회차를 연 것과 같다
  if (!hasSeenPreparingMeeting && isPreparing && !isMissing) setHasSeenPreparingMeeting(true);

  const isMissingShown = isMissing && !isScreenKept && !isLeavingToClubHome;
  const isClubCheckNeeded = isMissingShown && isPreparing && hasSeenPreparingMeeting;
  const isClubClosedChecked = isClubCheckNeeded && clubCheckResult === 'CLUB_CLOSED';
  // 연결이 끊기면 모임 조회가 실패하지 않고 멈춘 채 기다린다
  const isMeetingNotFound =
    isMissingShown &&
    (!isClubCheckNeeded || clubCheckResult === 'MEETING_NOT_FOUND' || clubFetchStatus === 'paused');

  // 상세의 주기 재조회가 200015 를 또 받아도 모임 조회를 다시 시작하지 않는다. 다시 시작하면 늦은 응답이 끝내 쓰이지 못한다
  useEffect(() => {
    if (!isClubCheckNeeded) return;
    let isIgnored = false;
    void refetchClub().then((club) => {
      if (!isIgnored) setClubCheckResult(toClubCheckResult(club));
    });
    return () => {
      isIgnored = true;
    };
  }, [isClubCheckNeeded, refetchClub]);

  // 판정과 보낸 요청의 200039 가 함께 와도 토스트와 이동은 한 번이다
  const leaveToClubHome = () => {
    if (isLeavingToClubHomeRef.current) return;
    isLeavingToClubHomeRef.current = true;
    setIsLeavingToClubHome(true);
    router.replace(ROUTES.CLUB_HOME(clubId));
    showToast({ message: CLUB_CLOSED_MESSAGE });
  };

  // 판정이 온 순간 보낸 요청이 있으면 그 결과를 따르도록, 응답을 받은 자리가 아니라 렌더를 거친 뒤에 옮긴다
  useEffect(() => {
    if (!isClubClosedChecked) return;
    cleanUpOnClubClosed();
    leaveToClubHome();
  }, [isClubClosedChecked]);

  return { isMeetingNotFound, isLeavingToClubHome, leaveToClubHome };
};
