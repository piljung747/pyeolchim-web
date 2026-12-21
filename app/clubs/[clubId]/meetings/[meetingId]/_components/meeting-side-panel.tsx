import Link from 'next/link';

import { KakaoSymbolIcon } from '@/components/common/icons/kakao-symbol-icon';
import { SocialButton } from '@/components/common/social-button/social-button';
import { Separator } from '@/components/ui/separator';

import { MEETING_TEXT } from '../constants';
import type { MeetingSidePanelProps } from '../types';

const styles = {
  root: 'flex w-100 shrink-0 flex-col gap-4',
  panel: 'flex flex-col gap-3.5 rounded-lg border border-border-default bg-bg-page p-6',
  attendeeCount: 'text-label-15-semibold text-text-primary',
  separator: 'bg-border-default',
  meetingUpdate:
    'relative self-start text-label-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3.25 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function MeetingSidePanel({ attendeeCountText, meetingUpdateHref, onKakaoShare }: MeetingSidePanelProps) {
  const kakaoShareButton = onKakaoShare && (
    <SocialButton variant="kakao" onClick={onKakaoShare}>
      <KakaoSymbolIcon />
      {MEETING_TEXT.KAKAO_SHARE}
    </SocialButton>
  );
  const isPanelActionVisible = kakaoShareButton !== undefined && meetingUpdateHref !== null;

  return (
    <div className={styles.root}>
      <div className={styles.panel}>
        <p className={styles.attendeeCount}>{attendeeCountText}</p>
        {isPanelActionVisible && (
          <>
            <Separator className={styles.separator} />
            {kakaoShareButton}
            <Link href={meetingUpdateHref} className={styles.meetingUpdate}>
              {MEETING_TEXT.MEETING_UPDATE}
            </Link>
          </>
        )}
      </div>
      {!isPanelActionVisible && kakaoShareButton}
    </div>
  );
}
