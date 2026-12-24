'use client';

import { useState } from 'react';

import { useBookshelf } from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import { isClubMemberRequiredError } from '@/services/club';

import { NotFoundView } from '../../../../_components/not-found-view';
import { ClubFrame } from '../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../constants';
import type { BookshelfContentProps, BookshelfViewType } from '../types';
import { BookshelfView } from './bookshelf-view';

export function BookshelfContent({ clubId }: BookshelfContentProps) {
  const [query, setQuery] = useState('');
  const [viewType, setViewType] = useState<BookshelfViewType>('cover');
  // ClubFrame 콜백 안에서만 읽은 속성은 TanStack 이 추적하지 않으므로 여기서 꺼낸다
  const { data: bookshelf, error, refetch } = useBookshelf(clubId, query);
  // 검색어마다 따로 조회하므로, 받는 동안과 실패한 뒤에도 도구 줄에 남길 전체 권수를 따로 둔다
  const [readBookCount, setReadBookCount] = useState<number | null>(null);
  if (bookshelf !== undefined && bookshelf.readBookCount !== readBookCount) setReadBookCount(bookshelf.readBookCount);

  if (isClubMemberRequiredError(error)) return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;

  // 401 은 로그인으로 보내는 중이라 실패로 그리지 않는다
  const isFailed = bookshelf === undefined && error !== null && !isUnauthorizedError(error);

  const handleQuerySubmit = (nextQuery: string) => {
    if (isFailed && nextQuery === query) void refetch();
    else setQuery(nextQuery);
  };

  return (
    <ClubFrame clubId={clubId} selectedTab="bookshelf">
      {() => (
        <BookshelfView
          clubId={clubId}
          query={query}
          viewType={viewType}
          readBookCount={readBookCount}
          bookshelfItemList={bookshelf?.bookshelfItemList ?? null}
          isFailed={isFailed}
          onQuerySubmit={handleQuerySubmit}
          onViewTypeChange={setViewType}
          onRetry={() => void refetch()}
        />
      )}
    </ClubFrame>
  );
}
