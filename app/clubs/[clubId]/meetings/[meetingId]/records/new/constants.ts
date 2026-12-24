import type { RecordType } from '@/services/record';

export const RECORD_REGISTER_TEXT = {
  RECORD_PERMISSION_REQUIRED: '참석한 모임원만 후기를 남길 수 있어요',
  MEETING_VIEW: '회차 보기',
  RECORD_DRAFT_SAVED: (tmText: string) => `${tmText} 임시 저장됨`,
  RECORD_DRAFT_LOADED: '쓰던 글을 불러왔어요',
  REGISTERED: { PRESENTATION: '발제를 올렸어요', REFLECTION: '후기를 올렸어요' } satisfies Record<RecordType, string>,
} as const;
