import type { MouseEvent, ReactNode } from 'react';

import type { MyRecordItemResponse, MyRecordSummaryResponse } from '@/services/record';

// 값은 경로 마디를 따른다
export type MyRecordTab = 'records' | 'reading-statistics';

export interface MyRecordTabsProps {
  selectedTab: MyRecordTab;
}

export interface MyRecordsFrameProps {
  selectedTab: MyRecordTab;
  children: ReactNode;
}

export interface CountBoxProps {
  variant: 'myRecords' | 'readingStatistics';
  label: string;
  count: number;
  unit?: string;
}

export interface MyRecordsViewProps {
  myRecordSummary: MyRecordSummaryResponse | null;
  isMyRecordSummaryFailed: boolean;
  // 전체 모임이면 null 이다
  selectedClubId: number | null;
  myRecordList: MyRecordItemResponse[] | null;
  isMyRecordListFailed: boolean;
  hasNextPage: boolean;
  isMorePending: boolean;
  onMyRecordSummaryRetry: () => void;
  onMyRecordListRetry: () => void;
  onClubChange: (clubId: number | null) => void;
  onMoreClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

export interface MyRecordRowProps {
  myRecord: MyRecordItemResponse;
}
