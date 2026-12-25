import { Fragment, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { TextareaWithLength } from '@/components/ui/textarea';
import { useCloseOnToastEscape } from '@/hooks/use-close-on-toast-escape';
import { useMaxLength } from '@/hooks/use-max-length';
import { isFocusLost } from '@/hooks/use-return-focus';
import type { ReportReason, ReportRegisterRequest } from '@/services/chat';
import { trimText } from '@/shared/lib/blank-text';

interface ReportDialogProps {
  title: string;
  reportReasonOptionList: readonly { value: ReportReason; label: string }[];
  reportReasonTextMaxLength: number;
  hasMyReport: boolean;
  isSubmitting: boolean;
  // 접수됐는지 모르는 동안이다. 같은 신고로 확인해야 해서 사유를 바꾸지 못하게 한다
  isUnknownResult: boolean;
  onSubmit: (body: ReportRegisterRequest) => void;
  onClose: () => void;
  onFocusReturn: () => void;
}

const REPORT_DIALOG_TEXT = {
  CLOSE: '닫기',
  GUIDE: '신고한 사람은 상대에게 알려지지 않아요',
  REASON_LABEL: '신고 사유',
  REASON_TEXT_PLACEHOLDER: '사유를 적어 주세요',
  REASON_TEXT_LENGTH: (length: number, maxLength: number) => `${length}/${maxLength}`,
  CANCEL: '취소',
  SUBMIT: '신고하기',
  ALREADY_REPORTED: '이미 신고했어요',
} as const;

const styles = {
  content: 'w-130',
  description: 'text-body-14-regular text-text-secondary',
  reasonGroup: 'gap-3.5',
  // 누르는 영역은 줄 전체이고 세로는 줄 사이 간격의 반까지 넓힌다
  reason:
    'relative flex cursor-pointer items-center gap-2 text-label-16-semibold text-text-primary before:absolute before:inset-x-0 before:-inset-y-1.75 has-disabled:cursor-not-allowed has-disabled:text-text-disabled',
  radio: 'relative',
  reasonText: 'h-30',
  // 글과 버튼은 안쪽 여백이 달라 flex 로는 반씩 나뉘지 않는다
  footer: 'grid grid-cols-2',
  alreadyReported: 'flex h-12 items-center justify-center text-label-15-medium text-text-secondary',
} as const;

export function ReportDialog({
  title,
  reportReasonOptionList,
  reportReasonTextMaxLength,
  hasMyReport,
  isSubmitting,
  isUnknownResult,
  onSubmit,
  onClose,
  onFocusReturn,
}: ReportDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const wasSubmittingRef = useRef(false);
  const reasonTextRef = useRef<HTMLDivElement>(null);
  const [reportReason, setReportReason] = useState<ReportReason | null>(null);
  const [reportReasonText, setReportReasonText] = useState('');
  const { limitLength } = useMaxLength(reportReasonTextMaxLength);
  const escapeHandlers = useCloseOnToastEscape(() => {
    if (!isSubmitting) onClose();
  });

  const isReasonTextVisible = reportReason === 'ETC';
  const submittableReasonText = trimText(reportReasonText);
  const isInputDisabled = isSubmitting || isUnknownResult || hasMyReport;
  const isSubmittable = reportReason !== null && (!isReasonTextVisible || submittableReasonText !== '');

  useEffect(() => {
    if (isReasonTextVisible) reasonTextRef.current?.querySelector('textarea')?.focus();
  }, [isReasonTextVisible]);

  // 토스트의 [다시 확인] 으로 낸 신고는 누른 버튼이 이 팝업에 없어, 누가 냈는지와 관계없이 되돌린다
  useEffect(() => {
    if (wasSubmittingRef.current && !isSubmitting && isFocusLost()) {
      (submitButtonRef.current ?? cancelButtonRef.current)?.focus({ preventScroll: true });
    }
    wasSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  const handleSubmit = () => {
    if (reportReason === null) return;
    onSubmit({ reportReason, reportReasonText: isReasonTextVisible ? submittableReasonText : null });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <DialogContent
        className={styles.content}
        {...escapeHandlers}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onFocusReturn();
        }}
      >
        <DialogHeader closeLabel={REPORT_DIALOG_TEXT.CLOSE} isCloseDisabled={isSubmitting}>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogDescription className={styles.description}>{REPORT_DIALOG_TEXT.GUIDE}</DialogDescription>
        <RadioGroup
          aria-label={REPORT_DIALOG_TEXT.REASON_LABEL}
          value={reportReason ?? ''}
          disabled={isInputDisabled}
          className={styles.reasonGroup}
          onValueChange={(value) =>
            setReportReason(reportReasonOptionList.find((option) => option.value === value)?.value ?? null)
          }
        >
          {reportReasonOptionList.map(({ value, label }) => (
            <Fragment key={value}>
              <label className={styles.reason}>
                <RadioGroupItem value={value} className={styles.radio} />
                {label}
              </label>
              {value === 'ETC' && isReasonTextVisible && (
                <div ref={reasonTextRef}>
                  <TextareaWithLength
                    aria-label={REPORT_DIALOG_TEXT.REASON_TEXT_PLACEHOLDER}
                    value={reportReasonText}
                    placeholder={REPORT_DIALOG_TEXT.REASON_TEXT_PLACEHOLDER}
                    lengthText={REPORT_DIALOG_TEXT.REASON_TEXT_LENGTH(reportReasonText.length, reportReasonTextMaxLength)}
                    disabled={isInputDisabled}
                    className={styles.reasonText}
                    onChange={(event) => setReportReasonText(limitLength(event.target))}
                  />
                </div>
              )}
            </Fragment>
          ))}
        </RadioGroup>
        <DialogFooter className={styles.footer}>
          <Button
            ref={cancelButtonRef}
            type="button"
            variant="secondary"
            size="lg"
            disabled={isSubmitting}
            onClick={onClose}
          >
            {REPORT_DIALOG_TEXT.CANCEL}
          </Button>
          {hasMyReport ? (
            <p role="status" className={styles.alreadyReported}>
              {REPORT_DIALOG_TEXT.ALREADY_REPORTED}
            </p>
          ) : (
            <Button
              ref={submitButtonRef}
              type="button"
              size="lg"
              disabled={!isSubmittable}
              isPending={isSubmitting}
              onClick={handleSubmit}
            >
              {REPORT_DIALOG_TEXT.SUBMIT}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
