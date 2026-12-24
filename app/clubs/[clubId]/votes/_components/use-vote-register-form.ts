import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { ROUTES } from '@/constants/routes';
import { useRegisterVote } from '@/hooks/queries/vote/use-vote-queries';
import { focusFirst, useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { useLeaveWarning } from '@/hooks/use-leave-warning';
import { useSingleRequest } from '@/hooks/use-single-request';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import { isBadRequestError, isUnknownResultError } from '@/services/club';
import {
  getVoteDeadlineErrorMessage,
  getVoteErrorMessage,
  isVoteRegisterRejectedError,
  voteSchema,
  type VoteRegisterRequest,
} from '@/services/vote';
import { getKstNow } from '@/shared/lib/kst-dtm';

import { VOTE_REGISTER_ID, VOTE_REGISTER_DIALOG_TEXT } from '../constants';
import type { UseVoteRegisterFormParams, VoteRegisterFormState } from '../types';
import { useVoteCandidateField } from './use-vote-candidate-field';
import { useVotesErrorToast } from './use-votes-error-toast';
import {
  getInitialVoteRegisterFormState,
  isVoteRegisterFormChanged,
  toVoteFormValues,
} from './vote-register-form-state';

const getElementList = (idList: readonly string[]) => idList.map((id) => document.getElementById(id));

export const useVoteRegisterForm = ({ clubId, onClose }: UseVoteRegisterFormParams) => {
  const router = useRouter();
  const { showToast } = useToast();
  const showVotesErrorToast = useVotesErrorToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const registerMutation = useRegisterVote(clubId);
  const singleRequest = useSingleRequest();
  // 고쳐서 다시 내도 투표가 둘 열리지 않게, 팝업을 닫을 때까지 같은 번호를 쓴다
  const [voteRegisterReqId] = useState(() => crypto.randomUUID());
  const [initialForm] = useState(getInitialVoteRegisterFormState);
  const [form, setForm] = useState(initialForm);
  const [unknownResultBody, setUnknownResultBody] = useState<VoteRegisterRequest | null>(null);
  const [isCancelAlertOpen, setIsCancelAlertOpen] = useState(false);
  const focusTargetIdListRef = useRef<readonly string[]>([]);
  const requestFocusAfterRender = useFocusAfterRender(() => getElementList(focusTargetIdListRef.current));

  const requestFocus = (idList: readonly string[]) => {
    focusTargetIdListRef.current = idList;
    requestFocusAfterRender();
  };

  const now = getKstNow();
  const values = toVoteFormValues(form);
  const isChanged = isVoteRegisterFormChanged(form, initialForm);
  // 성공한 뒤에도 상세가 열릴 때까지 팝업이 보인다
  const isSubmitting = registerMutation.isPending || registerMutation.isSuccess;
  const hasUnknownResult = unknownResultBody !== null;
  const { disableLeaveWarning } = useLeaveWarning(isChanged);

  const handleFormChange = (patch: Partial<VoteRegisterFormState>) =>
    setForm((current) => ({ ...current, ...patch }));

  const { candidateFieldProps, isBookSearchDialogOpen, bookSearchDialogProps } = useVoteCandidateField({
    form,
    onFormChange: handleFormChange,
    requestFocus,
  });

  const requestSubmitFocus = () =>
    requestFocus([VOTE_REGISTER_ID.SUBMIT, VOTE_REGISTER_ID.DEADLINE_DT, VOTE_REGISTER_ID.CANCEL]);

  const submit = (body: VoteRegisterRequest) => {
    if (!singleRequest.start()) return;
    hideUnknownResultToast();
    registerMutation.mutate(body, {
      onSuccess: ({ voteId }) => {
        disableLeaveWarning();
        showToast({ message: VOTE_REGISTER_DIALOG_TEXT.REGISTERED });
        router.push(ROUTES.VOTE(clubId, voteId));
      },
      onError: (error) => {
        requestSubmitFocus();
        if (isUnknownResultError(error)) {
          setUnknownResultBody(body);
          showUnknownResultToast(() => submit(body));
          return;
        }
        if (isVoteRegisterRejectedError(error)) setUnknownResultBody(null);
        // 팝업을 오래 열어 마감이 범위를 벗어난 것이면 마감 칸의 문구가 이유를 보인다
        if (isBadRequestError(error) && getVoteDeadlineErrorMessage(body.voteDeadlineDtm, getKstNow()) !== null) return;
        showVotesErrorToast(error, getVoteErrorMessage(error, body.voteType));
      },
      onSettled: singleRequest.finish,
    });
  };

  const handleSubmit = () => {
    if (isSubmitting) return;
    if (unknownResultBody !== null) return submit(unknownResultBody);
    const parsed = voteSchema.safeParse(values);
    if (parsed.success) return submit({ voteRegisterReqId, ...parsed.data });
    // 마지막으로 그린 뒤 시간이 지나 마감이 범위를 벗어났다. 값은 그대로 두고 다시 그려 문구를 보인다
    setForm({ ...form });
    requestSubmitFocus();
  };

  const requestClose = () => {
    if (isSubmitting) return;
    if (!isChanged) return onClose();
    setIsCancelAlertOpen(true);
  };

  return {
    formProps: {
      form,
      candidateFieldProps,
      today: now.slice(0, 10),
      deadlineErrorMessage: hasUnknownResult ? null : getVoteDeadlineErrorMessage(values.voteDeadlineDtm, now),
      isInputDisabled: isSubmitting || hasUnknownResult,
      onFormChange: handleFormChange,
    },
    isSubmittable: hasUnknownResult || voteSchema.safeParse(values).success,
    isSubmitting,
    hasUnknownResult,
    isBookSearchDialogOpen,
    bookSearchDialogProps,
    cancelAlertProps: {
      isOpen: isCancelAlertOpen,
      onClose: () => setIsCancelAlertOpen(false),
      onConfirm: onClose,
      onFocusReturn: () => focusFirst(getElementList([VOTE_REGISTER_ID.CANCEL])),
    },
    onSubmit: handleSubmit,
    onCloseRequest: requestClose,
  };
};
