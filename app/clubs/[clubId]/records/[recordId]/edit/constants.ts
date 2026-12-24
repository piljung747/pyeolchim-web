import type { RecordType } from '@/services/record';

export const RECORD_UPDATE_TEXT = {
  RECORD_DTM: {
    PRESENTATION: (dtText: string) => `${dtText}에 올린 발제예요`,
    REFLECTION: (dtText: string) => `${dtText}에 올린 후기예요`,
  } satisfies Record<RecordType, (dtText: string) => string>,
  UPDATED: { PRESENTATION: '발제를 고쳤어요', REFLECTION: '후기를 고쳤어요' } satisfies Record<RecordType, string>,
} as const;
