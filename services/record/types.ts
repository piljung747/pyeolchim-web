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

export type MyRecordType = RecordType | 'ANSWER';

export interface MyRecordSearchRequest {
  page?: number;
  // 없으면 전체 모임이다
  clubId?: number;
}

export interface MyRecordItemResponse {
  // 내 답이면 그 답이 달린 발제다
  recordId: number;
  // 내 답일 때만 있다
  answerId: number | null;
  myRecordType: MyRecordType;
  clubId: number;
  clubName: string;
  clubLeft: boolean;
  bookTitle: string;
  // 줄바꿈이 그대로 온다
  previewText: string;
  // 발제일 때만 있다
  questionCount: number | null;
  // 내 답일 때만 있다
  questionNo: number | null;
  myRecordDtm: string;
}

export interface MyRecordClubResponse {
  clubId: number;
  clubName: string;
  clubLeft: boolean;
}

export interface MyRecordSummaryResponse {
  attendedMeetingCount: number;
  readBookCount: number;
  // 답까지 센 수다
  myRecordCount: number;
  clubList: MyRecordClubResponse[];
}

export interface ReadingStatisticsSearchRequest {
  year: number;
}

export interface MonthlyAttendedMeetingCountResponse {
  month: number;
  // 아직 오지 않은 달은 null 이다
  attendedMeetingCount: number | null;
}

export interface ReadingStatisticsBookResponse {
  // 그해에 그 책을 처음 읽은 회차다
  meetingId: number;
  month: number;
  bookTitle: string;
  bookAuthor: string | null;
  bookCoverUri: string | null;
}

export interface ReadingStatisticsResponse {
  year: number;
  readBookCount: number;
  attendedMeetingCount: number;
  // 기록 수 셋은 불참·취소·시작 전 회차에 쓴 것도 센다
  presentationCount: number;
  reflectionCount: number;
  answerCount: number;
  // 늘 1월부터 12개다
  monthlyAttendedMeetingCountList: MonthlyAttendedMeetingCountResponse[];
  readBookList: ReadingStatisticsBookResponse[];
}

export interface BookRecordQuestionResponse {
  questionId: number;
  // 발제 안의 번호라 나간 모임에서는 건너뛸 수 있다
  questionNo: number;
  questionText: string;
  myAnswerText: string | null;
}

export interface BookRecordMeetingResponse {
  clubId: number;
  clubName: string;
  clubLeft: boolean;
  meetingId: number;
  meetingNo: number;
  startDtm: string;
  hasPresentation: boolean;
  hasMyPresentation: boolean;
  // 발제가 없거나, 나간 모임이고 questionList 가 비었으면 null 이다
  presentationRecordId: number | null;
  // 나간 모임의 남의 발제는 내가 답한 질문만 온다
  questionList: BookRecordQuestionResponse[];
  myReflectionText: string | null;
}

export interface BookRecordResponse {
  bookTitle: string;
  bookAuthor: string | null;
  publisherName: string | null;
  bookCoverUri: string | null;
  // 최근 회차부터 오고 늘 1개 이상이다
  meetingList: BookRecordMeetingResponse[];
}

export interface LeftClubRecordAnswerResponse {
  answerText: string;
  answerDtm: string;
}

export interface LeftClubRecordQuestionResponse {
  questionId: number;
  questionNo: number;
  questionText: string;
  // 내 발제에서 내가 답하지 않은 질문만 null 이다
  myAnswer: LeftClubRecordAnswerResponse | null;
}

export interface LeftClubRecordResponse {
  clubId: number;
  clubName: string;
  meetingNo: number;
  bookTitle: string;
  recordType: RecordType;
  myself: boolean;
  // 남의 발제면 아래 넷이 모두 null 이다
  recordDtm: string | null;
  recordText: string | null;
  quoteText: string | null;
  quotePageNo: number | null;
  questionList: LeftClubRecordQuestionResponse[];
}
