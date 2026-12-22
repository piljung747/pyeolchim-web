import { cn } from '@/lib/utils';

import { JOIN_REQUEST_SAFETY_NOTICE_TEXT } from '../../constants';

const styles = {
  root: 'rounded-md bg-bg-subtle p-4 text-label-13-regular text-text-secondary',
} as const;

// 모임 소개의 신청 상자와 참여 신청 팝업이 같은 안내를 같은 모양으로 보인다
export function JoinRequestSafetyNotice({ className }: { className?: string }) {
  return (
    <p className={cn(styles.root, className)}>
      {JOIN_REQUEST_SAFETY_NOTICE_TEXT.MEETING_PLACE}
      <br />
      {JOIN_REQUEST_SAFETY_NOTICE_TEXT.REPORT}
    </p>
  );
}
