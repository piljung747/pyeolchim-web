import { CLUB_CLOSED_MESSAGE, CLUB_ERROR_CODE } from '@/services/club';

import type { PhotoRegisterAvailability } from './types';

// 백엔드가 경로를 바꿨을 때 고칠 곳이 하나여야 하므로 경로는 여기에만 쓴다. 사진 파일의 경로는 FILE_API 에 있다
export const PHOTO_API = {
  PHOTOS: (clubId: number) => `/v1/clubs/${clubId}/photos`,
  PHOTO_FORM: (clubId: number) => `/v1/clubs/${clubId}/photos/form`,
  PHOTO: (clubId: number, photoId: number) => `/v1/clubs/${clubId}/photos/${photoId}`,
  PHOTO_HIDDEN: (clubId: number, photoId: number) => `/v1/clubs/${clubId}/photos/${photoId}/hidden`,
} as const;

export const MAX_UPLOAD_PHOTO_COUNT = 20;

export const OUTSIDE_MEETING_PHOTO_TEXT = '회차 밖 사진';
export const HIDDEN_PHOTO_TEXT = '숨긴 사진';

export const PHOTO_REGISTER_UNAVAILABLE_MESSAGE: Readonly<
  Record<Exclude<PhotoRegisterAvailability, 'AVAILABLE'>, string>
> = {
  PHOTO_COUNT_EXCEEDED: '사진첩이 가득 찼어요. 오래된 사진을 지우면 올릴 수 있어요',
  CLUB_CLOSED: CLUB_CLOSED_MESSAGE,
};

export const PHOTO_ERROR_MESSAGE = {
  [CLUB_ERROR_CODE.PHOTO_NOT_FOUND]: '지워진 사진이에요',
} as const;
