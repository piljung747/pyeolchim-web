import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { Button } from '@/components/ui/button';
import {
  useDeleteRecordAnswer,
  useRegisterRecordAnswer,
  useUpdateRecordAnswer,
} from '@/hooks/queries/record/use-record-queries';
import { focusFirst, useFocusAfterRender } from '@/hooks/use-focus-after-render';
import { useUnknownResultToast } from '@/hooks/use-unknown-result-toast';
import { isUnknownResultError } from '@/services/club';
import {
  isRecordAnswerAlreadyExistsError,
  isRecordAnswerNotFoundError,
  RECORD_ANSWER_NOT_FOUND_MESSAGE,
  type RecordAnswerResponse,
} from '@/services/record';
import { isBlankText } from '@/shared/lib/blank-text';

import { RECORD_QUESTION_SECTION_TEXT } from '../constants';
import type { RecordQuestionBoxProps } from '../types';
import { RecordAnswerCard } from './record-answer-card';
import { RecordAnswerDeleteAlert } from './record-answer-delete-alert';
import { RecordAnswerForm } from './record-answer-form';
import { useRecordErrorToast } from './use-record-error-toast';

const VISIBLE_OTHER_ANSWER_COUNT = 1;

const styles = {
  root: 'flex flex-col gap-3 rounded-lg border border-border-default px-6 py-5 max-md:rounded-[14px] max-md:p-4',
  head: 'flex items-start gap-2.5 max-md:flex-wrap max-md:justify-between max-md:gap-y-3',
  questionNo: 'mt-0.5 shrink-0 text-label-13-semibold text-text-brand max-md:mt-0 max-md:text-caption-12-bold',
  questionText:
    'min-w-0 flex-1 text-label-16-bold wrap-anywhere whitespace-pre-wrap text-text-primary max-md:order-last max-md:basis-full max-md:text-label-15-bold',
  answerCount: 'mt-0.75 shrink-0 text-label-13-regular text-text-tertiary max-md:mt-0 max-md:text-caption-12-medium',
  empty: 'text-body-14-regular text-text-tertiary',
  // 아래의 [내 답 쓰기] 와 만나는 곳까지만 아래로 넓히고 모자란 만큼은 위로 넓힌다
  more: 'relative self-start rounded-sm text-label-13-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-top-5.25 before:-bottom-1.5 focus-visible:ring-2 focus-visible:ring-border-focus max-md:text-label-13-semibold',
  registerButton: 'self-start before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
} as const;

const joinTexts = (textList: readonly string[]): string =>
  textList.filter((text) => !isBlankText(text)).join('\n\n');

const findMyAnswer = (answerList: readonly RecordAnswerResponse[]) => answerList.find(({ myself }) => myself);

export function RecordQuestionBox({ clubId, recordId, question, isWritable, refetchRecord }: RecordQuestionBoxProps) {
  const { questionId, questionNo, questionText } = question;
  const titleId = useId();
  const { showToast } = useToast();
  const showRecordErrorToast = useRecordErrorToast();
  const { showUnknownResultToast, hideUnknownResultToast } = useUnknownResultToast();
  const registerMutation = useRegisterRecordAnswer(clubId, recordId);
  const updateMutation = useUpdateRecordAnswer(clubId, recordId);
  const deleteMutation = useDeleteRecordAnswer(clubId, recordId);

  const [isExpanded, setIsExpanded] = useState(false);
  const [registerText, setRegisterText] = useState<string | null>(null);
  const [unknownResultText, setUnknownResultText] = useState<string | null>(null);
  const [isCheckingRegistered, setIsCheckingRegistered] = useState(false);
  // 고치던 답이 지워지고 새로 쓴 답에 옛 글이 열리지 않게 답 ID 와 함께 둔다
  const [updating, setUpdating] = useState<{ answerId: number; answerText: string } | null>(null);
  const [deletingAnswerId, setDeletingAnswerId] = useState<number | null>(null);
  const [goneAnswerId, setGoneAnswerId] = useState<number | null>(null);

  const updateButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const registerButtonRef = useRef<HTMLButtonElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement | null>(null);
  const firstExpandedCardRef = useRef<HTMLElement>(null);
  const isUnmountedRef = useRef(false);

  const getFocusElementList = () => [updateButtonRef.current, menuButtonRef.current, registerButtonRef.current];
  const requestFocus = useFocusAfterRender(getFocusElementList);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  // 누른 더 보기 버튼이 사라져 초점을 잃으므로 새로 보인 첫 답으로 옮긴다
  useEffect(() => {
    if (isExpanded) firstExpandedCardRef.current?.focus();
  }, [isExpanded]);

  // 지워진 것을 저장의 거부로 먼저 알면 목록을 다시 받기 전이라 그 답이 아직 들어 있다
  const answerList = question.answerList.filter(({ answerId }) => answerId !== goneAnswerId);
  const myAnswer = findMyAnswer(answerList);
  const collapsedAnswerList = [
    ...(myAnswer ? [myAnswer] : []),
    ...answerList.filter(({ myself }) => !myself).slice(0, VISIBLE_OTHER_ANSWER_COUNT),
  ];
  const visibleAnswerList = isExpanded ? answerList : collapsedAnswerList;
  const hiddenAnswerCount = answerList.length - visibleAnswerList.length;

  const isRegisterPending = registerMutation.isPending || isCheckingRegistered;
  // 올린 답은 요청이 끝나기 직전에 다시 받은 목록에 먼저 보인다. 그 사이 같은 글이 칸과 카드에 함께 보이지 않게 칸을 감춘다
  const isRegisteredAnswerVisible =
    isRegisterPending && myAnswer !== undefined && myAnswer.answerText === registerMutation.variables?.answerText;
  const isRegisterFormVisible = isWritable && registerText !== null && !isRegisteredAnswerVisible;

  const releaseUnknownResult = () => {
    setUnknownResultText(null);
    hideUnknownResultToast();
  };

  const closeRegisterForm = () => {
    releaseUnknownResult();
    setRegisterText(null);
    requestFocus();
  };

  const closeUpdateForm = () => {
    setUpdating(null);
    requestFocus();
  };

  const moveUpdatingToRegister = () => {
    if (updating === null) return;
    releaseUnknownResult();
    setRegisterText((currentText) => joinTexts([currentText ?? '', updating.answerText]));
    setUpdating(null);
    setGoneAnswerId(updating.answerId);
    showToast({ message: RECORD_ANSWER_NOT_FOUND_MESSAGE });
  };

  // 저장하는 중이면 그 응답이 200051 로 같은 일을 알린다. 새 답을 올리는 중에 옮기면 올리기가 끝나며 칸과 함께 닫힌다
  const isUpdatingAnswerGone =
    isWritable &&
    updating !== null &&
    !updateMutation.isPending &&
    !isRegisterPending &&
    answerList.every(({ answerId }) => answerId !== updating.answerId);
  const handleUpdatingAnswerGone = useEffectEvent(moveUpdatingToRegister);

  // 칸이 사라진 모습이 한 번 그려지지 않게 그리기 전에 옮긴다
  useLayoutEffect(() => {
    if (isUpdatingAnswerGone) handleUpdatingAnswerGone();
  }, [isUpdatingAnswerGone]);

  // 앞의 요청이 올라갔는데 결과를 몰라 다시 냈을 수 있다. 저장된 내 답과 글이 같으면 성공이고, 다르면 쓰던 글을 둔다
  const checkRegisteredAnswer = async (answerText: string, error: unknown) => {
    setIsCheckingRegistered(true);
    const { data } = await refetchRecord();
    if (isUnmountedRef.current) return;
    setIsCheckingRegistered(false);
    const latestQuestion = data?.questionList.find((latest) => latest.questionId === questionId);
    if (latestQuestion && findMyAnswer(latestQuestion.answerList)?.answerText === answerText) return closeRegisterForm();
    releaseUnknownResult();
    showRecordErrorToast(error);
  };

  const submitRegister = (answerText: string) => {
    hideUnknownResultToast();
    registerMutation.mutate(
      { questionId, answerText },
      {
        onSuccess: closeRegisterForm,
        onError: (error) => {
          if (isUnknownResultError(error)) {
            setUnknownResultText(answerText);
            showUnknownResultToast(() => submitRegister(answerText));
            return;
          }
          if (isRecordAnswerAlreadyExistsError(error)) return void checkRegisteredAnswer(answerText, error);
          releaseUnknownResult();
          showRecordErrorToast(error);
        },
      }
    );
  };

  const handleDelete = () => {
    if (deletingAnswerId === null) return;
    deleteMutation.mutate(deletingAnswerId, {
      onSuccess: () => setDeletingAnswerId(null),
      onError: showRecordErrorToast,
    });
  };

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.head}>
        <p className={styles.questionNo}>{RECORD_QUESTION_SECTION_TEXT.QUESTION_NO(questionNo)}</p>
        <h3 id={titleId} className={styles.questionText}>
          {questionText}
        </h3>
        <p className={styles.answerCount}>{RECORD_QUESTION_SECTION_TEXT.ANSWER_COUNT(answerList.length)}</p>
      </div>
      {isRegisterFormVisible && (
        <RecordAnswerForm
          key={goneAnswerId}
          variant="register"
          label={RECORD_QUESTION_SECTION_TEXT.ANSWER_LABEL(questionNo)}
          answerText={registerText}
          isPending={isRegisterPending}
          isUnknownResult={unknownResultText !== null}
          isMovedText={goneAnswerId !== null}
          onChange={setRegisterText}
          onSubmit={(answerText) => submitRegister(unknownResultText ?? answerText)}
          onCancel={closeRegisterForm}
        />
      )}
      {answerList.length === 0 && !isRegisterFormVisible && (
        <p className={styles.empty}>
          {isWritable ? RECORD_QUESTION_SECTION_TEXT.ANSWER_EMPTY : RECORD_QUESTION_SECTION_TEXT.ANSWER_EMPTY_READ_ONLY}
        </p>
      )}
      {visibleAnswerList.map((answer, index) =>
        isWritable && updating?.answerId === answer.answerId ? (
          <RecordAnswerForm
            key={answer.answerId}
            variant="update"
            label={RECORD_QUESTION_SECTION_TEXT.ANSWER_LABEL(questionNo)}
            answerText={updating.answerText}
            isPending={updateMutation.isPending}
            onChange={(answerText) => setUpdating({ answerId: answer.answerId, answerText })}
            onSubmit={(answerText) =>
              updateMutation.mutate(
                { answerId: answer.answerId, answerText },
                {
                  onSuccess: closeUpdateForm,
                  onError: (error) =>
                    isRecordAnswerNotFoundError(error)
                      ? setGoneAnswerId(answer.answerId)
                      : showRecordErrorToast(error),
                }
              )
            }
            onCancel={closeUpdateForm}
          />
        ) : (
          <RecordAnswerCard
            key={answer.answerId}
            answer={answer}
            cardRef={index === collapsedAnswerList.length ? firstExpandedCardRef : undefined}
            actionProps={
              isWritable
                ? {
                    menuLabel: RECORD_QUESTION_SECTION_TEXT.ANSWER_MENU(questionNo),
                    updateButtonRef,
                    menuButtonRef,
                    onUpdate: () => setUpdating({ answerId: answer.answerId, answerText: answer.answerText }),
                    onDelete: (pressedButton) => {
                      deleteButtonRef.current = pressedButton;
                      setDeletingAnswerId(answer.answerId);
                    },
                  }
                : undefined
            }
          />
        )
      )}
      {hiddenAnswerCount > 0 && (
        <button type="button" className={styles.more} onClick={() => setIsExpanded(true)}>
          {RECORD_QUESTION_SECTION_TEXT.ANSWER_MORE(hiddenAnswerCount)}
        </button>
      )}
      {isWritable && myAnswer === undefined && registerText === null && (
        <Button
          ref={registerButtonRef}
          type="button"
          variant="secondary"
          size="sm"
          className={styles.registerButton}
          onClick={() => setRegisterText('')}
        >
          {RECORD_QUESTION_SECTION_TEXT.ANSWER_REGISTER}
        </Button>
      )}
      <RecordAnswerDeleteAlert
        isOpen={isWritable && deletingAnswerId !== null}
        isPending={deleteMutation.isPending}
        onClose={() => setDeletingAnswerId(null)}
        onConfirm={handleDelete}
        onFocusReturn={() => focusFirst([deleteButtonRef.current, ...getFocusElementList()])}
      />
    </section>
  );
}
