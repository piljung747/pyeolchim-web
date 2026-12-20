import type {
  ClubFieldErrorKey,
  ClubFieldErrorMessages,
  ClubImage,
  ClubVisibility,
  DayOfWeek,
  MeetingMethod,
  RegionResponse,
  RepeatType,
} from '@/services/club';

// 칸에 보이는 그대로의 값이다. 요청 본문은 content 가 이 값으로 만든다
export interface ClubRegisterFormState {
  visibility: ClubVisibility;
  clubName: string;
  introduction: string;
  meetingMethod: MeetingMethod;
  sidoName: string | null;
  sigunguName: string | null;
  maxMemberCount: string;
  // 공개 동안은 켜진 채 잠기므로, 비공개에서 고른 값을 따로 두어 비공개로 돌아올 때 되살린다
  privateJoinApprovalEnabled: boolean;
  joinQuestion: string;
  // null 은 직접 바꾸지 않았다는 뜻이고 공개 여부의 기본값을 따른다
  chatEnabled: boolean | null;
  openChatUri: string;
  repeatType: RepeatType | null;
  dayOfWeek: DayOfWeek | null;
  weekOfMonth: number | null;
  startTm: string | null;
  endTm: string | null;
  defaultPlace: string;
}

export type ClubImageFieldKey = 'representativeImage' | 'coverImage';

export interface ClubImageFieldValue {
  value: ClubImage;
  previewUri: string;
  // 올린 파일을 서버가 거부하면(200002) 이 번호로 되돌린다
  lastDefaultImageId: number;
}

export type ClubImageFieldValues = Record<ClubImageFieldKey, ClubImageFieldValue>;

export interface ClubImageFieldsProps {
  imageFields: ClubImageFieldValues;
  errorMessage: string | null;
  disabled: boolean;
  onChangeClick: (fieldKey: ClubImageFieldKey) => void;
}

export interface RegularScheduleFieldsProps {
  repeatType: RepeatType | null;
  dayOfWeek: DayOfWeek | null;
  weekOfMonth: number | null;
  startTm: string | null;
  endTm: string | null;
  defaultPlace: string;
  nextDtLabel: string | null;
  errorMessage: string | undefined;
  disabled: boolean;
  onChange: (patch: Partial<ClubRegisterFormState>) => void;
  onTouch: () => void;
}

export interface ClubImageDialogProps {
  fieldKey: ClubImageFieldKey;
  fieldValue: ClubImageFieldValue;
  clubName: string;
  isUploading: boolean;
  onDefaultImageSave: (defaultImageId: number) => void;
  onUploadSave: (file: Blob, filename: string) => void;
  onUploadFail: () => void;
  onClose: () => void;
}

export interface ImageCropAreaProps {
  bitmap: ImageBitmap;
  fieldKey: ClubImageFieldKey;
  zoom: number;
  offset: { x: number; y: number };
  onOffsetChange: (offset: { x: number; y: number }) => void;
}

export interface ClubRegisterViewProps {
  form: ClubRegisterFormState;
  joinApprovalEnabled: boolean;
  chatEnabled: boolean;
  fieldErrors: ClubFieldErrorMessages;
  regionList: readonly RegionResponse[];
  sigunguNameList: readonly string[];
  nextDtLabel: string | null;
  imageFields: ClubImageFieldValues;
  imageErrorMessage: string | null;
  isInputDisabled: boolean;
  isSubmittable: boolean;
  isSubmitting: boolean;
  submitReason: string | null;
  onFormChange: (patch: Partial<ClubRegisterFormState>) => void;
  onFieldTouch: (fieldKey: ClubFieldErrorKey) => void;
  onImageChangeClick: (fieldKey: ClubImageFieldKey) => void;
  onSubmit: () => void;
}
