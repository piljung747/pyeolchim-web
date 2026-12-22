import type { KeyboardEvent } from 'react';

import { ClubSearchCard } from '@/components/common/club-search-card/club-search-card';
import { SearchIcon } from '@/components/common/icons/search-icon';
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
  searchBox:
    'flex h-13 items-center gap-2.5 rounded-lg border border-border-strong bg-bg-page px-5 focus-within:border-border-focus focus-within:ring-1 focus-within:ring-border-focus focus-within:ring-inset',
  searchIcon: 'shrink-0 text-icon-tertiary',
  searchInput:
    'h-full min-w-0 flex-1 bg-transparent text-label-16-regular text-text-primary outline-none placeholder:text-text-tertiary [&::-webkit-search-cancel-button]:appearance-none',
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

  // 한글 조합 중 Enter 는 글자 확정이다. 브라우저마다 조합이 끝나는 이벤트 순서가 달라 isComposing 과 229 를 함께 본다
  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    const nextQuery = event.currentTarget.value.trim();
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
            <div role="search" className={styles.searchBox}>
              <SearchIcon className={styles.searchIcon} />
              {/* 주소의 검색어가 바뀌면(필터 지우기 등) 입력칸을 그 값으로 다시 그린다 */}
              <input
                key={query}
                type="search"
                enterKeyHint="search"
                defaultValue={query}
                maxLength={CLUB_SEARCH_QUERY_MAX_LENGTH}
                aria-label={CLUB_SEARCH_TEXT.SEARCH_LABEL}
                placeholder={CLUB_SEARCH_TEXT.SEARCH_PLACEHOLDER}
                className={styles.searchInput}
                onKeyDown={handleSearchKeyDown}
              />
            </div>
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
