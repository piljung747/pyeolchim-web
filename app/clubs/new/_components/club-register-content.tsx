'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import { saveInviteShareClubId } from '@/features/club';
import {
  useMyClubParticipation,
  useRegions,
  useRegisterClub,
  useRegularScheduleNextDts,
} from '@/hooks/queries/club/use-club-queries';
import { useUploadFile } from '@/hooks/queries/file/use-file-queries';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_ERROR_CODE,
  CLUB_FIELD_ERROR_MESSAGE,
  DEFAULT_IMAGE_COUNT,
  DEFAULT_IMAGE_SRC,
  clubRegisterSchema,
  getClubFieldErrorMessages,
  getErrorCode,
  isUnknownResultError,
  type ClubFieldErrorKey,
  type ClubFieldErrorMessages,
  type ClubImageFieldKey,
  type ClubRegisterRequest,
} from '@/services/club';

import {
  CLUB_IMAGE_FIELD_KEY_LIST,
  CLUB_IMAGE_FIELD_RULE,
  CLUB_REGISTER_TEXT,
  DAY_OF_WEEK_OPTION_LIST,
  INITIAL_CLUB_REGISTER_FORM,
} from '../constants';
import type {
  ClubImageFieldValue,
  ClubImageFieldValues,
  ClubRegisterFormState,
} from '../types';
import { ClubImageDialog } from './club-image-dialog';
import { ClubRegisterView } from './club-register-view';

// 이유 한 줄은 화면 위에서부터 맞지 않은 첫 칸 하나를 고른다
const FIELD_ERROR_KEY_ORDER: readonly ClubFieldErrorKey[] = [
  'clubName',
  'introduction',
  'sidoName',
  'sigunguName',
  'regularSchedule',
  'maxMemberCount',
  'openChatUri',
];

// 칸을 고치면 그 칸에 붙은 서버 오류 문구를 지운다
const FORM_KEY_TO_FIELD_ERROR_KEY_LIST: Partial<Record<keyof ClubRegisterFormState, readonly ClubFieldErrorKey[]>> = {
  clubType: ['regularSchedule'],
  visibility: ['introduction', 'sidoName', 'sigunguName'],
  clubName: ['clubName'],
  introduction: ['introduction'],
  meetingMethod: ['sidoName', 'sigunguName'],
  sidoName: ['sidoName', 'sigunguName'],
  sigunguName: ['sidoName', 'sigunguName'],
  maxMemberCount: ['maxMemberCount'],
  chatEnabled: ['openChatUri'],
  openChatUri: ['openChatUri'],
  repeatType: ['regularSchedule'],
  dayOfWeek: ['regularSchedule'],
  weekOfMonth: ['regularSchedule'],
  startTm: ['regularSchedule'],
  endTm: ['regularSchedule'],
};

const toDefaultImageFieldValue = (fieldKey: ClubImageFieldKey, defaultImageId: number): ClubImageFieldValue => ({
  value: { defaultImageId, fileId: null },
  previewUri: DEFAULT_IMAGE_SRC[defaultImageId][fieldKey],
  lastDefaultImageId: defaultImageId,
});

const isBlobUri = (uri: string) => uri.startsWith('blob:');

// 날짜만 다루므로 UTC 로 읽어 실행 환경의 시간대에 따라 요일이 밀리지 않게 한다
const formatNextDt = (nextDt: string): string => {
  const [year, month, day] = nextDt.split('-').map(Number);
  const weekdayIndex = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
  return CLUB_REGISTER_TEXT.NEXT_DT(month, day, DAY_OF_WEEK_OPTION_LIST[weekdayIndex].shortLabel);
};

export function ClubRegisterContent() {
  const router = useRouter();
  const { showToast, hideToast } = useToast();
  const participation = useMyClubParticipation();
  const regions = useRegions();
  const registerMutation = useRegisterClub();
  const uploadMutation = useUploadFile();

  // 결과 모름 뒤 [다시 확인]·[모임 만들기] 가 같은 번호로 다시 보내야 서버가 두 번 만들지 않는다
  const [clubRegisterReqId] = useState(() => crypto.randomUUID());
  // 서버 HTML 에는 이 화면이 그려지지 않으므로(세션 게이트 뒤) 무작위 번호가 하이드레이션을 어긋나게 하지 않는다
  const [initialDefaultImageId] = useState(() => Math.floor(Math.random() * DEFAULT_IMAGE_COUNT) + 1);
  const [maxParticipatingClubCount, setMaxParticipatingClubCount] = useState<number | null>(null);
  const [form, setForm] = useState(INITIAL_CLUB_REGISTER_FORM);
  const [imageFields, setImageFields] = useState<ClubImageFieldValues>(() => ({
    representativeImage: toDefaultImageFieldValue('representativeImage', initialDefaultImageId),
    coverImage: toDefaultImageFieldValue('coverImage', initialDefaultImageId),
  }));
  const [imageErrorMessage, setImageErrorMessage] = useState<string | null>(null);
  const [openedImageField, setOpenedImageField] = useState<ClubImageFieldKey | null>(null);
  const [touched, setTouched] = useState<Partial<Record<ClubFieldErrorKey, true>>>({});
  const [serverFieldErrors, setServerFieldErrors] = useState<ClubFieldErrorMessages>({});
  // 처리됐을지 모르는 본문을 결과를 알 때까지 그대로 다시 보낸다
  const [unknownResultClubReq, setUnknownResultClubReq] = useState<ClubRegisterRequest | null>(null);
  const unknownResultToastIdRef = useRef<number | null>(null);
  // 진입 판정은 한 번만 한다. 만들기 성공 뒤 참여 수를 다시 불러오면 상한에 닿아도 홈으로 돌려보내지 않아야 한다
  const hasJudgedEntryRef = useRef(false);
  const createdPreviewUriListRef = useRef<string[]>([]);

  const participationData = participation.data;
  const participationFailedDtm =
    participation.isError && participationData === undefined && !isUnauthorizedError(participation.error)
      ? participation.errorUpdatedAt
      : 0;

  useEffect(() => {
    if (hasJudgedEntryRef.current || participationData === undefined) return;
    hasJudgedEntryRef.current = true;
    const { participatingClubCount, maxParticipatingClubCount: max } = participationData;
    if (participatingClubCount >= max) {
      showToast({ message: CLUB_REGISTER_TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED(max) });
      router.replace(ROUTES.MY_CLUBS);
      return;
    }
    setMaxParticipatingClubCount(max);
  }, [participationData, router, showToast]);

  useEffect(() => {
    if (participationFailedDtm > 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
  }, [participationFailedDtm, showToast]);

  // 화면을 떠난 뒤의 [다시 확인] 은 이어 갈 화면이 없으므로 결과 모름 토스트를 함께 닫는다
  useEffect(
    () => () => {
      if (unknownResultToastIdRef.current !== null) hideToast(unknownResultToastIdRef.current);
    },
    [hideToast]
  );

  useEffect(
    () => () => {
      for (const uri of createdPreviewUriListRef.current) URL.revokeObjectURL(uri);
    },
    []
  );

  const isPublic = form.visibility === 'PUBLIC';
  const joinApprovalEnabled = isPublic || form.privateJoinApprovalEnabled;
  const chatEnabled = form.chatEnabled ?? isPublic;
  const isRegionVisible = form.meetingMethod !== 'ONLINE';
  const regionList = regions.data ?? [];
  const sigunguNameList = regionList.find((region) => region.sidoName === form.sidoName)?.sigunguNameList ?? [];
  const isMonthly = form.repeatType === 'MONTHLY_NTH_WEEKDAY';
  // 한 번 모임이면 정기 일정 칸을 숨기고 보내지 않는다. 숨긴 값은 form 에 남겨 정기 모임으로 돌아오면 다시 보인다
  const isRegularScheduleVisible = form.clubType === 'REGULAR';

  const parsed = clubRegisterSchema.safeParse({
    visibility: form.visibility,
    clubName: form.clubName,
    introduction: form.introduction,
    meetingMethod: form.meetingMethod,
    sidoName: isRegionVisible ? form.sidoName : null,
    sigunguName: isRegionVisible ? form.sigunguName : null,
    maxMemberCount: form.maxMemberCount.trim() === '' ? Number.NaN : Number(form.maxMemberCount),
    joinApprovalEnabled,
    joinQuestion: joinApprovalEnabled ? form.joinQuestion : null,
    chatEnabled,
    openChatUri: chatEnabled ? null : form.openChatUri,
    regularSchedule:
      !isRegularScheduleVisible || form.repeatType === null
        ? null
        : {
            repeatType: form.repeatType,
            dayOfWeek: form.dayOfWeek,
            weekOfMonth: isMonthly ? form.weekOfMonth : null,
            startTm: form.startTm,
            endTm: form.endTm,
            defaultPlace: form.defaultPlace,
          },
    representativeImage: imageFields.representativeImage.value,
    coverImage: imageFields.coverImage.value,
  });

  const formFieldErrors: ClubFieldErrorMessages = parsed.success ? {} : getClubFieldErrorMessages(parsed.error);
  // 시·군·구가 있어야 하는지는 고른 시·도의 목록에 달려 있어 스키마 밖에서 본다
  if (isRegionVisible && form.sidoName !== null && sigunguNameList.length > 0 && form.sigunguName === null) {
    formFieldErrors.sigunguName = CLUB_FIELD_ERROR_MESSAGE.sigunguName;
  }
  const isFormValid = parsed.success && Object.keys(formFieldErrors).length === 0;

  const visibleFieldErrors: ClubFieldErrorMessages = {};
  for (const key of FIELD_ERROR_KEY_ORDER) {
    const isTouched = key === 'sigunguName' ? touched.sidoName : touched[key];
    const message = serverFieldErrors[key] ?? (isTouched ? formFieldErrors[key] : undefined);
    if (message !== undefined) visibleFieldErrors[key] = message;
  }

  const nextDtParams =
    isRegularScheduleVisible &&
    form.repeatType !== null &&
    form.dayOfWeek !== null &&
    (!isMonthly || form.weekOfMonth !== null)
      ? { repeatType: form.repeatType, dayOfWeek: form.dayOfWeek, weekOfMonth: isMonthly ? form.weekOfMonth : null }
      : null;
  const nextDts = useRegularScheduleNextDts(nextDtParams);
  const isScheduleComplete =
    nextDtParams !== null && form.startTm !== null && form.endTm !== null && formFieldErrors.regularSchedule === undefined;
  const nextDtLabel =
    isScheduleComplete && nextDts.data
      ? `${CLUB_REGISTER_TEXT.NEXT_DT_LABEL} ${nextDts.data.nextDtList.map(formatNextDt).join(' · ')}`
      : null;

  const isUnknownResult = unknownResultClubReq !== null;
  const isSubmitting = registerMutation.isPending || registerMutation.isSuccess;
  const isInputDisabled = isSubmitting || isUnknownResult;
  const submitReason = isUnknownResult
    ? null
    : (FIELD_ERROR_KEY_ORDER.map((key) => formFieldErrors[key]).find((message) => message !== undefined) ?? null);

  const hasImageChanged = CLUB_IMAGE_FIELD_KEY_LIST.some(
    (fieldKey) => imageFields[fieldKey].value.defaultImageId !== initialDefaultImageId
  );
  // chatEnabled 는 null(손대지 않음)과 같은 값의 boolean 을 구별해 두므로 화면에 보이는 값끼리 비교한다
  const initialChatEnabled =
    INITIAL_CLUB_REGISTER_FORM.chatEnabled ?? INITIAL_CLUB_REGISTER_FORM.visibility === 'PUBLIC';
  const hasUnsavedInput =
    hasImageChanged ||
    chatEnabled !== initialChatEnabled ||
    (Object.keys(INITIAL_CLUB_REGISTER_FORM) as (keyof ClubRegisterFormState)[]).some(
      (key) => key !== 'chatEnabled' && form[key] !== INITIAL_CLUB_REGISTER_FORM[key]
    );

  const { disableLeaveWarning } = useLeaveWarning(hasUnsavedInput);

  const hideUnknownResultToast = () => {
    if (unknownResultToastIdRef.current === null) return;
    hideToast(unknownResultToastIdRef.current);
    unknownResultToastIdRef.current = null;
  };

  const replaceImageField = (fieldKey: ClubImageFieldKey, next: ClubImageFieldValue) => {
    const previousUri = imageFields[fieldKey].previewUri;
    setImageFields((current) => ({ ...current, [fieldKey]: next }));
    if (isBlobUri(previousUri) && previousUri !== next.previewUri) URL.revokeObjectURL(previousUri);
  };

  // 서버가 올린 파일을 쓸 수 없다고 하면(200002) 파일 칸을 그 칸에서 마지막으로 고른 기본 이미지로 되돌린다
  const revertUploadedImageFields = () => {
    for (const fieldKey of CLUB_IMAGE_FIELD_KEY_LIST) {
      const field = imageFields[fieldKey];
      if (field.value.fileId !== null) replaceImageField(fieldKey, toDefaultImageFieldValue(fieldKey, field.lastDefaultImageId));
    }
    setImageErrorMessage(CLUB_REGISTER_TEXT.IMAGE_UPLOAD_FAILED);
  };

  const handleRegisterError = (error: unknown, body: ClubRegisterRequest) => {
    if (isUnknownResultError(error)) {
      setUnknownResultClubReq(body);
      hideUnknownResultToast();
      unknownResultToastIdRef.current = showToast({ variant: 'unknownResult', onRetry: () => submitClub(body) });
      return;
    }
    // 봉투를 받았으면 서버가 판정을 끝낸 것이라 입력을 풀고 같은 번호로 다시 낼 수 있다
    setUnknownResultClubReq(null);
    hideUnknownResultToast();
    const code = getErrorCode(error);
    if (code === CLUB_ERROR_CODE.PARTICIPATING_CLUB_COUNT_EXCEEDED && maxParticipatingClubCount !== null) {
      showToast({ message: CLUB_REGISTER_TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED(maxParticipatingClubCount) });
      return;
    }
    if (code === CLUB_ERROR_CODE.CLUB_IMAGE_FILE_INVALID) return revertUploadedImageFields();
    const fieldMessages = getClubFieldErrorMessages(error);
    if (Object.keys(fieldMessages).length > 0) return setServerFieldErrors(fieldMessages);
    showToast({ message: CLUB_REGISTER_TEXT.REGISTER_FAILED });
  };

  const submitClub = (body: ClubRegisterRequest) => {
    registerMutation.mutate(body, {
      onSuccess: ({ clubId }) => {
        disableLeaveWarning();
        hideUnknownResultToast();
        // 한 번 모임은 첫 회차를 저장한 뒤에 공유 팝업을 연다. 여기서 신호를 남기면 회차 전에 모임 홈으로 갔을 때 팝업이 뜬다
        if (body.clubType === 'ONE_TIME') return router.push(ROUTES.MEETING_REGISTER(clubId));
        saveInviteShareClubId(clubId);
        router.push(ROUTES.CLUB_HOME(clubId));
      },
      onError: (error) => handleRegisterError(error, body),
    });
  };

  const handleSubmit = () => {
    if (isSubmitting || maxParticipatingClubCount === null) return;
    if (unknownResultClubReq !== null) return submitClub(unknownResultClubReq);
    if (!parsed.success || !isFormValid) return;
    submitClub({ clubRegisterReqId, clubType: form.clubType, ...parsed.data });
  };

  const handleFormChange = (patch: Partial<ClubRegisterFormState>) => {
    setForm((current) => {
      const next = { ...current, ...patch };
      if (patch.sidoName !== undefined && patch.sidoName !== current.sidoName) next.sigunguName = null;
      return next;
    });
    const clearedKeyList = (Object.keys(patch) as (keyof ClubRegisterFormState)[]).flatMap(
      (key) => FORM_KEY_TO_FIELD_ERROR_KEY_LIST[key] ?? []
    );
    if (clearedKeyList.some((key) => serverFieldErrors[key] !== undefined)) {
      setServerFieldErrors((current) => {
        const next = { ...current };
        for (const key of clearedKeyList) delete next[key];
        return next;
      });
    }
  };

  const handleFieldTouch = (fieldKey: ClubFieldErrorKey) =>
    setTouched((current) => (current[fieldKey] ? current : { ...current, [fieldKey]: true }));

  const handleDefaultImageSave = (defaultImageId: number) => {
    if (openedImageField === null) return;
    replaceImageField(openedImageField, toDefaultImageFieldValue(openedImageField, defaultImageId));
    setImageErrorMessage(null);
    setOpenedImageField(null);
  };

  const handleUploadFail = () => {
    setImageErrorMessage(CLUB_REGISTER_TEXT.IMAGE_UPLOAD_FAILED);
    setOpenedImageField(null);
  };

  const handleUploadSave = (file: Blob, filename: string) => {
    const fieldKey = openedImageField;
    if (fieldKey === null) return;
    uploadMutation.mutate(
      { file, filename, filePurpose: CLUB_IMAGE_FIELD_RULE[fieldKey].filePurpose },
      {
        onSuccess: (fileId) => {
          const previewUri = URL.createObjectURL(file);
          createdPreviewUriListRef.current.push(previewUri);
          replaceImageField(fieldKey, {
            value: { defaultImageId: null, fileId },
            previewUri,
            lastDefaultImageId: imageFields[fieldKey].lastDefaultImageId,
          });
          setImageErrorMessage(null);
          setOpenedImageField(null);
        },
        onError: handleUploadFail,
      }
    );
  };

  if (maxParticipatingClubCount === null) return null;

  return (
    <>
      <ClubRegisterView
        form={form}
        joinApprovalEnabled={joinApprovalEnabled}
        chatEnabled={chatEnabled}
        fieldErrors={visibleFieldErrors}
        regionList={regionList}
        sigunguNameList={sigunguNameList}
        nextDtLabel={nextDtLabel}
        imageFields={imageFields}
        imageErrorMessage={imageErrorMessage}
        isInputDisabled={isInputDisabled}
        isSubmittable={!isSubmitting && (isUnknownResult || isFormValid)}
        isSubmitting={isSubmitting}
        submitReason={submitReason}
        onFormChange={handleFormChange}
        onFieldTouch={handleFieldTouch}
        onImageChangeClick={setOpenedImageField}
        onSubmit={handleSubmit}
      />
      {openedImageField !== null && (
        <ClubImageDialog
          key={openedImageField}
          fieldKey={openedImageField}
          fieldValue={imageFields[openedImageField]}
          clubName={form.clubName}
          isUploading={uploadMutation.isPending}
          onDefaultImageSave={handleDefaultImageSave}
          onUploadSave={handleUploadSave}
          onUploadFail={handleUploadFail}
          onClose={() => setOpenedImageField(null)}
        />
      )}
    </>
  );
}
