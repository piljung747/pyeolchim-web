import { useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { COMMON_MESSAGE } from '@/constants/messages';
import { useMyAccount } from '@/hooks/queries/account/use-account-queries';
import { useRegisterInquiry } from '@/hooks/queries/inquiry/use-inquiry-queries';
import { useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { useSingleRequest } from '@/hooks/use-single-request';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import { isUnauthorizedError, isUnknownResultError } from '@/services/auth';
import {
  getInquiryFieldErrorMessages,
  isInquiryRegisterRejectedError,
  type InquiryRegisterRequest,
} from '@/services/inquiry';
import { isBlankText } from '@/shared/lib/blank-text';

import { INQUIRIES_TEXT, INQUIRIES_ID } from '../constants';
import type { InquiryFormProps, InquiryFormState } from '../types';

const getInitialFormState = (): InquiryFormState => ({
  inquiryRegisterReqId: crypto.randomUUID(),
  inquiryType: null,
  inquiryText: '',
  replyEmail: null,
  isResultUnknown: false,
  fieldErrorMessages: {},
});

export const useInquiryForm = () => {
  const { showToast } = useToast();
  // 결과를 모르는 동안 상자가 모두 잠겨 [다시 확인] 이 사라지면 풀 길이 없다
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast({ isKept: true });
  const account = useMyAccount();
  const registerMutation = useRegisterInquiry();
  const singleRequest = useSingleRequest();
  const [form, setForm] = useState<InquiryFormState | null>(null);
  const focusIdListRef = useRef<readonly string[]>([]);
  const requestFocusAfterRender = useFocusAfterRender(() =>
    focusIdListRef.current.map((id) => document.getElementById(id))
  );
  useLeaveWarning(form !== null && !isBlankText(form.inquiryText), { isLinkIncluded: true });

  const patchForm = (patch: Partial<InquiryFormState>) =>
    setForm((current) => (current === null ? null : { ...current, ...patch }));

  // 화면에서 바로 읽으면 가입 이메일을 다시 받을 때마다 칸이 바뀌므로 비어 있을 때 한 번만 옮겨 담는다
  if (form !== null && form.replyEmail === null && account.data !== undefined) {
    patchForm({ replyEmail: account.data.email });
  }

  const requestFocus = (idList: readonly string[]) => {
    focusIdListRef.current = idList;
    requestFocusAfterRender();
  };

  const openForm = () => {
    if (form === null) return setForm(getInitialFormState());
    document.getElementById(INQUIRIES_ID.FORM_TYPE)?.focus();
  };

  const closeForm = (idList: readonly string[]) => {
    setForm(null);
    requestFocus(idList);
  };

  const submitInquiry = (body: InquiryRegisterRequest, { isRetry }: { isRetry: boolean }) => {
    if (!singleRequest.start()) return;
    hideUnknownResultToast();
    registerMutation.mutate(body, {
      onSuccess: ({ inquiryId }) => {
        showToast({ message: INQUIRIES_TEXT.REGISTERED });
        closeForm([INQUIRIES_ID.TOGGLE(inquiryId), INQUIRIES_ID.REGISTER]);
      },
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        // 다시 확인한 요청의 5xx 봉투는 앞의 요청이 저장됐는지 말하지 않는다
        if (isUnknownResultError(error) || (isRetry && !isInquiryRegisterRejectedError(error))) {
          patchForm({ isResultUnknown: true });
          showUnknownResultToast(() => submitInquiry(body, { isRetry: true }));
          return;
        }
        const fieldErrorMessages = getInquiryFieldErrorMessages(error);
        patchForm({ isResultUnknown: false, fieldErrorMessages });
        requestFocus([INQUIRIES_ID.FORM_SUBMIT]);
        if (Object.keys(fieldErrorMessages).length === 0) showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
      onSettled: singleRequest.finish,
    });
  };

  const isSubmitting = registerMutation.isPending;

  const formProps: InquiryFormProps | null = form && {
    values: {
      inquiryType: form.inquiryType,
      inquiryText: form.inquiryText,
      replyEmail: form.replyEmail ?? '',
    },
    fieldErrorMessages: form.fieldErrorMessages,
    isReplyEmailPending: form.replyEmail === null && !account.isFetched,
    isInputDisabled: isSubmitting || form.isResultUnknown,
    isSubmitting,
    onValuesChange: (patch) => patchForm({ ...patch, fieldErrorMessages: {} }),
    onSubmit: (body) =>
      submitInquiry({ inquiryRegisterReqId: form.inquiryRegisterReqId, ...body }, { isRetry: false }),
    onCancel: () => closeForm([INQUIRIES_ID.REGISTER]),
  };

  return { formProps, openForm };
};
