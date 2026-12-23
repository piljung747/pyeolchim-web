import type { MouseEvent, ReactNode, RefObject } from 'react';

import type { RegularScheduleFormState } from '@/features/club';
import type {
  ClubCloseAvailability,
  ClubFieldErrorMessages,
  ClubImage,
  ClubImageFieldKey,
  ClubVisibility,
  MeetingMethod,
  RecruitUpdateAvailability,
  RegionResponse,
  RegularScheduleSettingResponse,
} from '@/services/club';

import type { ClubAlertFrameProps } from '../types';

export interface ClubSettingContentProps {
  clubId: number;
}

// 한 번에 하나만 뜨므로 알럿과 팝업을 값 하나로 고른다
export type ClubSettingDialog =
  | 'clubDelete'
  | 'clubPrivate'
  | 'clubClose'
  | 'inviteLinkReissue'
  | 'chatOff'
  | 'regularScheduleDelete'
  | 'clubLeave'
  | 'inviteCodeManage'
  | ClubImageFieldKey;

// 처리가 끝나거나 알럿이 닫힌 뒤 초점을 되돌리도록 누른 버튼을 함께 넘긴다
export type ButtonClickHandler = (event: MouseEvent<HTMLButtonElement>) => void;

// 처리한 실패면 true 다. false 면 공통 실패 토스트를 보인다
export type OwnErrorHandler = (error: unknown) => boolean;

export type RequestErrorHandler = (error: unknown, handleOwnError?: OwnErrorHandler) => void;

// 칸에 보이는 그대로의 값이다
export interface BasicInfoFormState {
  clubName: string;
  introduction: string;
  meetingMethod: MeetingMethod;
  sidoName: string | null;
  sigunguName: string | null;
  maxMemberCount: string;
}

export interface BasicInfoSectionProps {
  formRef: RefObject<HTMLFormElement | null>;
  isClubClosed: boolean;
  representativeImage: ClubImage;
  coverImage: ClubImage;
  form: BasicInfoFormState;
  fieldErrors: ClubFieldErrorMessages;
  regionList: readonly RegionResponse[];
  sigunguNameList: readonly string[];
  isSaving: boolean;
  onImageChangeClick: (fieldKey: ClubImageFieldKey, event: MouseEvent<HTMLButtonElement>) => void;
  onFormChange: (patch: Partial<BasicInfoFormState>) => void;
  onSave: ButtonClickHandler;
}

export interface ChatSectionProps {
  isLeader: boolean;
  isClubClosed: boolean;
  chatEnabled: boolean;
  // 끄기 알럿이 떠 있는 동안에는 저장된 값과 다르다
  isChatSwitchChecked: boolean;
  isChatEnabledUpdating: boolean;
  openChatUriInputRef: RefObject<HTMLInputElement | null>;
  openChatUri: string;
  openChatUriErrorMessage: string | undefined;
  isOpenChatUriChanged: boolean;
  isOpenChatUriSaving: boolean;
  onChatSwitchClick: ButtonClickHandler;
  onOpenChatUriChange: (openChatUri: string) => void;
  onOpenChatUriSave: ButtonClickHandler;
}

export interface VisibilitySectionProps {
  isClubClosed: boolean;
  // 비공개로 바꾸기 알럿이 떠 있는 동안에는 저장된 값과 다르다
  selectedVisibility: ClubVisibility;
  isUpdating: boolean;
  isBasicInfoSaveRequired: boolean;
  onVisibilityClick: (visibility: ClubVisibility, event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}

export interface RecruitSectionProps {
  recruitUpdateAvailability: Exclude<RecruitUpdateAvailability, 'RECRUIT_CLOSED'>;
  isUpdating: boolean;
  onRecruitUpdateClick: ButtonClickHandler;
}

export interface RegularScheduleSectionProps {
  isClubClosed: boolean;
  regularSchedule: RegularScheduleSettingResponse | null;
  // null 이면 바꾸는 중이 아니다
  form: RegularScheduleFormState | null;
  errorMessage: string | undefined;
  nextDtText: string | null;
  isSaving: boolean;
  onEditClick: () => void;
  onDeleteClick: ButtonClickHandler;
  onFormChange: (patch: Partial<RegularScheduleFormState>) => void;
  onFormTouch: () => void;
  onCancelClick: () => void;
  onSave: ButtonClickHandler;
}

export interface JoinSettingSectionProps {
  isClubClosed: boolean;
  isPublic: boolean;
  joinApprovalEnabled: boolean;
  isJoinSettingUpdating: boolean;
  joinQuestionInputRef: RefObject<HTMLInputElement | null>;
  joinQuestion: string;
  isJoinQuestionChanged: boolean;
  isJoinQuestionSaving: boolean;
  // null 은 아직 받지 못한 것이다
  inviteLinkUri: string | null;
  isInviteLinkFailed: boolean;
  unusedInviteCodeCount: number | null;
  maxUnusedInviteCodeCount: number | null;
  isInviteCodesFailed: boolean;
  isInviteCodeRegistering: boolean;
  onJoinApprovalSwitchClick: ButtonClickHandler;
  onJoinQuestionChange: (joinQuestion: string) => void;
  onJoinQuestionSave: ButtonClickHandler;
  onInviteLinkRetry: () => void;
  onInviteLinkCopy: () => void;
  onInviteLinkReissueClick: ButtonClickHandler;
  onInviteCodesRetry: () => void;
  onInviteCodeRegister: ButtonClickHandler;
  onInviteCodeManageClick: ButtonClickHandler;
}

export interface DangerSectionProps {
  clubId: number;
  isLeader: boolean;
  isClubClosed: boolean;
  // 한 번 모임과 끝난 모임은 null 이다
  clubCloseAvailability: ClubCloseAvailability | null;
  onClubCloseClick: ButtonClickHandler;
  onClubDeleteClick: ButtonClickHandler;
  onClubLeaveClick: ButtonClickHandler;
}

export interface ClubSettingViewProps {
  isLeader: boolean;
  basicInfo: BasicInfoSectionProps;
  chat: ChatSectionProps;
  visibility: Omit<VisibilitySectionProps, 'children'>;
  // 비공개 모임·끝난 모임·회차가 시작한 한 번 모임은 null 이다
  recruit: RecruitSectionProps | null;
  // 한 번 모임은 null 이다
  regularSchedule: RegularScheduleSectionProps | null;
  joinSetting: JoinSettingSectionProps;
  danger: DangerSectionProps;
}

export interface ClubSettingCardProps {
  title: string;
  titleId?: string;
  isDanger?: boolean;
  children: ReactNode;
}

export interface ClubSettingRowProps {
  title: string;
  titleId?: string;
  description: string;
  descriptionId?: string;
  children: ReactNode;
}

export type ClubSettingAlertProps = Omit<ClubAlertFrameProps, 'title' | 'description' | 'confirmLabel'>;

export interface ClubDeleteAlertProps extends ClubSettingAlertProps {
  clubName: string;
}

export interface ClubPrivateAlertProps extends ClubSettingAlertProps {
  pendingJoinRequestCount: number;
}
