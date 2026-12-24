import type { PhotoMeetingResponse, PhotoRegisterRequest, PhotoRegisterResponse } from '@/services/photo';
import type { PreviewJpeg } from '@/shared/lib/image/to-preview-jpeg';

export interface UploadedPhotos {
  meetingId: number | null;
  photoIdList: number[];
  // 올리는 도중에 풀지 못해 뺀 사진이 있다. 뺀 것을 알리려고 모두 올라가도 팝업을 닫지 않는다
  hasExcludedPhoto: boolean;
}

export interface PhotoUploadDialogProps {
  clubId: number;
  // undefined 면 가장 최근 지난 회차를 고른다
  defaultMeetingId: number | null | undefined;
  // 모두 올라가고 사진첩 다시 받기가 끝난 뒤에(실패해도) 부른다. hasExcludedPhoto 가 거짓이면 onClose 를 부르지 않으므로 닫기와 초점을 부모가 맡는다
  onUploaded: (result: UploadedPhotos) => void;
  onClose: () => void;
  onFocusReturn: () => void;
}

export type SelectedPhotoStat = 'WAITING' | 'UPLOADING' | 'UPLOADED' | 'UPLOAD_FAILED' | 'UNKNOWN_RESULT';

export interface SelectedPhotoItem {
  selectedPhotoId: number;
  file: File;
  // 풀지 못했거나 그새 뺀 사진이면 null 로 끝난다
  previewJpegPromise: Promise<PreviewJpeg | null>;
  // 푸는 동안은 null 이다
  previewJpeg: PreviewJpeg | null;
  // [올리기] 를 누르기 전에는 null 이다
  selectedPhotoStat: SelectedPhotoStat | null;
  progressPercent: number;
}

export interface PhotoUploadState {
  photoList: readonly SelectedPhotoItem[];
  excludedCount: number;
  // 장수 안내를 보이지 않으면 null 이다
  limitCount: number | null;
  isUploading: boolean;
  hasUnknownResult: boolean;
  isPhotoCountExceeded: boolean;
  // 팝업을 연 뒤 등록한 장수다
  registeredPhotoCount: number;
}

export interface PhotoUploadResult extends UploadedPhotos {
  failedCount: number;
  hasUnknownResult: boolean;
  isPhotoCountExceeded: boolean;
  // 끝난 모임이거나, 모임원이 아니거나, 세션이 끝나서 멈췄을 때의 오류다
  stopError: unknown;
}

export interface PhotoUploadQueueParams {
  toPreviewJpeg: (file: File) => Promise<PreviewJpeg>;
  uploadFile: (params: {
    file: Blob;
    filename: string;
    filePurpose: 'CLUB_PHOTO_ORIGINAL' | 'CLUB_PHOTO_PREVIEW';
    onProgress: (progress: { uploadedSizeBytes: number }) => void;
  }) => Promise<string>;
  registerPhoto: (body: PhotoRegisterRequest) => Promise<PhotoRegisterResponse>;
  onStateChange: (state: PhotoUploadState) => void;
}

export type UsePhotoUploadParams = Omit<PhotoUploadDialogProps, 'onFocusReturn'>;

export interface PhotoUploadFormProps {
  state: PhotoUploadState;
  selectedCount: number;
  // 받는 동안은 null 이다
  meetingList: readonly PhotoMeetingResponse[] | null;
  selectedMeetingId: number | null;
  isSelectDisabled: boolean;
  isDialogDisabled: boolean;
  onSelect: (fileList: File[]) => void;
  onDelete: (selectedPhotoId: number) => void;
  onMeetingChange: (meetingId: number | null) => void;
}

export interface SelectedPhotoListProps {
  photoList: readonly SelectedPhotoItem[];
  isDialogDisabled: boolean;
  onDelete: (selectedPhotoId: number) => void;
}

export interface SelectedPhotoProps {
  photo: SelectedPhotoItem;
  photoNo: number;
  isDialogDisabled: boolean;
  onDelete: () => void;
}
