'use client';

import { useId, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { CLUB_MEMBER_ROLE_TEXT, JOIN_ANSWER_MAX_LENGTH, joinAnswerSchema, toDtText } from '@/services/club';

import { JOIN_REQUEST_DIALOG_TEXT } from '../../constants';
import { JoinRequestSafetyNotice } from '../join-request-safety-notice/join-request-safety-notice';

export interface JoinRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clubName: string;
  leaderNickname: string | null;
  joinQuestion: string | null;
  // 한 번 모임이고 다음 회차가 있을 때만 준다. 그 밖은 null 이고 참석 안내 줄이 없다
  oneTimeMeetingStartDtm: string | null;
  isSubmitting: boolean;
  // 질문이 없는 모임은 null 을, 있으면 앞뒤 공백을 지운 답을 넘긴다
  onSubmit: (joinAnswer: string | null) => void;
}

type JoinRequestDialogFormProps = Omit<JoinRequestDialogProps, 'open' | 'onOpenChange'> & { onCancel: () => void };

const styles = {
  content: 'w-130 gap-6 p-7',
  head: 'flex flex-col gap-1',
  clubName: 'text-label-15-regular text-text-secondary',
  form: 'contents',
  questionGroup: 'flex flex-col gap-2',
  questionLabel: 'text-body-14-medium text-text-tertiary',
  question: 'text-label-16-semibold whitespace-pre-line break-keep wrap-break-word text-text-primary',
  answer: 'relative',
  answerInput: 'block pb-9',
  answerLength: 'pointer-events-none absolute right-4 bottom-3.5 text-label-13-regular text-text-tertiary',
  guideGroup: 'flex flex-col gap-2 text-body-14-regular text-text-secondary',
} as const;

// 입력은 팝업 안쪽 폼이 쥔다. 팝업이 열려 있는 동안의 실패에는 답이 그대로 남고, 닫았다 다시 열면 빈 칸에서 시작한다
function JoinRequestDialogForm({
  clubName,
  leaderNickname,
  joinQuestion,
  oneTimeMeetingStartDtm,
  isSubmitting,
  onSubmit,
  onCancel,
}: JoinRequestDialogFormProps) {
  const id = useId();
  const questionId = `${id}-question`;
  const answerLengthId = `${id}-answer-length`;
  const [joinAnswer, setJoinAnswer] = useState('');
  const parsedJoinAnswer = joinAnswerSchema.safeParse(joinAnswer);
  const isSubmittable = joinQuestion === null || parsedJoinAnswer.success;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isSubmittable || isSubmitting) return;
    onSubmit(joinQuestion === null || !parsedJoinAnswer.success ? null : parsedJoinAnswer.data);
  };

  return (
    <>
      <div className={styles.head}>
        <DialogTitle>{JOIN_REQUEST_DIALOG_TEXT.TITLE}</DialogTitle>
        <DialogDescription className={styles.clubName}>{clubName}</DialogDescription>
      </div>
      <form className={styles.form} onSubmit={handleSubmit}>
        {joinQuestion !== null && (
          <div className={styles.questionGroup}>
            <p className={styles.questionLabel}>
              {JOIN_REQUEST_DIALOG_TEXT.QUESTION_LABEL(leaderNickname ?? CLUB_MEMBER_ROLE_TEXT.MEMBER)}
            </p>
            <p id={questionId} className={styles.question}>
              {joinQuestion}
            </p>
            <div className={styles.answer}>
              <Textarea
                aria-labelledby={questionId}
                aria-describedby={answerLengthId}
                placeholder={JOIN_REQUEST_DIALOG_TEXT.ANSWER_PLACEHOLDER}
                value={joinAnswer}
                maxLength={JOIN_ANSWER_MAX_LENGTH}
                disabled={isSubmitting}
                className={styles.answerInput}
                onChange={(event) => setJoinAnswer(event.target.value)}
              />
              <span id={answerLengthId} className={styles.answerLength}>
                {JOIN_REQUEST_DIALOG_TEXT.ANSWER_LENGTH(joinAnswer.length)}
              </span>
            </div>
          </div>
        )}
        <div className={styles.guideGroup}>
          <p>{JOIN_REQUEST_DIALOG_TEXT.CONFIRM_GUIDE}</p>
          {oneTimeMeetingStartDtm !== null && (
            <p>{JOIN_REQUEST_DIALOG_TEXT.ONE_TIME_GUIDE(toDtText(oneTimeMeetingStartDtm, { hasDayOfWeek: true }))}</p>
          )}
        </div>
        <JoinRequestSafetyNotice />
        <DialogFooter>
          <Button type="button" variant="secondary" size="lg" disabled={isSubmitting} onClick={onCancel}>
            {JOIN_REQUEST_DIALOG_TEXT.CANCEL}
          </Button>
          <Button type="submit" size="lg" disabled={!isSubmittable} isPending={isSubmitting}>
            {JOIN_REQUEST_DIALOG_TEXT.SUBMIT}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

// 데이터를 부르지 않는 표시 전용 팝업이다. 어느 신청 API 를 부를지는 여는 화면이 onSubmit 에서 정한다
export function JoinRequestDialog({ open, onOpenChange, ...formProps }: JoinRequestDialogProps) {
  // 닫기 아이콘이 없어서 Esc·덮개 누르기는 [취소] 와 같다. 신청 중에 닫히면 결과를 보일 자리가 사라지므로 막는다
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && formProps.isSubmitting) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={styles.content}>
        <JoinRequestDialogForm {...formProps} onCancel={() => handleOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
