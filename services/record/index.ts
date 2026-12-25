import { z } from 'zod';

import { CLUB_ERROR_CODE, getErrorCode } from '@/services/club';
import { httpClient, type ApiResponse, type PaginatedData } from '@/shared/api';

import {
  RECORD_API,
  RECORD_ERROR_MESSAGE,
  RECORD_TYPE_TEXT,
  type RecordFieldErrorKey,
  type RecordFieldErrorMessages,
} from './constants';
import type {
  BookRecordResponse,
  LeftClubRecordResponse,
  MeetingNoteResponse,
  MeetingNoteSummaryUpdateRequest,
  MyRecordItemResponse,
  MyRecordSearchRequest,
  MyRecordSummaryResponse,
  ReadingStatisticsResponse,
  ReadingStatisticsSearchRequest,
  RecordAnswerRegisterResponse,
  RecordAnswerRequest,
  RecordCommentListResponse,
  RecordCommentRegisterRequest,
  RecordCommentRegisterResponse,
  RecordListResponse,
  RecordRegisterRequest,
  RecordRegisterResponse,
  RecordResponse,
  RecordType,
  RecordUpdateRequest,
} from './types';

export * from './constants';
export * from './schema';
export type * from './types';

// 봉투는 여기서 벗긴다. 훅과 화면은 data 만 본다
export const getRecords = async (clubId: number, meetingId: number): Promise<RecordListResponse> => {
  const response = await httpClient.get<ApiResponse<RecordListResponse>>(RECORD_API.RECORDS(clubId, meetingId));
  return response.data;
};

export const registerRecord = async (
  clubId: number,
  meetingId: number,
  body: RecordRegisterRequest
): Promise<RecordRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<RecordRegisterResponse>>(
    RECORD_API.RECORDS(clubId, meetingId),
    body
  );
  return response.data;
};

export const getRecord = async (clubId: number, recordId: number): Promise<RecordResponse> => {
  const response = await httpClient.get<ApiResponse<RecordResponse>>(RECORD_API.RECORD(clubId, recordId));
  return response.data;
};

export const updateRecord = async (clubId: number, recordId: number, body: RecordUpdateRequest): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(RECORD_API.RECORD(clubId, recordId), body);
};

export const deleteRecord = async (clubId: number, recordId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(RECORD_API.RECORD(clubId, recordId));
};

export const registerRecordAnswer = async (
  clubId: number,
  recordId: number,
  questionId: number,
  body: RecordAnswerRequest
): Promise<RecordAnswerRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<RecordAnswerRegisterResponse>>(
    RECORD_API.RECORD_ANSWERS(clubId, recordId, questionId),
    body
  );
  return response.data;
};

export const updateRecordAnswer = async (
  clubId: number,
  recordId: number,
  answerId: number,
  body: RecordAnswerRequest
): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(RECORD_API.RECORD_ANSWER(clubId, recordId, answerId), body);
};

export const deleteRecordAnswer = async (clubId: number, recordId: number, answerId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(RECORD_API.RECORD_ANSWER(clubId, recordId, answerId));
};

export const getRecordComments = async (clubId: number, recordId: number): Promise<RecordCommentListResponse> => {
  const response = await httpClient.get<ApiResponse<RecordCommentListResponse>>(
    RECORD_API.RECORD_COMMENTS(clubId, recordId)
  );
  return response.data;
};

export const registerRecordComment = async (
  clubId: number,
  recordId: number,
  body: RecordCommentRegisterRequest
): Promise<RecordCommentRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<RecordCommentRegisterResponse>>(
    RECORD_API.RECORD_COMMENTS(clubId, recordId),
    body
  );
  return response.data;
};

export const deleteRecordComment = async (clubId: number, recordId: number, commentId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(RECORD_API.RECORD_COMMENT(clubId, recordId, commentId));
};

export const getMeetingNote = async (clubId: number, meetingId: number): Promise<MeetingNoteResponse> => {
  const response = await httpClient.get<ApiResponse<MeetingNoteResponse>>(RECORD_API.MEETING_NOTE(clubId, meetingId));
  return response.data;
};

export const updateMeetingNoteSummary = async (
  clubId: number,
  meetingId: number,
  body: MeetingNoteSummaryUpdateRequest
): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(RECORD_API.MEETING_NOTE_SUMMARY(clubId, meetingId), body);
};

export const getMyRecords = async (
  params: MyRecordSearchRequest = {}
): Promise<PaginatedData<MyRecordItemResponse>> => {
  const response = await httpClient.get<ApiResponse<PaginatedData<MyRecordItemResponse>>>(RECORD_API.MY_RECORDS, {
    params: { ...params },
  });
  return response.data;
};

export const getMyRecordSummary = async (): Promise<MyRecordSummaryResponse> => {
  const response = await httpClient.get<ApiResponse<MyRecordSummaryResponse>>(RECORD_API.MY_RECORD_SUMMARY);
  return response.data;
};

export const getReadingStatistics = async (
  params: ReadingStatisticsSearchRequest
): Promise<ReadingStatisticsResponse> => {
  const response = await httpClient.get<ApiResponse<ReadingStatisticsResponse>>(RECORD_API.READING_STATISTICS, {
    params: { ...params },
  });
  return response.data;
};

export const getBookRecord = async (meetingId: number): Promise<BookRecordResponse> => {
  const response = await httpClient.get<ApiResponse<BookRecordResponse>>(RECORD_API.BOOK_RECORD(meetingId));
  return response.data;
};

export const getLeftClubRecord = async (recordId: number): Promise<LeftClubRecordResponse> => {
  const response = await httpClient.get<ApiResponse<LeftClubRecordResponse>>(RECORD_API.LEFT_CLUB_RECORD(recordId));
  return response.data;
};

export const isRecordType = (value: unknown): value is RecordType =>
  typeof value === 'string' && Object.hasOwn(RECORD_TYPE_TEXT, value);

export const isRecordNotFoundError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.RECORD_NOT_FOUND;

export const isRecordAlreadyExistsError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.RECORD_ALREADY_EXISTS;

export const isRecordQuestionAnswerExistsError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.RECORD_QUESTION_ANSWER_EXISTS;

export const isRecordQuestionNotFoundError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.RECORD_QUESTION_NOT_FOUND;

export const isRecordAnswerAlreadyExistsError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.RECORD_ANSWER_ALREADY_EXISTS;

export const isRecordAnswerNotFoundError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.RECORD_ANSWER_NOT_FOUND;

export const isRecordCommentNotFoundError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.RECORD_COMMENT_NOT_FOUND;

export const getRecordErrorMessage = (error: unknown): string | null => {
  const code = getErrorCode(error);
  return code === null ? null : (RECORD_ERROR_MESSAGE[code] ?? null);
};

export const getRecordFieldErrorMessages = (error: unknown): RecordFieldErrorMessages => {
  const messages: RecordFieldErrorMessages = {};
  if (!(error instanceof z.ZodError)) return messages;
  for (const issue of error.issues) {
    messages[issue.path.map(String).join('.') as RecordFieldErrorKey] ??= issue.message;
  }
  return messages;
};
