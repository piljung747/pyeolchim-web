import { MAX_UPLOAD_PHOTO_COUNT } from '@/services/photo';

export const PHOTO_UPLOAD_ID = {
  CONTENT: 'photo-upload-dialog',
  SELECT: 'photo-upload-select',
  SELECTED_PHOTO_DELETE: (selectedPhotoId: number) => `photo-upload-selected-photo-delete-${selectedPhotoId}`,
  MEETING: 'photo-upload-meeting',
  CANCEL: 'photo-upload-cancel',
  REASON: 'photo-upload-reason',
} as const;

export const PHOTO_UPLOAD_DIALOG_TEXT = {
  TITLE: '사진 올리기',
  CLOSE: '닫기',
  SELECT: '사진 고르기',
  FILE_INPUT_LABEL: '사진 파일',
  SELECTED_COUNT: (count: number) => `${count}/${MAX_UPLOAD_PHOTO_COUNT}장`,
  SELECTED_PHOTO_DELETE: (photoNo: number) => `${photoNo}번째 사진 빼기`,
  UPLOAD_FAILED_LABEL: '실패',
  EXCLUDED: (count: number) => `${count}장은 올릴 수 없는 사진이라 뺐어요(20MB 이하 JPG · PNG · HEIC)`,
  COUNT_LIMITED: '한 번에 20장까지 올릴 수 있어요',
  REMAINING_COUNT_LIMITED: (remainingPhotoCount: number) => `남은 ${remainingPhotoCount}장까지 올릴 수 있어요`,
  MEETING_LABEL: '어느 회차 사진인가요?',
  MEETING_SKELETON_LABEL: '불러오는 중',
  MEETING_GUIDE:
    '회차 머리의 [이 회차에 올리기]로 열면 그 회차가 골라져 있어요. 다른 회차 사진은 한 번 더 올려 주세요',
  FACE_GUIDE: '사진에 나온 모임원이 불편해하면 지워 주세요',
  CANCEL: '취소',
  SUBMIT: '올리기',
  PHOTO_REQUIRED: '사진을 골라 주세요',
  UPLOADED_COUNT: (totalCount: number, uploadedCount: number) => `${totalCount}장 중 ${uploadedCount}장 올림`,
  UPLOADED: (count: number) => `사진 ${count}장을 올렸어요`,
  UPLOAD_FAILED: (count: number) => `${count}장을 올리지 못했어요. 다시 골라 올려 주세요`,
  PHOTO_COUNT_EXCEEDED: (count: number) => `사진첩이 가득 차 ${count}장을 올리지 못했어요`,
} as const;
