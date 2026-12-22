import { ROUTES } from '@/constants/routes';
import {
  CLUB_TYPE_TEXT,
  DAY_OF_WEEK_TEXT,
  DEFAULT_CLUB_SEARCH_REQUEST,
  type ClubSearchRequest,
  type ClubType,
  type DayOfWeek,
  type RegionResponse,
} from '@/services/club';

import { CLUB_SEARCH_PAGE_MAX, CLUB_SEARCH_QUERY_MAX_LENGTH, CLUB_SEARCH_QUERY_MIN_LENGTH } from '../constants';
import type { ClubSearchRegion } from '../types';

type SearchParamsReader = Pick<URLSearchParams, 'get' | 'getAll' | 'has'>;

// 주소의 질의 이름은 서버 질의(ClubSearchRequest)와 같고, 이 순서로 주소에 싣는다
const CLUB_SEARCH_PARAM_LIST = [
  'query',
  'clubType',
  'sidoName',
  'sigunguName',
  'online',
  'dayOfWeekList',
  'recruitOpenOnly',
  'clubSort',
  'page',
] as const satisfies readonly (keyof ClubSearchRequest)[];

const PAGE_PATTERN = /^[1-9]\d*$/;

const toValidPage = (rawPage: string | null): number | undefined =>
  rawPage !== null && PAGE_PATTERN.test(rawPage) && Number(rawPage) <= CLUB_SEARCH_PAGE_MAX ? Number(rawPage) : undefined;

const isClubType = (value: string): value is ClubType => Object.hasOwn(CLUB_TYPE_TEXT, value);

const isDayOfWeek = (value: string): value is DayOfWeek => Object.hasOwn(DAY_OF_WEEK_TEXT, value);

export const hasClubSearchCondition = (searchParams: SearchParamsReader): boolean =>
  CLUB_SEARCH_PARAM_LIST.some((key) => searchParams.has(key));

export const toValidQuery = (rawQuery: string): string | undefined => {
  const query = rawQuery.trim();
  return query.length >= CLUB_SEARCH_QUERY_MIN_LENGTH && query.length <= CLUB_SEARCH_QUERY_MAX_LENGTH
    ? query
    : undefined;
};

// 서버가 900004 로 거부할 값(모르는 값, 지역과 온라인을 함께, 1 미만이거나 상한을 넘거나 정수가 아닌 쪽)은 버리고 기본값으로 읽는다. 지역 이름은 목록이 와야 판정하므로 여기서는 모양만 본다
export const toClubSearchCondition = (searchParams: SearchParamsReader): ClubSearchRequest => {
  const clubType = searchParams.get('clubType');
  const sidoName = searchParams.get('sidoName') || undefined;
  const sigunguName = sidoName === undefined ? undefined : searchParams.get('sigunguName') || undefined;
  const dayOfWeek = searchParams.getAll('dayOfWeekList').find(isDayOfWeek);
  return {
    query: toValidQuery(searchParams.get('query') ?? ''),
    clubType: clubType !== null && isClubType(clubType) ? clubType : undefined,
    sidoName,
    sigunguName,
    online: sidoName === undefined && searchParams.get('online') === 'true' ? true : undefined,
    dayOfWeekList: dayOfWeek === undefined ? undefined : [dayOfWeek],
    recruitOpenOnly: searchParams.get('recruitOpenOnly') === 'false' ? false : undefined,
    clubSort: searchParams.get('clubSort') === 'NEWEST' ? 'NEWEST' : undefined,
    page: toValidPage(searchParams.get('page')),
  };
};

// 조회 요청은 기본값을 채운 모양 하나로 보낸다. 빈 칸으로 보내면 같은 조건이 캐시 항목 둘로 갈린다
export const toClubSearchRequest = (condition: ClubSearchRequest): ClubSearchRequest => ({
  ...condition,
  online: condition.online ?? DEFAULT_CLUB_SEARCH_REQUEST.online,
  recruitOpenOnly: condition.recruitOpenOnly ?? DEFAULT_CLUB_SEARCH_REQUEST.recruitOpenOnly,
  clubSort: condition.clubSort ?? DEFAULT_CLUB_SEARCH_REQUEST.clubSort,
  page: condition.page ?? DEFAULT_CLUB_SEARCH_REQUEST.page,
});

// 목록에 없는 구는 버리고 시 · 도 전체로, 목록에 없는 시 · 도는 지역 전체로 읽는다
export const toValidRegion = (region: ClubSearchRegion, regionList: RegionResponse[]): ClubSearchRegion => {
  if (region.sidoName === undefined) return { online: region.online };
  const sido = regionList.find(({ sidoName }) => sidoName === region.sidoName);
  if (sido === undefined) return {};
  const sigunguName =
    region.sigunguName !== undefined && sido.sigunguNameList.includes(region.sigunguName)
      ? region.sigunguName
      : undefined;
  return { sidoName: sido.sidoName, sigunguName };
};

const toParamValueList = (key: (typeof CLUB_SEARCH_PARAM_LIST)[number], request: ClubSearchRequest): string[] => {
  switch (key) {
    case 'dayOfWeekList':
      return request.dayOfWeekList ?? [];
    case 'online':
      return request.online === true ? ['true'] : [];
    case 'recruitOpenOnly':
      return request.recruitOpenOnly === false ? ['false'] : [];
    case 'clubSort':
      return request.clubSort === undefined || request.clubSort === DEFAULT_CLUB_SEARCH_REQUEST.clubSort
        ? []
        : [request.clubSort];
    case 'page':
      return request.page === undefined || request.page === DEFAULT_CLUB_SEARCH_REQUEST.page ? [] : [String(request.page)];
    default: {
      const value = request[key];
      return value === undefined ? [] : [value];
    }
  }
};

// 기본값은 주소에 싣지 않는다. 그래야 기본 조건의 주소가 하나다
export const toClubSearchHref = (request: ClubSearchRequest): string => {
  const searchParams = new URLSearchParams();
  for (const key of CLUB_SEARCH_PARAM_LIST) {
    for (const value of toParamValueList(key, request)) searchParams.append(key, value);
  }
  const search = searchParams.toString();
  return search === '' ? ROUTES.CLUB_SEARCH : `${ROUTES.CLUB_SEARCH}?${search}`;
};
