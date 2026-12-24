import type { useRegisterRecord } from '@/hooks/queries/record/use-record-queries';
import type { RecordType } from '@/services/record';

export interface RecordRegisterContentProps {
  clubId: number;
  meetingId: number;
  recordTypeParam: string | string[] | undefined;
}

export interface RecordRegisterFormProps {
  clubId: number;
  meetingId: number;
  accountId: number;
  clubName: string;
  meetingNo: number;
  bookTitle: string;
  recordTypeList: readonly RecordType[];
  initialRecordType: RecordType;
  registerMutation: ReturnType<typeof useRegisterRecord>;
  refetchMyRecordId: (recordType: RecordType) => Promise<number | null>;
  onClubClosed: () => void;
}
