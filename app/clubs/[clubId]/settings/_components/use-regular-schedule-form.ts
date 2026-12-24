import { useState, type MouseEvent } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { useRegularScheduleNextDtText, type RegularScheduleFormState } from '@/features/club';
import { useUpdateRegularSchedule } from '@/hooks/queries/club/use-club-setting-queries';
import { useReturnFocus } from '@/hooks/use-return-focus';
import { useSingleRequest } from '@/hooks/use-single-request';
import {
  getClubFieldErrorMessages,
  regularScheduleUpdateSchema,
  type RegularScheduleSettingResponse,
} from '@/services/club';

import { CLUB_SETTING_TEXT } from '../constants';
import type { RequestErrorHandler } from '../types';

interface UseRegularScheduleFormParams {
  clubId: number;
  regularSchedule: RegularScheduleSettingResponse | null;
  onRequestError: RequestErrorHandler;
  focusFallback: () => void;
}

const TM_LENGTH = 'HH:mm'.length;

// 서버는 시각을 HH:mm:ss 로 주는데 선택지와 저장 본문은 HH:mm 이다
const toRegularScheduleForm = (regularSchedule: RegularScheduleSettingResponse | null): RegularScheduleFormState => ({
  repeatType: regularSchedule?.repeatType ?? null,
  dayOfWeek: regularSchedule?.dayOfWeek ?? null,
  weekOfMonth: regularSchedule?.weekOfMonth ?? null,
  startTm: regularSchedule?.startTm.slice(0, TM_LENGTH) ?? null,
  endTm: regularSchedule?.endTm.slice(0, TM_LENGTH) ?? null,
  defaultPlace: regularSchedule?.defaultPlace ?? '',
});

export const useRegularScheduleForm = ({
  clubId,
  regularSchedule,
  onRequestError,
  focusFallback,
}: UseRegularScheduleFormParams) => {
  const { showToast } = useToast();
  const updateMutation = useUpdateRegularSchedule(clubId);
  const saveRequest = useSingleRequest();
  // 저장에 성공하면 줄이 돌아오고 초점은 그 줄의 [바꾸기] 로 간다
  const rememberSaveButton = useReturnFocus(updateMutation.isPending, focusFallback);
  const [form, setForm] = useState<RegularScheduleFormState | null>(null);
  const [isTouched, setIsTouched] = useState(false);
  const [serverErrorMessage, setServerErrorMessage] = useState<string | undefined>(undefined);

  const isMonthly = form?.repeatType === 'MONTHLY_NTH_WEEKDAY';
  const parsed = regularScheduleUpdateSchema.safeParse({
    regularSchedule: form && { ...form, weekOfMonth: isMonthly ? form.weekOfMonth : null },
  });
  const formErrorMessage = parsed.success ? undefined : getClubFieldErrorMessages(parsed.error).regularSchedule;
  const nextDtText = useRegularScheduleNextDtText(form, formErrorMessage !== undefined, regularSchedule);

  const resetErrors = () => {
    setIsTouched(false);
    setServerErrorMessage(undefined);
  };

  const closeForm = () => {
    setForm(null);
    resetErrors();
  };

  const handleSaveError = (error: unknown): boolean => {
    const message = getClubFieldErrorMessages(error).regularSchedule;
    setServerErrorMessage(message);
    return message !== undefined;
  };

  return {
    form,
    errorMessage: serverErrorMessage ?? (isTouched ? formErrorMessage : undefined),
    nextDtText,
    isSaving: updateMutation.isPending,
    openForm: () => {
      resetErrors();
      setForm(toRegularScheduleForm(regularSchedule));
    },
    closeForm,
    handleFormChange: (patch: Partial<RegularScheduleFormState>) => {
      setForm((current) => current && { ...current, ...patch });
      setServerErrorMessage(undefined);
    },
    handleFormTouch: () => setIsTouched(true),
    handleSave: (event: MouseEvent<HTMLButtonElement>) => {
      if (!parsed.success) return setIsTouched(true);
      if (!saveRequest.start()) return;
      rememberSaveButton(event);
      updateMutation.mutate(parsed.data.regularSchedule, {
        onSuccess: () => {
          closeForm();
          showToast({ message: CLUB_SETTING_TEXT.SAVED });
        },
        onError: (error) => onRequestError(error, handleSaveError),
        onSettled: saveRequest.finish,
      });
    },
  };
};
