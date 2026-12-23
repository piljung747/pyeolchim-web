'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';

import { ROUTES } from '@/constants/routes';
import { useHasSession } from '@/features/auth';
import { useRegions, useSearchClubs, useSearchPublicClubs } from '@/hooks/queries/club/use-club-queries';
import { DEFAULT_CLUB_SEARCH_REQUEST, type ClubSearchRequest } from '@/services/club';

import type { ClubSearchContentProps, ClubSearchRegion } from '../types';
import {
  hasClubSearchCondition,
  toClubSearchCondition,
  toClubSearchHref,
  toClubSearchRequest,
  toValidRegion,
} from './club-search-condition';
import {
  readClubSearchRegionServerSnapshot,
  readClubSearchRegionSnapshot,
  saveClubSearchRegion,
  subscribeClubSearchRegion,
  toStoredClubSearchRegion,
} from './club-search-region-storage';
import { ClubSearchView } from './club-search-view';

export function ClubSearchContent({ hasSessionMarker }: ClubSearchContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasSession = useHasSession(hasSessionMarker);
  const regionsQuery = useRegions();
  const storedRegionSnapshot = useSyncExternalStore<string | null | undefined>(
    subscribeClubSearchRegion,
    readClubSearchRegionSnapshot,
    readClubSearchRegionServerSnapshot
  );

  // 저장한 지역은 로그인했고 주소에 찾기 조건이 하나도 없을 때만 기본으로 쓴다. 주소에는 싣지 않고 조회 조건에만 넣는다
  const isStoredRegionUsed = hasSession && !hasClubSearchCondition(searchParams);
  const isStoredRegionPending = isStoredRegionUsed && storedRegionSnapshot === undefined;
  const { sidoName, sigunguName, online, ...urlCondition } = toClubSearchCondition(searchParams);
  const regionCandidate: ClubSearchRegion = isStoredRegionUsed
    ? (toStoredClubSearchRegion(storedRegionSnapshot ?? null) ?? {})
    : { sidoName, sigunguName, online };

  // 지역 이름은 목록에 있어야 서버가 받으므로, 지역 조건이 있으면 목록을 받아 판정한 뒤에 조회한다
  const regionList = regionsQuery.data;
  const isRegionPending = regionCandidate.sidoName !== undefined && regionList === undefined;
  const region = regionList === undefined ? regionCandidate : toValidRegion(regionCandidate, regionList);
  const condition: ClubSearchRequest = { ...urlCondition, ...region };
  const request = toClubSearchRequest(condition);

  const isRequestable = !isStoredRegionPending && !isRegionPending;
  // 비로그인 방문에 401 과 리프레시 실패를 만들지 않으려고 로그인 찾기는 세션이 있을 때만 부른다
  const clubSearchQuery = useSearchClubs(request, { enabled: isRequestable && hasSession });
  const publicClubSearchQuery = useSearchPublicClubs(request, { enabled: isRequestable && !hasSession });
  const searchQuery = hasSession ? clubSearchQuery : publicClubSearchQuery;
  // enabled 는 받아 둔 캐시를 지우지 않으므로, 조건이 정해지기 전에 다른 조건의 결과가 보이지 않게 렌더 게이트를 함께 건다
  const clubSearch = isRequestable ? searchQuery.data : undefined;

  const isRegionFailed = isRegionPending && regionsQuery.isError;
  const isSearchFailed = isRequestable && clubSearch === undefined && searchQuery.isError;

  const replaceCondition = (nextCondition: ClubSearchRequest, { scroll = false }: { scroll?: boolean } = {}) => {
    router.replace(toClubSearchHref(nextCondition), { scroll });
  };

  // 보던 사이 모임이 빠져 마지막 쪽을 넘으면 서버는 빈 목록과 전체 수를 준다. 조건의 SSOT 인 주소의 쪽을 마지막 쪽으로 고치고, 고친 쪽도 넘으면 또 줄일 뿐이라 이동이 되풀이되지 않는다
  const lastPage = clubSearch?.pagination.totalPage ?? 0;
  const page = request.page ?? DEFAULT_CLUB_SEARCH_REQUEST.page;
  const isPageOverLast = clubSearch !== undefined && clubSearch.list.length === 0 && lastPage > 0 && page > lastPage;
  const lastPageHref = isPageOverLast ? toClubSearchHref({ ...condition, page: lastPage }) : undefined;
  useEffect(() => {
    if (lastPageHref !== undefined) router.replace(lastPageHref, { scroll: false });
  }, [lastPageHref, router]);

  const handleConditionChange = (patch: ClubSearchRequest) => {
    replaceCondition({ ...condition, ...patch, page: undefined });
  };

  const handleRegionChange = (nextRegion: ClubSearchRegion) => {
    if (nextRegion.online !== true) saveClubSearchRegion(nextRegion);
    handleConditionChange({ sidoName: nextRegion.sidoName, sigunguName: nextRegion.sigunguName, online: nextRegion.online });
  };

  // 저장한 지역이 기본 조건에 다시 들어오면 지우기가 아무것도 바꾸지 못하므로 저장한 지역도 함께 지운다
  const handleFilterClear = () => {
    saveClubSearchRegion({});
    router.replace(ROUTES.CLUB_SEARCH, { scroll: false });
  };

  const handleRetry = () => {
    if (isRegionFailed) void regionsQuery.refetch();
    if (isSearchFailed) void searchQuery.refetch();
  };

  return (
    <ClubSearchView
      request={request}
      regionList={regionList}
      clubList={isPageOverLast ? undefined : clubSearch?.list}
      total={clubSearch?.pagination.total ?? 0}
      totalPage={clubSearch?.pagination.totalPage ?? 0}
      isFailed={isRegionFailed || isSearchFailed}
      onQuerySubmit={(query) => handleConditionChange({ query })}
      onRegionChange={handleRegionChange}
      onConditionChange={handleConditionChange}
      onPageChange={(page) => replaceCondition({ ...condition, page }, { scroll: true })}
      onFilterClear={handleFilterClear}
      onRetry={handleRetry}
    />
  );
}
