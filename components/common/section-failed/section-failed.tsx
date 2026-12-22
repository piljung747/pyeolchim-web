import { Button } from '@/components/ui/button';

interface SectionFailedProps {
  onRetry: () => void;
}

const SECTION_FAILED_TEXT = {
  REQ_FAILED: '잠시 문제가 생겼어요',
  RETRY: '다시 시도',
} as const;

const styles = {
  root: 'flex flex-col items-center gap-4 rounded-lg border border-border-default px-6 py-10',
  message: 'text-center text-label-16-semibold text-text-secondary',
} as const;

// 처음 받지 못한 조회의 자리에 둔다. 다시 받는 동안은 조회가 isPending 으로 돌아가 SectionSkeleton 이 이 자리를 대신한다
export function SectionFailed({ onRetry }: SectionFailedProps) {
  return (
    <div className={styles.root}>
      <p role="alert" className={styles.message}>
        {SECTION_FAILED_TEXT.REQ_FAILED}
      </p>
      <Button type="button" variant="secondary" onClick={onRetry}>
        {SECTION_FAILED_TEXT.RETRY}
      </Button>
    </div>
  );
}
