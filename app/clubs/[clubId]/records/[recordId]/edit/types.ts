import type { useUpdateRecord } from '@/hooks/queries/record/use-record-queries';
import type { RecordResponse } from '@/services/record';

export interface RecordUpdateContentProps {
  clubId: number;
  recordId: number;
}

export interface RecordUpdateFormProps {
  clubId: number;
  clubName: string;
  record: RecordResponse;
  updateMutation: ReturnType<typeof useUpdateRecord>;
  refetchRecord: () => Promise<RecordResponse | undefined>;
  onClubClosed: () => void;
}
