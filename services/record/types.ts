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

export interface MeetingNoteSummaryResponse {
  summaryText: string;
  // 마지막에 저장한 사람과 일시다
  nickname: string | null;
  saveDtm: string;
}

export interface MeetingNoteAnswerResponse {
  answerId: number;
  accountId: number;
  nickname: string | null;
  answerText: string;
  answerDtm: string;
}

export interface MeetingNoteQuestionResponse {
  questionId: number;
  questionNo: number;
  questionText: string;
  // 답 전체의 수다. answerList 에는 먼저 달린 2개까지만 온다
  answerCount: number;
  answerList: MeetingNoteAnswerResponse[];
}

export interface MeetingNotePresentationResponse {
  recordId: number;
  nickname: string | null;
  questionList: MeetingNoteQuestionResponse[];
}

export interface MeetingNoteReflectionResponse {
  recordId: number;
  nickname: string | null;
  recordDtm: string;
  previewRecordText: string;
}

export interface MeetingNoteQuoteResponse {
  recordId: number;
  quoteText: string;
  quotePageNo: number | null;
  nickname: string | null;
}

export interface MeetingNotePhotoResponse {
  photoId: number;
  previewFileId: string;
  nickname: string | null;
  uploadDtm: string;
  hidden: boolean;
}

export interface MeetingNoteResponse {
  meetingId: number;
  meetingNo: number;
  startDtm: string;
  bookTitle: string;
  bookAuthor: string | null;
  bookCoverUri: string | null;
  attendeeCount: number;
  noteSummary: MeetingNoteSummaryResponse | null;
  // 끝난 모임이 아니면 기록이 없는 회차에서도 모임 관리자에게는 true 다
  noteSummaryWritable: boolean;
  presentation: MeetingNotePresentationResponse | null;
  reflectionList: MeetingNoteReflectionResponse[];
  quoteList: MeetingNoteQuoteResponse[];
  // 볼 수 있는 사진 전체의 수다. photoList 에는 앞의 4장까지만 온다
  photoCount: number;
  photoList: MeetingNotePhotoResponse[];
  recordRegisterAvailability: RecordRegisterAvailability;
}

export interface MeetingNoteSummaryUpdateRequest {
  // 빈 문자열이면 정리를 지운다
  summaryText: string;
}
