import type { PhotoAlbumResponse, PhotoGroupResponse } from '@/services/photo';

export interface PhotosContentProps {
  clubId: number;
  initialMeetingId: number | null;
  initialPhotoId: number | null;
}

// 보는 동안 묶음이 사진첩에서 사라져도 사진 보기에 줄 수 있게 연 때의 묶음을 둔다
export interface ViewingPhoto {
  photoGroup: PhotoGroupResponse;
  photoId: number;
}

export interface PhotosFocusTarget {
  idList: readonly string[];
  // 주면 그 묶음의 머리를 화면 위쪽에 두고, 주지 않으면 초점을 받은 요소가 보일 만큼만 스크롤한다
  scrollMeetingId?: PhotoGroupResponse['meetingId'];
}

export interface PhotosViewProps {
  clubId: number;
  photoAlbum: PhotoAlbumResponse | null;
  isFailed: boolean;
  isFetching: boolean;
  onRetry: () => void;
  // 사진첩이 그려져 있고 받는 중이 아니게 될 때마다 부른다. 다시 받지 못해 앞의 사진첩이 남은 때도 부른다
  onAlbumReady: () => void;
  // 회차를 주지 않으면 팝업이 가장 최근 지난 회차를 고른다
  onUpload: (meetingId?: number) => void;
  onPhotoClick: (viewingPhoto: ViewingPhoto) => void;
}

export interface PhotoGroupSectionProps {
  clubId: number;
  photoGroup: PhotoGroupResponse;
  isUploadDisabled: boolean;
  onUpload: (meetingId: number) => void;
  onPhotoClick: (photoId: number) => void;
}
