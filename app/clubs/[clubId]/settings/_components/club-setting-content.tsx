'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type MouseEvent } from 'react';

import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { CLUB_CLOSED_MESSAGE, ClubImageUpdateDialog } from '@/features/club';
import {
  useClub,
  useInviteCodes,
  useInviteLink,
  useRegisterInviteCode,
} from '@/hooks/queries/club/use-club-queries';
import {
  useClubSetting,
  useCloseClub,
  useDeleteClub,
  useDeleteRegularSchedule,
  useReissueInviteLink,
  useUpdateChatEnabled,
  useUpdateJoinSetting,
  useUpdateOpenChatUri,
  useUpdateRecruit,
  useUpdateVisibility,
} from '@/hooks/queries/club/use-club-setting-queries';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { useSingleRequest } from '@/hooks/use-single-request';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_ERROR_CODE,
  getClubFieldErrorMessages,
  getErrorCode,
  isBadRequestError,
  isClubClosedError,
  isClubManager,
  isClubMemberCountExceededError,
  isClubMemberRequiredError,
  isForbiddenError,
  isMeetingNotEndedError,
  isRecruitClosedError,
  joinSettingUpdateSchema,
  openChatUriUpdateSchema,
  type ClubResponse,
  type ClubSettingResponse,
  type ClubVisibility,
} from '@/services/club';

import { NotFoundView } from '../../../../_components/not-found-view';
import { ClubFrame } from '../../_components/club-frame';
import { ClubLeaveAlert } from '../../_components/club-leave-alert';
import { InviteCodeManageDialog } from '../../_components/invite-code-manage-dialog';
import { CLUB_FRAME_TEXT, INVITE_SHARE_DIALOG_TEXT } from '../../constants';
import {
  CHAT_OFF_ALERT_TEXT,
  CLUB_CLOSE_ALERT_TEXT,
  CLUB_DELETE_ALERT_TEXT,
  CLUB_PRIVATE_ALERT_TEXT,
  CLUB_SETTING_TEXT,
  INVITE_LINK_REISSUE_ALERT_TEXT,
  REGULAR_SCHEDULE_DELETE_ALERT_TEXT,
} from '../constants';
import type { ClubSettingContentProps, ClubSettingDialog, RequestErrorHandler } from '../types';
import { ChatOffAlert } from './chat-off-alert';
import { ClubCloseAlert } from './club-close-alert';
import { ClubDeleteAlert } from './club-delete-alert';
import { ClubPrivateAlert } from './club-private-alert';
import { ClubSettingView } from './club-setting-view';
import { InviteLinkReissueAlert } from './invite-link-reissue-alert';
import { RegularScheduleDeleteAlert } from './regular-schedule-delete-alert';
import { useBasicInfoForm } from './use-basic-info-form';
import { useRegularScheduleForm } from './use-regular-schedule-form';

const styles = {
  root: 'mx-auto flex w-full max-w-210 flex-col gap-4 pt-6 outline-none md:gap-6 md:pt-10',
} as const;

export function ClubSettingContent({ clubId }: ClubSettingContentProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { data: club, refetch: refetchClub } = useClub(clubId);
  const isManager = club !== undefined && isClubManager(club.myMemberRole);
  const isClubClosed = club?.clubClosed ?? false;
  const {
    data: setting,
    error: settingError,
    refetch: refetchSetting,
  } = useClubSetting(clubId, { enabled: isManager });
  const { data: inviteLink, error: inviteLinkError, refetch: refetchInviteLink } = useInviteLink(clubId, {
    enabled: isManager,
  });
  const { data: inviteCodes, error: inviteCodesError, refetch: refetchInviteCodes } = useInviteCodes(clubId, {
    enabled: isManager,
  });

  const visibilityMutation = useUpdateVisibility(clubId);
  const recruitMutation = useUpdateRecruit(clubId);
  const chatEnabledMutation = useUpdateChatEnabled(clubId);
  const openChatUriMutation = useUpdateOpenChatUri(clubId);
  const joinSettingMutation = useUpdateJoinSetting(clubId);
  const deleteRegularScheduleMutation = useDeleteRegularSchedule(clubId);
  const reissueInviteLinkMutation = useReissueInviteLink(clubId);
  const registerInviteCodeMutation = useRegisterInviteCode();
  const closeClubMutation = useCloseClub(clubId);
  const deleteClubMutation = useDeleteClub(clubId);

  const visibilityRequest = useSingleRequest();
  const recruitRequest = useSingleRequest();
  const chatEnabledRequest = useSingleRequest();
  const openChatUriRequest = useSingleRequest();
  const joinSettingRequest = useSingleRequest();
  const deleteRegularScheduleRequest = useSingleRequest();
  const reissueInviteLinkRequest = useSingleRequest();
  const registerInviteCodeRequest = useSingleRequest();
  const closeClubRequest = useSingleRequest();
  const deleteClubRequest = useSingleRequest();

  const [openedDialog, setOpenedDialog] = useState<ClubSettingDialog | null>(null);
  // 알럿이 닫히기 전에 다시 받은 수로 문구가 바뀌지 않게 여는 때의 수를 따로 둔다
  const [pendingJoinRequestCount, setPendingJoinRequestCount] = useState(0);
  // null 은 고치지 않은 것이고, 그때는 다시 받은 값을 그대로 보인다
  const [editedJoinQuestion, setEditedJoinQuestion] = useState<string | null>(null);
  const [editedOpenChatUri, setEditedOpenChatUri] = useState<string | null>(null);
  const [openChatUriErrorMessage, setOpenChatUriErrorMessage] = useState<string | undefined>(undefined);
  // 저장 앞에 설정을 다시 받는 동안도 저장 중으로 본다
  const [isJoinQuestionSaving, setIsJoinQuestionSaving] = useState(false);
  // 승인을 끄면 서버가 질문을 지운다. 다시 켤 때 함께 보내 되살린다. undefined 는 기억하지 않음이고 null 은 질문 없음이다
  const joinQuestionBeforeApprovalOffRef = useRef<string | null | undefined>(undefined);

  // 끄기가 저장되지 않아 승인이 켜진 채면 그 뒤에 질문이 바뀔 수 있으므로, 기억한 질문도 받은 값을 따른다
  useEffect(() => {
    if (setting?.joinApprovalEnabled && joinQuestionBeforeApprovalOffRef.current !== undefined) {
      joinQuestionBeforeApprovalOffRef.current = setting.joinQuestion;
    }
  }, [setting]);

  const rootRef = useRef<HTMLDivElement>(null);
  const joinQuestionInputRef = useRef<HTMLInputElement>(null);
  const openChatUriInputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  const focusRoot = () => rootRef.current?.focus({ preventScroll: true });

  const focusOpener = () => {
    const opener = openerRef.current;
    if (opener?.isConnected && !opener.disabled) opener.focus({ preventScroll: true });
    else focusRoot();
  };

  const openDialog = (dialog: ClubSettingDialog, event: MouseEvent<HTMLButtonElement>) => {
    openerRef.current = event.currentTarget;
    setOpenedDialog(dialog);
  };

  const closeDialog = () => setOpenedDialog(null);

  const handleRequestError: RequestErrorHandler = (error, handleOwnError) => {
    if (isUnauthorizedError(error)) return;
    // 훅이 다시 받은 모임 조회가 모임원 전용 화면으로 이유를 보인다
    if (isClubMemberRequiredError(error)) return closeDialog();
    if (isForbiddenError(error)) {
      closeDialog();
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      return;
    }
    if (isClubClosedError(error)) {
      closeDialog();
      showToast({ message: CLUB_CLOSED_MESSAGE });
      return;
    }
    if (handleOwnError?.(error)) return;
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  };

  const getLatestSetting = async (): Promise<ClubSettingResponse | null> => {
    const { data: latestSetting, error, isError } = await refetchSetting();
    if (!isError && latestSetting !== undefined) return latestSetting;
    // 저장을 거치지 않아 훅이 모임 조회를 다시 받지 않는다. 여기서 받아야 바뀐 역할이 화면에 보인다
    if (isClubMemberRequiredError(error) || isForbiddenError(error)) void refetchClub();
    handleRequestError(error);
    return null;
  };

  const isPublicUpdating = visibilityMutation.isPending && visibilityMutation.variables.visibility === 'PUBLIC';
  const isJoinSettingUpdating = joinSettingMutation.isPending || isJoinQuestionSaving;
  const isChatTurningOn = chatEnabledMutation.isPending && chatEnabledMutation.variables.chatEnabled;
  const rememberVisibilityRadio = useReturnFocus(isPublicUpdating, focusRoot);
  const rememberRecruitButton = useReturnFocus(recruitMutation.isPending, focusRoot);
  const rememberChatSwitch = useReturnFocus(isChatTurningOn, focusRoot);
  const rememberInviteCodeRegisterButton = useReturnFocus(registerInviteCodeMutation.isPending, focusRoot);
  // 저장하면 값이 그대로라 [저장] 이 다시 비활성이 되므로 초점을 칸으로 옮긴다
  const rememberOpenChatUriSaveButton = useReturnFocus(openChatUriMutation.isPending, () =>
    (openChatUriInputRef.current ?? rootRef.current)?.focus({ preventScroll: true })
  );
  const rememberJoinSettingButton = useReturnFocus(isJoinSettingUpdating, () =>
    (joinQuestionInputRef.current ?? rootRef.current)?.focus({ preventScroll: true })
  );

  const basicInfo = useBasicInfoForm({
    clubId,
    clubType: club?.clubType ?? 'REGULAR',
    setting,
    isClubClosed,
    getLatestSetting,
    onRequestError: handleRequestError,
    focusFallback: focusRoot,
  });
  const regularScheduleForm = useRegularScheduleForm({
    clubId,
    regularSchedule: setting?.regularSchedule ?? null,
    onRequestError: handleRequestError,
    focusFallback: focusRoot,
  });

  if (isManager && isClubMemberRequiredError(settingError)) {
    return <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />;
  }

  // 900005 는 그새 내 역할이 바뀐 것이라, 모임 조회를 다시 받아야 관리자 화면이 사라진다
  const handleSettingRetry = () => {
    if (isForbiddenError(settingError)) void refetchClub();
    void refetchSetting();
  };

  const openPrivateAlert = async () => {
    if (!visibilityRequest.start()) return;
    const latestSetting = await getLatestSetting();
    visibilityRequest.finish();
    if (latestSetting === null || latestSetting.visibility === 'PRIVATE') return;
    setPendingJoinRequestCount(latestSetting.pendingJoinRequestCount);
    // 다시 받는 사이에 다른 알럿을 열었으면 그 알럿을 바꿔치기하지 않는다
    setOpenedDialog((current) => current ?? 'clubPrivate');
  };

  const handleVisibilityClick = (visibility: ClubVisibility, event: MouseEvent<HTMLButtonElement>) => {
    if (setting === undefined || visibility === setting.visibility) return;
    if (visibility === 'PRIVATE') {
      openerRef.current = event.currentTarget;
      void openPrivateAlert();
      return;
    }
    if (!visibilityRequest.start()) return;
    rememberVisibilityRadio(event);
    visibilityMutation.mutate(
      { visibility },
      {
        onSuccess: basicInfo.clearErrors,
        onError: (error) => handleRequestError(error, basicInfo.showPublicRejected),
        onSettled: visibilityRequest.finish,
      }
    );
  };

  const handlePrivateConfirm = () => {
    if (!visibilityRequest.start()) return;
    visibilityMutation.mutate(
      { visibility: 'PRIVATE' },
      {
        onSuccess: () => {
          closeDialog();
          showToast({ message: CLUB_PRIVATE_ALERT_TEXT.UPDATED });
        },
        onError: (error) => handleRequestError(error),
        onSettled: visibilityRequest.finish,
      }
    );
  };

  const handleRecruitUpdateClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (setting === undefined || !recruitRequest.start()) return;
    const recruitClosedByManager = setting.recruitUpdateAvailability === 'CLOSE_AVAILABLE';
    rememberRecruitButton(event);
    recruitMutation.mutate(
      { recruitClosedByManager },
      {
        onSuccess: () =>
          showToast({
            message: recruitClosedByManager ? CLUB_SETTING_TEXT.RECRUIT_CLOSED : CLUB_SETTING_TEXT.RECRUIT_REOPENED,
          }),
        // 정원 참·시작한 한 번 모임·비공개로 바뀐 모임은 훅이 다시 받은 설정이 버튼의 새 상태로 보인다
        onError: (error) =>
          handleRequestError(
            error,
            (ownError) =>
              isClubMemberCountExceededError(ownError) || isRecruitClosedError(ownError) || isBadRequestError(ownError)
          ),
        onSettled: recruitRequest.finish,
      }
    );
  };

  const clearOpenChatUriEdit = () => {
    setEditedOpenChatUri(null);
    setOpenChatUriErrorMessage(undefined);
  };

  const handleChatSwitchClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (setting === undefined) return;
    if (setting.chatEnabled) {
      // 켜기의 응답을 잃었으면 고치던 링크가 남아 있어, 끈 뒤 다시 나오는 칸에 보이지 않게 비운다
      clearOpenChatUriEdit();
      openDialog('chatOff', event);
      return;
    }
    if (!chatEnabledRequest.start()) return;
    rememberChatSwitch(event);
    chatEnabledMutation.mutate(
      { chatEnabled: true },
      {
        onSuccess: () => {
          clearOpenChatUriEdit();
          showToast({ message: CLUB_SETTING_TEXT.CHAT_ON });
        },
        onError: (error) => handleRequestError(error),
        onSettled: chatEnabledRequest.finish,
      }
    );
  };

  const handleChatOffConfirm = () => {
    if (!chatEnabledRequest.start()) return;
    chatEnabledMutation.mutate(
      { chatEnabled: false },
      {
        onSuccess: () => {
          closeDialog();
          showToast({ message: CHAT_OFF_ALERT_TEXT.CHAT_OFF });
        },
        onError: (error) => handleRequestError(error),
        onSettled: chatEnabledRequest.finish,
      }
    );
  };

  const savedOpenChatUri = setting?.openChatUri ?? '';
  const openChatUri = isClubClosed ? savedOpenChatUri : (editedOpenChatUri ?? savedOpenChatUri);

  const handleOpenChatUriChange = (nextOpenChatUri: string) => {
    setEditedOpenChatUri(nextOpenChatUri);
    setOpenChatUriErrorMessage(undefined);
  };

  const handleOpenChatUriSave = (event: MouseEvent<HTMLButtonElement>) => {
    const parsed = openChatUriUpdateSchema.safeParse({ openChatUri });
    if (!parsed.success) {
      setOpenChatUriErrorMessage(getClubFieldErrorMessages(parsed.error).openChatUri);
      openChatUriInputRef.current?.focus();
      return;
    }
    if (!openChatUriRequest.start()) return;
    rememberOpenChatUriSaveButton(event);
    openChatUriMutation.mutate(parsed.data, {
      onSuccess: () => {
        clearOpenChatUriEdit();
        showToast({ message: CLUB_SETTING_TEXT.SAVED });
      },
      onError: (error) => handleRequestError(error),
      onSettled: openChatUriRequest.finish,
    });
  };

  const savedJoinQuestion = setting?.joinQuestion ?? '';
  const joinQuestion = isClubClosed ? savedJoinQuestion : (editedJoinQuestion ?? savedJoinQuestion);

  // 승인을 켤 때는 고치다 만 질문이 아니라 끄기 전에 저장된 질문을 싣는다
  const handleJoinApprovalSwitchClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (setting === undefined || !joinSettingRequest.start()) return;
    const joinApprovalEnabled = !setting.joinApprovalEnabled;
    // 끄기의 응답을 잃어도 서버에는 저장됐을 수 있으므로 보내기 전에 기억한다
    if (!joinApprovalEnabled) joinQuestionBeforeApprovalOffRef.current = setting.joinQuestion;
    rememberJoinSettingButton(event);
    joinSettingMutation.mutate(
      {
        joinApprovalEnabled,
        joinQuestion: joinApprovalEnabled ? (joinQuestionBeforeApprovalOffRef.current ?? null) : null,
      },
      {
        onSuccess: () => {
          if (joinApprovalEnabled) joinQuestionBeforeApprovalOffRef.current = undefined;
          showToast({ message: CLUB_SETTING_TEXT.SAVED });
        },
        onError: (error) => handleRequestError(error),
        onSettled: joinSettingRequest.finish,
      }
    );
  };

  const finishJoinQuestionSave = () => {
    joinSettingRequest.finish();
    setIsJoinQuestionSaving(false);
  };

  const handleJoinQuestionSave = async (event: MouseEvent<HTMLButtonElement>) => {
    if (setting === undefined) return;
    const parsed = joinSettingUpdateSchema.safeParse({
      joinApprovalEnabled: setting.joinApprovalEnabled,
      joinQuestion,
    });
    if (!parsed.success || !joinSettingRequest.start()) return;
    rememberJoinSettingButton(event);
    setIsJoinQuestionSaving(true);
    // 질문은 승인 값과 함께만 저장된다. 다른 관리자가 그새 끈 승인을 옛 값으로 다시 켜지 않게 보내기 직전에 확인한다
    const latestSetting = await getLatestSetting();
    if (latestSetting === null) return finishJoinQuestionSave();
    if (!latestSetting.joinApprovalEnabled) {
      finishJoinQuestionSave();
      showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      return;
    }
    joinSettingMutation.mutate(parsed.data, {
      onSuccess: () => {
        setEditedJoinQuestion(null);
        showToast({ message: CLUB_SETTING_TEXT.SAVED });
      },
      onError: (error) => handleRequestError(error),
      onSettled: finishJoinQuestionSave,
    });
  };

  const handleRegularScheduleDeleteConfirm = () => {
    if (!deleteRegularScheduleRequest.start()) return;
    deleteRegularScheduleMutation.mutate(undefined, {
      onSuccess: () => {
        closeDialog();
        showToast({ message: REGULAR_SCHEDULE_DELETE_ALERT_TEXT.DELETED });
      },
      onError: (error) => handleRequestError(error),
      onSettled: deleteRegularScheduleRequest.finish,
    });
  };

  // 컴포넌트가 서버에서도 그려질 수 있지만 토큰은 브라우저에서만 받으므로 window 를 읽어도 된다
  const inviteLinkUri = inviteLink ? `${window.location.origin}${ROUTES.INVITE(inviteLink.inviteLinkToken)}` : null;

  // 그새 내 역할이 바뀌어 받지 못한 것일 수 있어, 모임 조회도 다시 받아야 관리자 화면이 사라진다
  const handleInviteLinkRetry = () => {
    void refetchClub();
    void refetchInviteLink();
  };

  const handleInviteCodesRetry = () => {
    void refetchClub();
    void refetchInviteCodes();
  };

  const handleInviteLinkCopy = () => {
    if (inviteLinkUri === null) return;
    navigator.clipboard.writeText(inviteLinkUri).then(
      () => showToast({ message: INVITE_SHARE_DIALOG_TEXT.INVITE_LINK_COPIED }),
      () => showToast({ message: COMMON_MESSAGE.REQ_FAILED })
    );
  };

  const handleInviteLinkReissueConfirm = () => {
    if (!reissueInviteLinkRequest.start()) return;
    reissueInviteLinkMutation.mutate(undefined, {
      onSuccess: () => {
        closeDialog();
        showToast({ message: INVITE_LINK_REISSUE_ALERT_TEXT.REISSUED });
      },
      onError: (error) => handleRequestError(error),
      onSettled: reissueInviteLinkRequest.finish,
    });
  };

  const handleInviteCodeRegister = (event: MouseEvent<HTMLButtonElement>) => {
    if (!registerInviteCodeRequest.start()) return;
    rememberInviteCodeRegisterButton(event);
    registerInviteCodeMutation.mutate(clubId, {
      onSuccess: () => showToast({ message: INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_REGISTERED }),
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        if (getErrorCode(error) === CLUB_ERROR_CODE.UNUSED_INVITE_CODE_COUNT_EXCEEDED) {
          void refetchInviteCodes();
          return;
        }
        showToast({ message: isClubClosedError(error) ? CLUB_CLOSED_MESSAGE : COMMON_MESSAGE.REQ_FAILED });
      },
      onSettled: registerInviteCodeRequest.finish,
    });
  };

  // 끝내기와 삭제는 성공해도 풀지 않는다. 다른 화면으로 옮겨 가는 동안 다시 누를 수 없어야 한다
  const handleClubCloseConfirm = () => {
    if (!closeClubRequest.start()) return;
    closeClubMutation.mutate(undefined, {
      onSuccess: () => {
        router.replace(ROUTES.CLUB_HOME(clubId));
        showToast({ message: CLUB_CLOSE_ALERT_TEXT.CLOSED });
      },
      onError: (error) => {
        closeClubRequest.finish();
        handleRequestError(error, (ownError) => {
          if (!isMeetingNotEndedError(ownError)) return false;
          closeDialog();
          showToast({ message: CLUB_SETTING_TEXT.MEETING_NOT_ENDED });
          return true;
        });
      },
    });
  };

  const handleClubDeleteConfirm = () => {
    if (!deleteClubRequest.start()) return;
    deleteClubMutation.mutate(undefined, {
      onSuccess: () => {
        router.replace(ROUTES.HOME);
        showToast({ message: CLUB_DELETE_ALERT_TEXT.DELETED });
      },
      onError: (error) => {
        deleteClubRequest.finish();
        // 다른 사람이 이미 삭제했다
        if (isClubMemberRequiredError(error)) router.replace(ROUTES.MY_CLUBS);
        handleRequestError(error);
      },
    });
  };

  // 401 은 로그인으로 보내는 중이라 실패로 그리지 않는다
  const isFailed = (data: unknown, error: unknown): boolean =>
    data === undefined && error !== null && !isUnauthorizedError(error);

  const renderSetting = ({ clubType, myMemberRole, representativeImage, coverImage }: ClubResponse) => {
    if (setting === undefined || basicInfo.form === null) {
      return isFailed(setting, settingError) ? (
        <SectionFailed onRetry={handleSettingRetry} />
      ) : (
        <SectionSkeleton variant="card" />
      );
    }
    const { recruitUpdateAvailability } = setting;
    const isLeader = myMemberRole === 'LEADER';
    return (
      <ClubSettingView
        isLeader={isLeader}
        basicInfo={{
          formRef: basicInfo.formRef,
          isClubClosed,
          representativeImage,
          coverImage,
          form: basicInfo.form,
          fieldErrors: basicInfo.fieldErrors,
          regionList: basicInfo.regionList,
          sigunguNameList: basicInfo.sigunguNameList,
          isSaving: basicInfo.isSaving,
          onImageChangeClick: openDialog,
          onFormChange: basicInfo.handleFormChange,
          onSave: basicInfo.handleSave,
        }}
        chat={{
          isLeader,
          isClubClosed,
          chatEnabled: setting.chatEnabled,
          isChatSwitchChecked: setting.chatEnabled && openedDialog !== 'chatOff',
          isChatEnabledUpdating: isChatTurningOn,
          openChatUriInputRef,
          openChatUri,
          openChatUriErrorMessage: isClubClosed ? undefined : openChatUriErrorMessage,
          isOpenChatUriChanged: openChatUri.trim() !== savedOpenChatUri,
          isOpenChatUriSaving: openChatUriMutation.isPending,
          onChatSwitchClick: handleChatSwitchClick,
          onOpenChatUriChange: handleOpenChatUriChange,
          onOpenChatUriSave: handleOpenChatUriSave,
        }}
        visibility={{
          isClubClosed,
          selectedVisibility: openedDialog === 'clubPrivate' ? 'PRIVATE' : setting.visibility,
          isUpdating: isPublicUpdating,
          isBasicInfoSaveRequired: basicInfo.isSaveRequired,
          onVisibilityClick: handleVisibilityClick,
        }}
        recruit={
          isClubClosed || recruitUpdateAvailability === null || recruitUpdateAvailability === 'RECRUIT_CLOSED'
            ? null
            : {
                recruitUpdateAvailability,
                isUpdating: recruitMutation.isPending,
                onRecruitUpdateClick: handleRecruitUpdateClick,
              }
        }
        regularSchedule={
          clubType === 'ONE_TIME'
            ? null
            : {
                isClubClosed,
                regularSchedule: setting.regularSchedule,
                form: regularScheduleForm.form,
                errorMessage: regularScheduleForm.errorMessage,
                nextDtText: regularScheduleForm.nextDtText,
                isSaving: regularScheduleForm.isSaving,
                onEditClick: regularScheduleForm.openForm,
                onDeleteClick: (event) => openDialog('regularScheduleDelete', event),
                onFormChange: regularScheduleForm.handleFormChange,
                onFormTouch: regularScheduleForm.handleFormTouch,
                onCancelClick: regularScheduleForm.closeForm,
                onSave: regularScheduleForm.handleSave,
              }
        }
        joinSetting={{
          isClubClosed,
          isPublic: setting.visibility === 'PUBLIC',
          joinApprovalEnabled: setting.joinApprovalEnabled,
          isJoinSettingUpdating,
          joinQuestionInputRef,
          joinQuestion,
          isJoinQuestionChanged: joinQuestion.trim() !== savedJoinQuestion,
          isJoinQuestionSaving,
          inviteLinkUri,
          isInviteLinkFailed: isFailed(inviteLink, inviteLinkError),
          unusedInviteCodeCount: inviteCodes?.unusedInviteCodeCount ?? null,
          maxUnusedInviteCodeCount: inviteCodes?.maxUnusedInviteCodeCount ?? null,
          isInviteCodesFailed: isFailed(inviteCodes, inviteCodesError),
          isInviteCodeRegistering: registerInviteCodeMutation.isPending,
          onJoinApprovalSwitchClick: handleJoinApprovalSwitchClick,
          onJoinQuestionChange: setEditedJoinQuestion,
          onJoinQuestionSave: handleJoinQuestionSave,
          onInviteLinkRetry: handleInviteLinkRetry,
          onInviteLinkCopy: handleInviteLinkCopy,
          onInviteLinkReissueClick: (event) => openDialog('inviteLinkReissue', event),
          onInviteCodesRetry: handleInviteCodesRetry,
          onInviteCodeRegister: handleInviteCodeRegister,
          onInviteCodeManageClick: (event) => openDialog('inviteCodeManage', event),
        }}
        danger={{
          clubId,
          isLeader,
          isClubClosed,
          clubCloseAvailability: setting.clubCloseAvailability,
          onClubCloseClick: (event) => openDialog('clubClose', event),
          onClubDeleteClick: (event) => openDialog('clubDelete', event),
          onClubLeaveClick: (event) => openDialog('clubLeave', event),
        }}
      />
    );
  };

  const alertProps = { onClose: closeDialog, onFocusReturn: focusOpener };

  return (
    <>
      <ClubFrame clubId={clubId} selectedTab="settings" isClubManagerRequired>
        {(frameClub) => (
          <div ref={rootRef} tabIndex={-1} className={styles.root}>
            {renderSetting(frameClub)}
          </div>
        )}
      </ClubFrame>
      {isManager && (
        <>
          <ClubDeleteAlert
            {...alertProps}
            isOpen={openedDialog === 'clubDelete'}
            isPending={deleteClubMutation.isPending || deleteClubMutation.isSuccess}
            clubName={club.clubName}
            onConfirm={handleClubDeleteConfirm}
          />
          <ClubPrivateAlert
            {...alertProps}
            isOpen={openedDialog === 'clubPrivate'}
            isPending={visibilityMutation.isPending}
            pendingJoinRequestCount={pendingJoinRequestCount}
            onConfirm={handlePrivateConfirm}
          />
          <ClubCloseAlert
            {...alertProps}
            isOpen={openedDialog === 'clubClose'}
            isPending={closeClubMutation.isPending || closeClubMutation.isSuccess}
            onConfirm={handleClubCloseConfirm}
          />
          <InviteLinkReissueAlert
            {...alertProps}
            isOpen={openedDialog === 'inviteLinkReissue'}
            isPending={reissueInviteLinkMutation.isPending}
            onConfirm={handleInviteLinkReissueConfirm}
          />
          <ChatOffAlert
            {...alertProps}
            isOpen={openedDialog === 'chatOff'}
            isPending={chatEnabledMutation.isPending}
            onConfirm={handleChatOffConfirm}
          />
          <RegularScheduleDeleteAlert
            {...alertProps}
            isOpen={openedDialog === 'regularScheduleDelete'}
            isPending={deleteRegularScheduleMutation.isPending}
            onConfirm={handleRegularScheduleDeleteConfirm}
          />
          <ClubLeaveAlert {...alertProps} clubId={clubId} isOpen={openedDialog === 'clubLeave'} />
          {(openedDialog === 'representativeImage' || openedDialog === 'coverImage') && (
            <ClubImageUpdateDialog
              {...alertProps}
              key={openedDialog}
              clubId={clubId}
              fieldKey={openedDialog}
              clubImage={club[openedDialog]}
              clubName={club.clubName}
              photoSelectable={setting?.photoSelectable ?? false}
            />
          )}
          {openedDialog === 'inviteCodeManage' && (
            <InviteCodeManageDialog {...alertProps} clubId={clubId} isClubClosed={isClubClosed} />
          )}
        </>
      )}
    </>
  );
}
