import type { BookshelfItemResponse } from '@/services/club';

export type BookshelfViewType = 'cover' | 'list';

export interface BookshelfContentProps {
  clubId: number;
}

export interface BookshelfViewProps {
  clubId: number;
  query: string;
  viewType: BookshelfViewType;
  // 책장을 한 번도 받지 못했으면 null 이다
  readBookCount: number | null;
  // 지금 검색어의 책을 받지 못했으면 null 이다
  bookshelfItemList: BookshelfItemResponse[] | null;
  isFailed: boolean;
  onQuerySubmit: (query: string) => void;
  onViewTypeChange: (viewType: BookshelfViewType) => void;
  onRetry: () => void;
}

export interface BookshelfToolbarProps {
  readBookCount: number;
  viewType: BookshelfViewType;
  onQuerySubmit: (query: string) => void;
  onViewTypeChange: (viewType: BookshelfViewType) => void;
}

export interface BookshelfItemProps {
  bookshelfItem: BookshelfItemResponse;
  href: string;
}
