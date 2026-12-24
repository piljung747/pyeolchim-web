import Link from 'next/link';

import { KakaoSymbolIcon } from '@/components/common/icons/kakao-symbol-icon';
import { SocialButton } from '@/components/common/social-button/social-button';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

import { MEETING_TEXT } from '../constants';
import type { MeetingSidePanelProps } from '../types';
import { MyRsvp } from './my-rsvp';

const MY_RSVP_TITLE_ID = 'meeting-my-rsvp-title';

const styles = {
  root: 'flex flex-col gap-4',
  panel: 'flex flex-col gap-3.5 rounded-lg border border-border-default bg-bg-page p-6',
  title: 'text-label-18-bold text-text-primary',
  attendeeCount: 'text-label-15-semibold text-text-primary',
  rsvpMessage: 'text-label-13-regular text-text-tertiary',
  separator: 'bg-border-default',
  textLink:
    'relative self-start text-label-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3.25 focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function MeetingSidePanel({
  myRsvpProps,
  rsvpMessage,
  attendeeCountText,
  reflectionRegisterHref,
  meetingNoteHref,
  meetingUpdateHref,
  onKakaoShare,
  className,
}: MeetingSidePanelProps) {
  const kakaoShareButton = onKakaoShare && (
    <SocialButton variant="kakao" onClick={onKakaoShare}>
      <KakaoSymbolIcon />
      {MEETING_TEXT.KAKAO_SHARE}
    </SocialButton>
  );
  const isPanelActionVisible = kakaoShareButton !== undefined && meetingUpdateHref !== null;

  return (
    <div className={cn(styles.root, className)}>
      <section aria-labelledby={MY_RSVP_TITLE_ID} className={styles.panel}>
        <h2 id={MY_RSVP_TITLE_ID} className={styles.title}>
          {MEETING_TEXT.MY_RSVP}
        </h2>
        <MyRsvp
          {...myRsvpProps}
          reflectionMessage={reflectionRegisterHref === null ? undefined : MEETING_TEXT.REFLECTION_GUIDE}
        />
        <p className={styles.attendeeCount}>{attendeeCountText}</p>
        {rsvpMessage !== null && <p className={styles.rsvpMessage}>{rsvpMessage}</p>}
        {(reflectionRegisterHref !== null || meetingNoteHref !== null) && <Separator className={styles.separator} />}
        {reflectionRegisterHref !== null && (
          <Button asChild size="lg">
            <Link href={reflectionRegisterHref}>{MEETING_TEXT.REFLECTION_REGISTER}</Link>
          </Button>
        )}
        {meetingNoteHref !== null && (
          <Link href={meetingNoteHref} className={styles.textLink}>
            {MEETING_TEXT.MEETING_NOTE_LINK}
          </Link>
        )}
        {isPanelActionVisible && (
          <>
            <Separator className={styles.separator} />
            {kakaoShareButton}
            <Link href={meetingUpdateHref} className={styles.textLink}>
              {MEETING_TEXT.MEETING_UPDATE}
            </Link>
          </>
        )}
      </section>
      {!isPanelActionVisible && kakaoShareButton}
    </div>
  );
}
