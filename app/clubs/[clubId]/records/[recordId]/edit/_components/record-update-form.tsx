import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { isClubClosedError, isClubMemberRequiredError, toDtText } from '@/services/club';
import {
  getRecordErrorMessage,
  isRecordNotFoundError,
  isRecordQuestionAnswerExistsError,
  type RecordResponse,
  type RecordUpdateRequest,
} from '@/services/record';

import { RecordForm } from '../../../_components/record-form/record-form';
import {
  getAnsweredQuestionIdList,
  isRecordFormChanged,
  isRecordSaved,
  matchSavedQuestionIds,
  restoreAnsweredQuestions,
  toRecordUpdateFormState,
} from '../../../_components/record-form/record-form-state';
import { RECORD_UPDATE_TEXT } from '../constants';
import type { RecordUpdateFormProps } from '../types';

export function RecordUpdateForm({
  clubId,
  clubName,
  record,
  updateMutation,
  refetchRecord,
  onClubClosed,
}: RecordUpdateFormProps) {
  const { recordId, recordType } = record;
  const router = useRouter();
  const { showToast } = useToast();
  const [initial] = useState(() => toRecordUpdateFormState(record));
  const [values, setValues] = useState(initial);

  const isChanged = isRecordFormChanged(values, initial);
  const { disableLeaveWarning } = useLeaveWarning(isChanged);
  const isSubmitting = updateMutation.isPending || updateMutation.isSuccess;

  const restoreDeletedQuestions = async () => {
    const latestRecord = await refetchRecord();
    if (latestRecord === undefined) return;
    setValues((current) => ({
      ...current,
      questionList: restoreAnsweredQuestions(current.questionList, latestRecord.questionList),
    }));
  };

  const leaveToRecord = () => {
    disableLeaveWarning();
    router.push(ROUTES.RECORD(clubId, recordId));
  };

  const handleSubmit = (body: RecordUpdateRequest) => {
    const matchUnsavedBody = (savedRecord: RecordResponse): RecordUpdateRequest | null => {
      if (isRecordSaved(body, savedRecord)) return null;
      // 새로 더한 칸이 저장된 질문과 이어져야 답이 달린 질문의 X 도 감춰지므로 폼의 ID 도 함께 맞춘다
      setValues((current) => ({
        ...current,
        questionList: matchSavedQuestionIds(current.questionList, savedRecord.questionList),
      }));
      return { ...body, questionList: matchSavedQuestionIds(body.questionList, savedRecord.questionList) };
    };

    updateMutation.mutate(
      { body, matchUnsavedBody },
      {
        onSuccess: () => {
          showToast({ message: RECORD_UPDATE_TEXT.UPDATED[recordType] });
          leaveToRecord();
        },
        onError: (error) => {
          if (isClubMemberRequiredError(error) || isRecordNotFoundError(error)) return;
          showToast({ message: getRecordErrorMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
          if (isRecordQuestionAnswerExistsError(error)) void restoreDeletedQuestions();
          if (isClubClosedError(error)) onClubClosed();
        },
      }
    );
  };

  return (
    <RecordForm
      variant="update"
      clubName={clubName}
      meetingNo={record.meetingNo}
      bookTitle={record.bookTitle}
      recordType={recordType}
      recordTypeList={[recordType]}
      values={values}
      answeredQuestionIdList={getAnsweredQuestionIdList(record.questionList)}
      statText={RECORD_UPDATE_TEXT.RECORD_DTM[recordType](toDtText(record.recordDtm))}
      isChanged={isChanged}
      isInputDisabled={isSubmitting}
      isSubmitting={isSubmitting}
      closeHref={ROUTES.RECORD(clubId, recordId)}
      onValuesChange={(patch) => setValues((current) => ({ ...current, ...patch }))}
      onSubmit={handleSubmit}
      onClose={leaveToRecord}
    />
  );
}
