import type { PhotoGroupResponse } from '@/services/photo';

const toGroupKey = (meetingId: PhotoGroupResponse['meetingId']): string =>
  meetingId === null ? 'outside-meeting' : String(meetingId);

export const PHOTOS_ID = {
  ALBUM: 'photo-album',
  PHOTO_COUNT: 'photo-album-count',
  UPLOAD: 'photo-upload',
  UPLOAD_UNAVAILABLE: 'photo-upload-unavailable',
  GROUP: (meetingId: PhotoGroupResponse['meetingId']) => `photo-group-${toGroupKey(meetingId)}`,
  GROUP_LINK: (meetingId: number) => `photo-group-link-${meetingId}`,
  GROUP_UPLOAD: (meetingId: number) => `photo-group-upload-${meetingId}`,
  GROUP_MORE: (meetingId: PhotoGroupResponse['meetingId']) => `photo-group-more-${toGroupKey(meetingId)}`,
  PHOTO: (photoId: number) => `photo-${photoId}`,
} as const;

export const VISIBLE_PHOTO_COUNT = 12;

const toCountText = (count: number) => count.toLocaleString('ko-KR');

export const PHOTOS_TEXT = {
  PHOTO_COUNT: (photoCount: number) => `사진 ${toCountText(photoCount)}장`,
  UPLOAD: '사진 올리기',
  GROUP_PHOTO_COUNT: (photoCount: number) => `${toCountText(photoCount)}장`,
  GROUP_UPLOAD: '이 회차에 올리기',
  MORE: (morePhotoCount: number) => `${toCountText(morePhotoCount)}장 더 보기`,
  EMPTY: '모임에서 찍은 사진을 함께 모아요',
  EMPTY_GUIDE: '회차마다 사진을 올리면 회차별로 묶여요',
} as const;
