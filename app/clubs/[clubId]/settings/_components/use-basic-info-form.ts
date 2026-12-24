import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type MouseEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { clubSettingQueryOptions, useUpdateBasicInfo } from '@/hooks/queries/club/use-club-setting-queries';
import { useRegions } from '@/hooks/queries/club/use-club-queries';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { useSingleRequest } from '@/hooks/use-single-request';
import {
  CLUB_FIELD_ERROR_MESSAGE,
  getBasicInfoSchema,
  getClubFieldErrorMessages,
  getMaxMemberCountBelowOccupiedCountMessage,
  isMaxMemberCountBelowOccupiedCountError,
  type BasicInfoUpdateRequest,
  type ClubFieldErrorKey,
  type ClubFieldErrorMessages,
  type ClubSettingResponse,
  type ClubType,
  type ClubVisibility,
} from '@/services/club';

import { CLUB_SETTING_TEXT } from '../constants';
import type { BasicInfoFormState, RequestErrorHandler } from '../types';

interface UseBasicInfoFormParams {
  clubId: number;
  clubType: ClubType;
  setting: ClubSettingResponse | undefined;
  isClubClosed: boolean;
  // null 은 다시 받지 못한 것이고, 이유는 이미 화면에 보였다
  getLatestSetting: () => Promise<ClubSettingResponse | null>;
  onRequestError: RequestErrorHandler;
  focusFallback: () => void;
}

const REGION_FIELD_ERROR_KEY_LIST = ['sidoName', 'sigunguName'] as const;

const FORM_KEY_TO_FIELD_ERROR_KEY_LIST: Readonly<Record<keyof BasicInfoFormState, readonly ClubFieldErrorKey[]>> = {
  clubName: ['clubName'],
  introduction: ['introduction'],
  meetingMethod: REGION_FIELD_ERROR_KEY_LIST,
  sidoName: REGION_FIELD_ERROR_KEY_LIST,
  sigunguName: REGION_FIELD_ERROR_KEY_LIST,
  maxMemberCount: ['maxMemberCount'],
};

const toBasicInfoForm = (basicInfo: BasicInfoUpdateRequest): BasicInfoFormState => ({
  clubName: basicInfo.clubName,
  introduction: basicInfo.introduction ?? '',
  meetingMethod: basicInfo.meetingMethod,
  sidoName: basicInfo.sidoName,
  sigunguName: basicInfo.sigunguName,
  maxMemberCount: String(basicInfo.maxMemberCount),
});

const hasFieldError = (fieldErrors: ClubFieldErrorMessages): boolean => Object.keys(fieldErrors).length > 0;

export const useBasicInfoForm = ({
  clubId,
  clubType,
  setting,
  isClubClosed,
  getLatestSetting,
  onRequestError,
  focusFallback,
}: UseBasicInfoFormParams) => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { data: regionList = [] } = useRegions();
  const updateMutation = useUpdateBasicInfo(clubId);
  const saveRequest = useSingleRequest();
  // 저장 앞에 설정을 다시 받는 동안도 저장 중으로 본다
  const [isSaving, setIsSaving] = useState(false);
  const rememberSaveButton = useReturnFocus(isSaving, focusFallback);
  // 고친 칸만 담는다. 다른 묶음을 저장해 설정을 다시 받아도 고치던 칸은 남고 나머지 칸은 새 값을 따른다
  const [editedForm, setEditedForm] = useState<Partial<BasicInfoFormState>>({});
  const [fieldErrors, setFieldErrors] = useState<ClubFieldErrorMessages>({});
  const [isSaveRequired, setIsSaveRequired] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const isFieldErrorFocusNeededRef = useRef(false);

  // 저장하는 동안 비활성이던 칸은 초점을 받지 못하므로 오류가 그려지고 칸이 풀린 뒤에 옮긴다
  useEffect(() => {
    if (!isFieldErrorFocusNeededRef.current || isSaving) return;
    isFieldErrorFocusNeededRef.current = false;
    const firstInvalidField = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    firstInvalidField?.scrollIntoView({ block: 'center' });
    firstInvalidField?.focus({ preventScroll: true });
  }, [fieldErrors, isSaving]);

  const savedForm = setting === undefined ? null : toBasicInfoForm(setting);
  const form = savedForm === null || isClubClosed ? savedForm : { ...savedForm, ...editedForm };
  const getSigunguNameList = (sidoName: string | null | undefined): readonly string[] =>
    regionList.find((region) => region.sidoName === sidoName)?.sigunguNameList ?? [];

  const showFieldErrors = (nextFieldErrors: ClubFieldErrorMessages) => {
    isFieldErrorFocusNeededRef.current = true;
    setFieldErrors(nextFieldErrors);
  };

  const clearErrors = () => {
    setFieldErrors({});
    setIsSaveRequired(false);
  };

  const validate = (
    target: BasicInfoFormState,
    visibility: ClubVisibility
  ): { body: BasicInfoUpdateRequest | null; errors: ClubFieldErrorMessages } => {
    const isRegionVisible = target.meetingMethod !== 'ONLINE';
    const parsed = getBasicInfoSchema(visibility).safeParse({
      ...target,
      sidoName: isRegionVisible ? target.sidoName : null,
      sigunguName: isRegionVisible ? target.sigunguName : null,
      maxMemberCount: target.maxMemberCount.trim() === '' ? Number.NaN : Number(target.maxMemberCount),
    });
    const errors: ClubFieldErrorMessages = parsed.success ? {} : getClubFieldErrorMessages(parsed.error);
    // 시·군·구가 있어야 하는지는 고른 시·도의 목록에 달려 있어 스키마 밖에서 본다
    const isSigunguRequired = target.sidoName !== null && getSigunguNameList(target.sidoName).length > 0;
    if (isRegionVisible && isSigunguRequired && target.sigunguName === null) {
      errors.sigunguName = CLUB_FIELD_ERROR_MESSAGE.sigunguName;
    }
    return { body: parsed.success ? parsed.data : null, errors };
  };

  const handleFormChange = (patch: Partial<BasicInfoFormState>) => {
    const isSidoChanged = patch.sidoName !== undefined && patch.sidoName !== form?.sidoName;
    setEditedForm((current) => ({ ...current, ...patch, ...(isSidoChanged && { sigunguName: null }) }));
    const clearedKeyList = (Object.keys(patch) as (keyof BasicInfoFormState)[]).flatMap(
      (key) => FORM_KEY_TO_FIELD_ERROR_KEY_LIST[key]
    );
    if (clearedKeyList.every((key) => fieldErrors[key] === undefined)) return;
    setFieldErrors((current) => {
      const next = { ...current };
      for (const key of clearedKeyList) delete next[key];
      return next;
    });
  };

  const validateSave = (target: ClubSettingResponse) => {
    const targetForm = { ...toBasicInfoForm(target), ...editedForm };
    const { body, errors } = validate(targetForm, target.visibility);
    const belowOccupiedCountMessage =
      errors.maxMemberCount === undefined
        ? getMaxMemberCountBelowOccupiedCountMessage(Number(targetForm.maxMemberCount), {
            clubType,
            occupiedCount: target.occupiedCount,
          })
        : null;
    // 저장된 정원이 이미 하한보다 작을 수 있다. 정원을 그대로 두면 다른 값을 저장할 수 있어야 한다
    const isMaxMemberCountChanged = Number(targetForm.maxMemberCount) !== target.maxMemberCount;
    if (belowOccupiedCountMessage !== null && isMaxMemberCountChanged) errors.maxMemberCount = belowOccupiedCountMessage;
    return { body: hasFieldError(errors) ? null : body, errors, isBelowOccupiedCount: belowOccupiedCountMessage !== null };
  };

  const handleSaveError = (error: unknown): boolean => {
    if (isMaxMemberCountBelowOccupiedCountError(error)) {
      // 훅이 설정을 다시 받은 뒤라 캐시에 새 정원과 새 하한이 있다. 고치지 않은 정원 칸은 새 정원을 따르므로 칸에 보이는 값으로 본다
      const latestSetting = queryClient.getQueryData(clubSettingQueryOptions(clubId).queryKey);
      const message = latestSetting && validateSave(latestSetting).errors.maxMemberCount;
      if (message === undefined) return false;
      showFieldErrors({ maxMemberCount: message });
      return true;
    }
    const serverFieldErrors = getClubFieldErrorMessages(error);
    if (!hasFieldError(serverFieldErrors)) return false;
    showFieldErrors(serverFieldErrors);
    return true;
  };

  const finishSave = () => {
    saveRequest.finish();
    setIsSaving(false);
  };

  const handleSave = async (event: MouseEvent<HTMLButtonElement>) => {
    if (setting === undefined) return;
    let validated = validateSave(setting);
    if (validated.body === null && !validated.isBelowOccupiedCount) return showFieldErrors(validated.errors);
    if (!saveRequest.start()) return;
    rememberSaveButton(event);
    setIsSaving(true);
    // 화면을 연 뒤 하한도 저장된 정원도 바뀔 수 있으므로, 정원이 하한보다 작을 때만 다시 받아 새 값으로 본다
    if (validated.isBelowOccupiedCount) {
      const latestSetting = await getLatestSetting();
      if (latestSetting === null) return finishSave();
      validated = validateSave(latestSetting);
    }
    const { body, errors } = validated;
    if (body === null) {
      finishSave();
      return showFieldErrors(errors);
    }
    updateMutation.mutate(body, {
      onSuccess: () => {
        clearErrors();
        setEditedForm({});
        showToast({ message: CLUB_SETTING_TEXT.SAVED });
      },
      onError: (error) => onRequestError(error, handleSaveError),
      onSettled: finishSave,
    });
  };

  // 서버는 저장된 소개와 지역으로 판정한다. 맞는 값을 적어 두고 저장하지 않은 칸에는 칸 오류 대신 먼저 저장하라고 알린다
  const showPublicRejected = (error: unknown): boolean => {
    const rejected = getClubFieldErrorMessages(error);
    const isIntroductionRejected = rejected.introduction !== undefined;
    const isRegionRejected = REGION_FIELD_ERROR_KEY_LIST.some((key) => rejected[key] !== undefined);
    if (form === null || (!isIntroductionRejected && !isRegionRejected)) return false;
    const { errors } = validate(form, 'PUBLIC');
    const publicFieldErrors: ClubFieldErrorMessages = {};
    if (isIntroductionRejected && errors.introduction !== undefined) {
      publicFieldErrors.introduction = errors.introduction;
    }
    const regionErrorKey = REGION_FIELD_ERROR_KEY_LIST.find((key) => errors[key] !== undefined);
    if (isRegionRejected && regionErrorKey !== undefined) {
      publicFieldErrors[regionErrorKey] = errors[regionErrorKey];
    }
    setIsSaveRequired(
      (isIntroductionRejected && errors.introduction === undefined) ||
        (isRegionRejected && regionErrorKey === undefined)
    );
    if (hasFieldError(publicFieldErrors)) showFieldErrors(publicFieldErrors);
    else setFieldErrors({});
    return true;
  };

  return {
    formRef,
    form,
    fieldErrors: isClubClosed ? {} : fieldErrors,
    isSaveRequired: isSaveRequired && !isClubClosed,
    regionList,
    sigunguNameList: getSigunguNameList(form?.sidoName),
    isSaving,
    clearErrors,
    showPublicRejected,
    handleFormChange,
    handleSave,
  };
};
