import { z } from 'zod';

import type { RecordFormValues, RecordType } from '@/services/record';

export const RECORD_STORAGE_KEY = {
  RECORD_DRAFT: 'record.recordDraft',
} as const;

export interface RecordDraftKeyParams {
  accountId: number;
  meetingId: number;
  recordType: RecordType;
}

export interface RecordDraftStorageValue {
  saveDtm: string;
  values: RecordFormValues;
}

// 저장소 값은 사용자가 고칠 수 있고 옛 배포의 모양일 수도 있어서, 폼에 넣기 전에 모양을 확인한다
const recordDraftSchema: z.ZodType<RecordDraftStorageValue> = z.object({
  saveDtm: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
  values: z.object({
    recordText: z.string(),
    quoteText: z.string(),
    quotePageNo: z.string(),
    questionList: z.array(z.object({ questionId: z.null(), questionText: z.string() })),
  }),
});

const toRecordDraftKey = ({ accountId, meetingId, recordType }: RecordDraftKeyParams): string =>
  `${RECORD_STORAGE_KEY.RECORD_DRAFT}.${accountId}.${meetingId}.${recordType}`;

// 저장소를 막아 두었거나 꽉 찬 브라우저는 예외를 던진다. 저장하지 못했는데 '임시 저장됨' 을 보이지 않게 결과를 돌려준다
export const saveRecordDraft = (params: RecordDraftKeyParams, value: RecordDraftStorageValue): boolean => {
  try {
    window.localStorage.setItem(toRecordDraftKey(params), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const readRecordDraft = (params: RecordDraftKeyParams): RecordDraftStorageValue | null => {
  try {
    const stored = window.localStorage.getItem(toRecordDraftKey(params));
    return stored === null ? null : (recordDraftSchema.safeParse(JSON.parse(stored)).data ?? null);
  } catch {
    return null;
  }
};

export const clearRecordDraft = (params: RecordDraftKeyParams): void => {
  try {
    window.localStorage.removeItem(toRecordDraftKey(params));
  } catch {
    return;
  }
};
