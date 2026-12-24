// 이름에 Record 만 쓰면 TypeScript 의 Record<K, V> 를 가리므로 늘 뒤에 낱말을 붙인다
export type RecordType = 'PRESENTATION' | 'REFLECTION';

export type RecordRegisterAvailability =
  | 'AVAILABLE'
  | 'CLUB_CLOSED'
  | 'RECORD_ALREADY_EXISTS'
  | 'MEETING_NOT_RECORDABLE'
  | 'RECORD_PERMISSION_REQUIRED';

export interface RecordQuestionRequest {
  // 새 질문이면 null 이다
  questionId: number | null;
  questionText: string;
}

export interface RecordUpdateRequest {
  recordText: string;
  quoteText: string | null;
  quotePageNo: number | null;
  // 남길 질문 전체를 보이는 순서대로 싣는다. 후기는 빈 배열이다
  questionList: RecordQuestionRequest[];
}

export interface RecordRegisterRequest extends RecordUpdateRequest {
  recordRegisterReqId: string;
  recordType: RecordType;
}

export interface RecordRegisterResponse {
  recordId: number;
}

export interface RecordItemResponse {
  recordId: number;
  recordType: RecordType;
  accountId: number;
  nickname: string | null;
  myself: boolean;
  previewQuestionTextList: string[];
  // 발제는 null 이다
  previewRecordText: string | null;
  questionCount: number;
  answerCount: number;
  commentCount: number;
  recordDtm: string;
}

export interface RecordListResponse {
  recordList: RecordItemResponse[];
  availableRecordTypeList: RecordType[];
  recordRegisterAvailability: RecordRegisterAvailability;
  recordDeadlineDtm: string | null;
}

export interface RecordAnswerResponse {
  answerId: number;
  accountId: number;
  nickname: string | null;
  myself: boolean;
  answerText: string;
  answerDtm: string;
  questionUpdated: boolean;
}

export interface RecordQuestionResponse {
  questionId: number;
  questionNo: number;
  questionText: string;
  answerList: RecordAnswerResponse[];
}

export interface RecordResponse {
  recordId: number;
  meetingId: number;
  meetingNo: number;
  bookTitle: string;
  recordType: RecordType;
  accountId: number;
  nickname: string | null;
  myself: boolean;
  recordDtm: string;
  recordText: string;
  quoteText: string | null;
  quotePageNo: number | null;
  questionList: RecordQuestionResponse[];
  // 이 기록에 답·댓글·수정·삭제를 할 수 있는지다. 작성자인지는 myself 로 따로 본다
  writable: boolean;
}

export interface RecordAnswerRequest {
  answerText: string;
}

export interface RecordAnswerRegisterResponse {
  answerId: number;
}

export interface RecordCommentResponse {
  commentId: number;
  accountId: number;
  nickname: string | null;
  myself: boolean;
  commentText: string;
  commentDtm: string;
}

export interface RecordCommentListResponse {
  commentList: RecordCommentResponse[];
}

export interface RecordCommentRegisterRequest {
  commentRegisterReqId: string;
  commentText: string;
}

export interface RecordCommentRegisterResponse {
  commentId: number;
}
