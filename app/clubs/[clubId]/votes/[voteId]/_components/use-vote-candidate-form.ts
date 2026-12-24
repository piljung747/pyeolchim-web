import { useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { useRegisterVoteCandidate } from '@/hooks/queries/vote/use-vote-queries';
import { useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { useSingleRequest } from '@/hooks/use-single-request';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import { isForbiddenError, isUnknownResultError } from '@/services/club';
import {
  findMyVoteCandidate,
  isSameVoteCandidate,
  isVoteCandidateAlreadyExistsError,
  isVoteCandidateCountExceededError,
  isVoteClosedError,
  isVoteRegisterRejectedError,
  toBookVoteCandidate,
  toTextVoteCandidate,
  voteCandidateSchema,
  type VoteCandidateRegisterRequest,
} from '@/services/vote';

import { VOTE_CANDIDATE_REGISTER_DIALOG_TEXT, VOTE_ID } from '../constants';
import type { UseVoteCandidateFormParams, VoteCandidateFormState } from '../types';
import { useRefetchVoteOnFailed } from './use-refetch-vote-on-failed';
import { isVoteInaccessibleError, useVoteErrorToast } from './use-vote-error-toast';

const INITIAL_FORM: VoteCandidateFormState = { book: null, candidateText: '', recommendReason: '' };

const isRegisterBlockedError = (error: unknown): boolean =>
  isVoteClosedError(error) || isVoteCandidateCountExceededError(error) || isForbiddenError(error);

export const useVoteCandidateForm = ({
  clubId,
  vote: { voteId, voteType, candidateList },
  refetchVote,
  onClose,
  onRejected,
}: UseVoteCandidateFormParams) => {
  const { showToast } = useToast();
  const showVoteErrorToast = useVoteErrorToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const registerMutation = useRegisterVoteCandidate(clubId, voteId);
  const { isRefetchingVote, refetchVoteOnFailed } = useRefetchVoteOnFailed(refetchVote);
  const singleRequest = useSingleRequest();
  const requestFocusAfterRender = useFocusAfterRender(() =>
    [VOTE_ID.FORM_SUBMIT, VOTE_ID.FORM_RECOMMEND_REASON].map((id) => document.getElementById(id))
  );
  const [form, setForm] = useState(INITIAL_FORM);
  const [isUnknownResult, setIsUnknownResult] = useState(false);
  // 저장됐는지 모르는 채 실패한 후보다. 나중에 이미 있다고 거부돼도 이 후보일 때만 내가 방금 올린 것으로 본다
  const [unconfirmedBody, setUnconfirmedBody] = useState<VoteCandidateRegisterRequest | null>(null);

  const { book, candidateText, recommendReason } = form;
  const candidate = book === null ? toTextVoteCandidate(candidateText) : toBookVoteCandidate(book);
  const parsed = voteCandidateSchema.safeParse({ ...candidate, recommendReason });
  const isSubmitting = registerMutation.isPending || isRefetchingVote;
  const isInputDisabled = isSubmitting || isUnknownResult;
  // 올린 후보는 요청이 끝나기 직전에 다시 받은 목록에 먼저 보이므로 그동안은 견주지 않는다
  const isAlreadyExists =
    !isInputDisabled && candidateList.some((voteCandidate) => isSameVoteCandidate(voteCandidate, candidate));

  const completeRegister = () => {
    showToast({ message: VOTE_CANDIDATE_REGISTER_DIALOG_TEXT.REGISTERED });
    onClose();
  };

  const refetchVoteOnUnknownResult = (body: VoteCandidateRegisterRequest) => {
    if (!singleRequest.start()) return;
    hideUnknownResultToast();
    void refetchVoteOnFailed(({ data, error }) => {
      singleRequest.finish();
      // 토스트의 [다시 확인] 으로 시작하면 되돌릴 누른 버튼이 없다
      requestFocusAfterRender();
      if (error !== null) {
        if (!isVoteInaccessibleError(error)) showUnknownResultToast(() => refetchVoteOnUnknownResult(body));
        return;
      }
      setIsUnknownResult(false);
      if (data !== undefined && findMyVoteCandidate(data, body) !== undefined) completeRegister();
    });
  };

  const refetchVoteOnAlreadyExists = (body: VoteCandidateRegisterRequest, registerError: unknown) => {
    void refetchVoteOnFailed(({ data, error }) => {
      const isUnconfirmed = unconfirmedBody !== null && isSameVoteCandidate(unconfirmedBody, body);
      if (isUnconfirmed && data !== undefined && findMyVoteCandidate(data, body) !== undefined) {
        return completeRegister();
      }
      // 다시 받은 목록에 그 후보가 있으면 칸 아래의 문구가 이유를 보인다
      const isReasonVisible =
        error === null && data?.candidateList.some((voteCandidate) => isSameVoteCandidate(voteCandidate, body));
      if (!isReasonVisible) showVoteErrorToast(registerError, voteType);
    });
  };

  const handleSubmit = () => {
    if (isUnknownResult && unconfirmedBody !== null) return refetchVoteOnUnknownResult(unconfirmedBody);
    if (!parsed.success || isAlreadyExists || !singleRequest.start()) return;
    const body = parsed.data;
    registerMutation.mutate(body, {
      onSuccess: completeRegister,
      onError: (error) => {
        if (!isVoteRegisterRejectedError(error)) setUnconfirmedBody(body);
        if (isUnknownResultError(error)) {
          setIsUnknownResult(true);
          showUnknownResultToast(() => refetchVoteOnUnknownResult(body));
          return;
        }
        if (isVoteCandidateAlreadyExistsError(error)) return refetchVoteOnAlreadyExists(body, error);
        showVoteErrorToast(error, voteType);
        if (isRegisterBlockedError(error)) onRejected();
      },
      onSettled: singleRequest.finish,
    });
  };

  return {
    form,
    isSubmitting,
    isInputDisabled,
    isAlreadyExists,
    isSubmittable: isUnknownResult || (parsed.success && !isAlreadyExists),
    patchForm: (patch: Partial<VoteCandidateFormState>) => setForm((current) => ({ ...current, ...patch })),
    handleSubmit,
    handleCancel: () => {
      if (!isSubmitting) onClose();
    },
  };
};
