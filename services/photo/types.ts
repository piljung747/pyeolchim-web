// 필드명은 서버 JSON 키 그대로라 임의로 개명하지 않는다. 올릴 수 있는지는 역할이나 일시로 다시 계산하지 않는다
export type PhotoRegisterAvailability = 'AVAILABLE' | 'PHOTO_COUNT_EXCEEDED' | 'CLUB_CLOSED';

export interface PhotoResponse {
  photoId: number;
  previewFileId: string;
  originalFileId: string;
  previewWidthPx: number;
  previewHeightPx: number;
  nickname: string | null;
  uploadDtm: string;
  hidden: boolean;
  deletable: boolean;
}

// 회차 칸 넷이 모두 null 이면 회차 밖 사진이다
export interface PhotoGroupResponse {
  meetingId: number | null;
  meetingNo: number | null;
  startDtm: string | null;
  bookTitle: string | null;
  photoCount: number;
  photoList: PhotoResponse[];
}

export interface PhotoAlbumResponse {
  // 내가 볼 수 있는 사진만 센다
  photoCount: number;
  photoRegisterAvailability: PhotoRegisterAvailability;
  photoHideable: boolean;
  photoGroupList: PhotoGroupResponse[];
}

export interface PhotoMeetingResponse {
  meetingId: number;
  meetingNo: number;
  startDtm: string;
  bookTitle: string;
}

export interface PhotoFormResponse {
  photoRegisterAvailability: PhotoRegisterAvailability;
  remainingPhotoCount: number;
  // 첫 항목이 회차 칸의 기본값이다
  meetingList: PhotoMeetingResponse[];
}

export interface PhotoRegisterRequest {
  // [올리기] 한 번의 사진이 모두 같은 값을 쓴다
  photoUploadReqId: string;
  meetingId: number | null;
  originalFileId: string;
  previewFileId: string;
  previewWidthPx: number;
  previewHeightPx: number;
}

export interface PhotoRegisterResponse {
  photoId: number;
}

export interface PhotoHiddenUpdateRequest {
  hidden: boolean;
}
