import Image from 'next/image';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CLUB_VISIBILITY_TEXT, isClubManager, toClubImageProps } from '@/services/club';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubHeaderProps } from '../types';
import { ClubTabs } from './club-tabs';

const styles = {
  root: 'flex flex-col gap-5 border-b border-border-default pt-7',
  head: 'flex items-center gap-5',
  representativeImage: 'relative size-14 shrink-0 overflow-hidden rounded-full bg-bg-subtle md:size-18',
  group: 'flex min-w-0 flex-col gap-1.5',
  clubName: 'text-heading-24-bold break-words text-text-primary md:text-heading-32-bold',
  info: 'text-label-15-regular text-text-secondary',
  invite: 'ml-auto',
} as const;

export function ClubHeader({ club, selectedTab, onInviteClick }: ClubHeaderProps) {
  const representative = toClubImageProps(club.representativeImage, 'representativeImage');

  return (
    <div className={styles.root}>
      <div className={styles.head}>
        <div className={styles.representativeImage}>
          {representative && (
            <Image
              src={representative.src}
              alt={CLUB_HOME_TEXT.REPRESENTATIVE_IMAGE}
              fill
              sizes="72px"
              unoptimized={representative.unoptimized}
              className="object-cover"
            />
          )}
        </div>
        <div className={styles.group}>
          <Badge>{CLUB_VISIBILITY_TEXT[club.visibility]}</Badge>
          <h1 className={styles.clubName}>{club.clubName}</h1>
          <p className={styles.info}>{CLUB_HOME_TEXT.MEMBER_COUNT(club.memberCount)}</p>
        </div>
        {onInviteClick && (
          <Button type="button" variant="secondary" className={styles.invite} onClick={onInviteClick}>
            {CLUB_HOME_TEXT.INVITE}
          </Button>
        )}
      </div>
      <ClubTabs clubId={club.clubId} selectedTab={selectedTab} isManager={isClubManager(club.myMemberRole)} />
    </div>
  );
}
