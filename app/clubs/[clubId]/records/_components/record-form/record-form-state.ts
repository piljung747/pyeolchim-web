import type {
  RecordFormValues,
  RecordQuestionRequest,
  RecordQuestionResponse,
  RecordResponse,
  RecordType,
  RecordUpdateRequest,
} from '@/services/record';

import type { RecordFormState, RecordQuestionFieldValue } from './types';

export const toRecordQuestionFieldValue = (
  { questionId, questionText }: RecordFormValues['questionList'][number] = { questionId: null, questionText: '' }
): RecordQuestionFieldValue => ({ fieldKey: crypto.randomUUID(), questionId, questionText });

export const toRecordFormState = ({ questionList, ...values }: RecordFormValues): RecordFormState => ({
  ...values,
  questionList: questionList.map(toRecordQuestionFieldValue),
});

export const getInitialRecordFormState = (recordType: RecordType): RecordFormState => ({
  recordText: '',
  quoteText: '',
  quotePageNo: '',
  questionList: recordType === 'PRESENTATION' ? [toRecordQuestionFieldValue()] : [],
});

export const toRecordUpdateFormState = (record: RecordResponse): RecordFormState =>
  toRecordFormState({
    recordText: record.recordText,
    quoteText: record.quoteText ?? '',
    quotePageNo: record.quotePageNo === null ? '' : String(record.quotePageNo),
    questionList: record.questionList,
  });

export const isBlankText = (text: string): boolean => text.trim() === '';

export const isRecordFormEmpty = ({ recordText, quoteText, quotePageNo, questionList }: RecordFormState): boolean =>
  [recordText, quoteText, quotePageNo, ...questionList.map(({ questionText }) => questionText)].every(isBlankText);

export const isRecordFormChanged = (form: RecordFormState, initial: RecordFormState): boolean =>
  form.recordText !== initial.recordText ||
  form.quoteText !== initial.quoteText ||
  form.quotePageNo !== initial.quotePageNo ||
  form.questionList.length !== initial.questionList.length ||
  form.questionList.some(
    ({ questionId, questionText }, index) =>
      questionId !== initial.questionList[index].questionId || questionText !== initial.questionList[index].questionText
  );

export const getAnsweredQuestionIdList = (questionList: readonly RecordQuestionResponse[]): number[] =>
  questionList.filter(({ answerList }) => answerList.length > 0).map(({ questionId }) => questionId);

export const isRecordSaved = (body: RecordUpdateRequest, savedRecord: RecordResponse): boolean =>
  body.recordText === savedRecord.recordText &&
  body.quoteText === savedRecord.quoteText &&
  body.quotePageNo === savedRecord.quotePageNo &&
  body.questionList.length === savedRecord.questionList.length &&
  body.questionList.every(({ questionText }, index) => questionText === savedRecord.questionList[index].questionText);

// 서버는 없는 질문 ID 와 두 번 나온 질문 ID 를 거부하고, 있던 질문을 ID 없이 받으면 지우고 새로 만든다
export const matchSavedQuestionIds = <T extends RecordQuestionRequest>(
  questionList: readonly T[],
  savedQuestionList: readonly RecordQuestionResponse[]
): T[] => {
  const unmatchedList = savedQuestionList.filter(
    (saved) => !questionList.some(({ questionId }) => questionId === saved.questionId)
  );
  return questionList.map((question) => {
    if (savedQuestionList.some(({ questionId }) => questionId === question.questionId)) return question;
    const index = unmatchedList.findIndex(({ questionText }) => questionText === question.questionText.trim());
    return { ...question, questionId: index < 0 ? null : unmatchedList.splice(index, 1)[0].questionId };
  });
};

export const restoreAnsweredQuestions = (
  questionList: readonly RecordQuestionFieldValue[],
  latestQuestionList: readonly RecordQuestionResponse[]
): RecordQuestionFieldValue[] => {
  const restoredList = matchSavedQuestionIds(questionList, latestQuestionList);
  let insertIndex = 0;
  for (const latestQuestion of latestQuestionList) {
    const index = restoredList.findIndex(({ questionId }) => questionId === latestQuestion.questionId);
    if (index >= 0) {
      insertIndex = index + 1;
    } else if (latestQuestion.answerList.length > 0) {
      restoredList.splice(insertIndex, 0, toRecordQuestionFieldValue(latestQuestion));
      insertIndex += 1;
    }
  }
  return restoredList;
};
