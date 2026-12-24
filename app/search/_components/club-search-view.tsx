import { ClubSearchCard } from '@/components/common/club-search-card/club-search-card';
import { SearchField } from '@/components/common/search-field/search-field';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DEFAULT_CLUB_SEARCH_REQUEST } from '@/services/club';

import {
  CLUB_SEARCH_QUERY_MAX_LENGTH,
  CLUB_SEARCH_QUERY_MIN_LENGTH,
  CLUB_SEARCH_TEXT,
  CLUB_TYPE_TAB_OPTION_LIST,
} from '../constants';
import type { ClubSearchClubTypeTab, ClubSearchViewProps } from '../types';
import { ClubSearchEmpty } from './club-search-empty';
import { ClubSearchFilterBar } from './club-search-filter-bar';
import { ClubSearchPagination } from './club-search-pagination';

const ALL_CLUB_TYPE_TAB = 'ALL' satisfies ClubSearchClubTypeTab;

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:pt-14 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
  tabs: 'gap-8',
  head: 'flex flex-col gap-6',
  title: 'text-heading-24-bold text-text-primary md:text-heading-32-bold',
  body: 'flex flex-col gap-8',
  list: '@container flex flex-col gap-5',
  cardGrid: 'grid grid-cols-1 gap-4 @min-[768px]:grid-cols-2 @min-[1200px]:grid-cols-3',
} as const;

const CARD_SKELETON_COUNT = 6;

const isClubTypeTab = (value: string): value is ClubSearchClubTypeTab =>
  CLUB_TYPE_TAB_OPTION_LIST.some((option) => option.value === value);

export function ClubSearchView({
  request,
  regionList,
  clubList,
  total,
  totalPage,
  isFailed,
  onQuerySubmit,
  onRegionChange,
  onConditionChange,
  onPageChange,
  onFilterClear,
  onRetry,
}: ClubSearchViewProps) {
  const query = request.query ?? '';

  const handleQuerySubmit = (nextQuery: string) => {
    if (nextQuery === '') return onQuerySubmit(undefined);
    if (nextQuery.length >= CLUB_SEARCH_QUERY_MIN_LENGTH) onQuerySubmit(nextQuery);
  };

  const renderList = () => {
    if (isFailed) return <SectionFailed onRetry={onRetry} />;
    if (clubList === undefined) {
      return <SectionSkeleton variant="card" count={CARD_SKELETON_COUNT} itemListClassName={styles.cardGrid} />;
    }
    if (total === 0) return <ClubSearchEmpty onFilterClear={onFilterClear} />;
    return (
      <ul className={styles.cardGrid}>
        {clubList.map((club) => (
          <li key={club.clubId}>
            <ClubSearchCard club={club} media="photo" />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <Tabs
          value={request.clubType ?? ALL_CLUB_TYPE_TAB}
          onValueChange={(value) => {
            if (isClubTypeTab(value)) onConditionChange({ clubType: value === ALL_CLUB_TYPE_TAB ? undefined : value });
          }}
          className={styles.tabs}
        >
          <div className={styles.head}>
            <h1 className={styles.title}>{CLUB_SEARCH_TEXT.TITLE}</h1>
            {/* 주소의 검색어가 바뀌면(필터 지우기 등) 입력칸을 그 값으로 다시 그린다 */}
            <SearchField
              key={query}
              initialQuery={query}
              maxLength={CLUB_SEARCH_QUERY_MAX_LENGTH}
              aria-label={CLUB_SEARCH_TEXT.SEARCH_LABEL}
              placeholder={CLUB_SEARCH_TEXT.SEARCH_PLACEHOLDER}
              onQuerySubmit={handleQuerySubmit}
            />
            <TabsList>
              {CLUB_TYPE_TAB_OPTION_LIST.map(({ value, label }) => (
                <TabsTrigger key={value} value={value}>
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent value={request.clubType ?? ALL_CLUB_TYPE_TAB} className={styles.body}>
            <div className={styles.list}>
              <ClubSearchFilterBar
                request={request}
                regionList={regionList}
                total={clubList === undefined || isFailed ? undefined : total}
                onRegionChange={onRegionChange}
                onConditionChange={onConditionChange}
              />
              {renderList()}
            </div>
            {clubList !== undefined && total > 0 && !isFailed && (
              <ClubSearchPagination
                page={request.page ?? DEFAULT_CLUB_SEARCH_REQUEST.page}
                totalPage={totalPage}
                onPageChange={onPageChange}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
