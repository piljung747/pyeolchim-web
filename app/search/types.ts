import type { ClubSearchItemResponse, ClubSearchRequest, ClubType, RegionResponse } from '@/services/club';

export type ClubSearchClubTypeTab = ClubType | 'ALL';

// 지역과 온라인은 한 select 에서 하나만 고르므로 세 칸을 함께 바꾼다
export type ClubSearchRegion = Pick<ClubSearchRequest, 'sidoName' | 'sigunguName' | 'online'>;

export interface ClubSearchContentProps {
  hasSessionMarker: boolean;
}

export interface ClubSearchViewProps {
  request: ClubSearchRequest;
  regionList: RegionResponse[] | undefined;
  clubList: ClubSearchItemResponse[] | undefined;
  total: number;
  totalPage: number;
  isFailed: boolean;
  onQuerySubmit: (query: string | undefined) => void;
  onRegionChange: (region: ClubSearchRegion) => void;
  onConditionChange: (condition: ClubSearchRequest) => void;
  onPageChange: (page: number) => void;
  onFilterClear: () => void;
  onRetry: () => void;
}

export interface ClubSearchFilterBarProps {
  request: ClubSearchRequest;
  regionList: RegionResponse[] | undefined;
  total: number | undefined;
  onRegionChange: (region: ClubSearchRegion) => void;
  onConditionChange: (condition: ClubSearchRequest) => void;
}

export interface ClubSearchEmptyProps {
  onFilterClear: () => void;
}

export interface ClubSearchPaginationProps {
  page: number;
  totalPage: number;
  onPageChange: (page: number) => void;
}
