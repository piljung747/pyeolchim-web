import type { MeetingNoteSummaryResponse, MeetingNoteSummaryUpdateRequest } from '@/services/record';
import { trimText } from '@/shared/lib/blank-text';

import type { MeetingNoteSummaryFormState } from '../types';

export const toMeetingNoteSummaryFormState = (
  noteSummary: MeetingNoteSummaryResponse | null
): MeetingNoteSummaryFormState => {
  const summaryText = noteSummary?.summaryText ?? '';
  return {
    initialSummaryText: summaryText,
    summaryText,
    unknownResultBody: null,
    hasUnknownResult: false,
    isSaved: false,
  };
};

// 서버가 앞뒤 공백을 지우고 저장하므로 그것만 다른 글은 바꾼 것으로 보지 않는다
export const isMeetingNoteSummaryFormChanged = ({
  initialSummaryText,
  summaryText,
}: MeetingNoteSummaryFormState): boolean => trimText(summaryText) !== trimText(initialSummaryText);

export const isNoteSummarySaved = (
  { summaryText }: MeetingNoteSummaryUpdateRequest,
  noteSummary: MeetingNoteSummaryResponse | null
): boolean => summaryText === (noteSummary?.summaryText ?? '');
