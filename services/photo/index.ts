import {
  CLUB_ERROR_CODE,
  getErrorCode,
  isAnnouncementRegisterRejectedError,
  toDtTextWithYear,
  toMemberNickname,
} from '@/services/club';
import { httpClient, type ApiResponse } from '@/shared/api';

import { HIDDEN_PHOTO_TEXT, OUTSIDE_MEETING_PHOTO_TEXT, PHOTO_API } from './constants';
import type {
  PhotoAlbumResponse,
  PhotoFormResponse,
  PhotoGroupResponse,
  PhotoHiddenUpdateRequest,
  PhotoRegisterRequest,
  PhotoRegisterResponse,
  PhotoResponse,
} from './types';

export * from './constants';
export * from './schema';
export type * from './types';

// 봉투는 여기서 벗긴다. 훅과 화면은 data 만 본다
export const getPhotoAlbum = async (clubId: number): Promise<PhotoAlbumResponse> => {
  const response = await httpClient.get<ApiResponse<PhotoAlbumResponse>>(PHOTO_API.PHOTOS(clubId));
  return response.data;
};

export const getPhotoForm = async (clubId: number): Promise<PhotoFormResponse> => {
  const response = await httpClient.get<ApiResponse<PhotoFormResponse>>(PHOTO_API.PHOTO_FORM(clubId));
  return response.data;
};

export const registerPhoto = async (clubId: number, body: PhotoRegisterRequest): Promise<PhotoRegisterResponse> => {
  const response = await httpClient.post<ApiResponse<PhotoRegisterResponse>>(PHOTO_API.PHOTOS(clubId), body);
  return response.data;
};

export const deletePhoto = async (clubId: number, photoId: number): Promise<void> => {
  await httpClient.delete<ApiResponse<null>>(PHOTO_API.PHOTO(clubId, photoId));
};

export const updatePhotoHidden = async (
  clubId: number,
  photoId: number,
  body: PhotoHiddenUpdateRequest
): Promise<void> => {
  await httpClient.put<ApiResponse<null>>(PHOTO_API.PHOTO_HIDDEN(clubId, photoId), body);
};

export const isPhotoNotFoundError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.PHOTO_NOT_FOUND;

export const isPhotoCountExceededError = (error: unknown): boolean =>
  getErrorCode(error) === CLUB_ERROR_CODE.PHOTO_COUNT_EXCEEDED;

// 서버가 거부했다고 답한 것만 참이다. 거짓이면 등록됐는지 알 수 없다
export const isPhotoRegisterRejectedError = (error: unknown): boolean => isAnnouncementRegisterRejectedError(error);

type PhotoGroupMeeting = Pick<PhotoGroupResponse, 'meetingNo' | 'startDtm' | 'bookTitle'>;

export const toPhotoGroupMeetingText = ({
  meetingNo,
  startDtm,
}: Pick<PhotoGroupMeeting, 'meetingNo' | 'startDtm'>): string =>
  meetingNo === null || startDtm === null
    ? OUTSIDE_MEETING_PHOTO_TEXT
    : `${meetingNo}회차 · ${toDtTextWithYear(startDtm)}`;

export const toPhotoGroupText = ({ bookTitle, ...meeting }: PhotoGroupMeeting): string => {
  const meetingText = toPhotoGroupMeetingText(meeting);
  return bookTitle === null ? meetingText : `${meetingText} · ${bookTitle}`;
};

// 모임 홈의 최근 사진에는 숨긴 사진이 오지 않아 hidden 이 없다
export const toPhotoAltText = ({
  nickname,
  uploadDtm,
  hidden = false,
}: Pick<PhotoResponse, 'nickname' | 'uploadDtm'> & Partial<Pick<PhotoResponse, 'hidden'>>): string => {
  const altText = `${toMemberNickname(nickname)}님이 ${toDtTextWithYear(uploadDtm)}에 올린 사진`;
  return hidden ? `${HIDDEN_PHOTO_TEXT}, ${altText}` : altText;
};
