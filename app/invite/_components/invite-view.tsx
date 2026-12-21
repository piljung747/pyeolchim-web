import Image from 'next/image';

import { Badge } from '@/components/ui/badge';
import { CLUB_TYPE_TEXT, CLUB_VISIBILITY_TEXT, toClubImageProps, toRegularScheduleText } from '@/services/club';

import { INVITE_TEXT } from '../constants';
import type { InviteViewProps } from '../types';
import { InviteBottomBar } from './invite-bottom-bar';
import { NextMeetingCard } from './next-meeting-card';

const NEXT_MEETING_TITLE_ID = 'invite-next-meeting-title';

const styles = {
  main: 'flex flex-1 flex-col pb-6',
  cover: 'relative aspect-[24/7] w-full overflow-hidden bg-bg-subtle',
  info: 'flex flex-col gap-2 px-5 pt-5 pb-6',
  inviter: 'flex items-center gap-2',
  inviterText: 'text-label-14-medium text-text-brand',
  clubName: 'text-heading-24-bold break-words text-text-primary',
  introduction: 'text-body-15-regular break-words whitespace-pre-line text-text-secondary',
  summary: 'flex flex-wrap items-center gap-2 text-label-13-medium text-text-secondary',
  separator: 'text-text-tertiary',
  nextMeeting: 'flex flex-col gap-3 px-5',
  nextMeetingTitle: 'text-label-16-bold text-text-primary',
  emptyBox: 'rounded-xl border border-border-default p-3.5 text-label-14-regular text-text-tertiary',
} as const;

export function InviteView({ invite, ...bottomBarProps }: InviteViewProps) {
  const cover = invite && toClubImageProps(invite.coverImage, 'coverImage');

  return (
    <>
      <main className={styles.main}>
        {invite && (
          <>
            <div className={styles.cover}>
              {cover && (
                <Image
                  src={cover.src}
                  alt={INVITE_TEXT.COVER_IMAGE}
                  fill
                  priority
                  sizes="375px"
                  unoptimized={cover.unoptimized}
                  className="object-cover"
                />
              )}
            </div>
            <section className={styles.info}>
              <div className={styles.inviter}>
                {invite.visibility === 'PRIVATE' && <Badge>{CLUB_VISIBILITY_TEXT.PRIVATE}</Badge>}
                <Badge>{CLUB_TYPE_TEXT[invite.clubType]}</Badge>
                <p className={styles.inviterText}>{INVITE_TEXT.INVITED_BY(invite.leaderNickname)}</p>
              </div>
              <h1 className={styles.clubName}>{invite.clubName}</h1>
              {invite.introduction && <p className={styles.introduction}>{invite.introduction}</p>}
              <p className={styles.summary}>
                <span>{INVITE_TEXT.MEMBER_COUNT(invite.memberCount)}</span>
                {invite.regularSchedule && (
                  <>
                    <span className={styles.separator} aria-hidden="true">
                      ·
                    </span>
                    <span>{toRegularScheduleText(invite.regularSchedule)}</span>
                  </>
                )}
              </p>
            </section>
            <section aria-labelledby={NEXT_MEETING_TITLE_ID} className={styles.nextMeeting}>
              <h2 id={NEXT_MEETING_TITLE_ID} className={styles.nextMeetingTitle}>
                {INVITE_TEXT.NEXT_MEETING}
              </h2>
              {invite.nextMeeting ? (
                <NextMeetingCard nextMeeting={invite.nextMeeting} />
              ) : (
                <p className={styles.emptyBox}>{INVITE_TEXT.NO_NEXT_MEETING}</p>
              )}
            </section>
          </>
        )}
      </main>
      <InviteBottomBar {...bottomBarProps} />
    </>
  );
}
