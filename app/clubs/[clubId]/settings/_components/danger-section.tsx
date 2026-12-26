import Link from 'next/link';

import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { SettingSectionRow } from '@/components/common/setting-section-card/setting-section-row';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';

import { CLUB_SETTING_TEXT } from '../constants';
import type { DangerSectionProps } from '../types';

const CLUB_CLOSE_DESCRIPTION_ID = 'club-setting-club-close-description';

const styles = {
  // 그림은 32 높이 그대로 두고 누르는 영역만 44 로 넓힌다
  action: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
  delete: 'text-text-danger',
} as const;

export function DangerSection({
  clubId,
  isLeader,
  isClubClosed,
  clubCloseAvailability,
  onClubCloseClick,
  onClubDeleteClick,
  onClubLeaveClick,
}: DangerSectionProps) {
  const isMeetingNotEnded = clubCloseAvailability === 'MEETING_NOT_ENDED';

  if (!isLeader) {
    return (
      <SettingSectionCard title={CLUB_SETTING_TEXT.DANGER_TITLE} isDanger>
        <SettingSectionRow title={CLUB_SETTING_TEXT.CLUB_LEAVE} description={CLUB_SETTING_TEXT.CLUB_LEAVE_DESCRIPTION}>
          <Button type="button" variant="secondary" size="sm" className={styles.action} onClick={onClubLeaveClick}>
            {CLUB_SETTING_TEXT.CLUB_LEAVE}
          </Button>
        </SettingSectionRow>
      </SettingSectionCard>
    );
  }

  return (
    <SettingSectionCard title={CLUB_SETTING_TEXT.DANGER_TITLE} isDanger>
      {clubCloseAvailability !== null && !isClubClosed && (
        <SettingSectionRow
          title={CLUB_SETTING_TEXT.CLUB_CLOSE}
          description={
            isMeetingNotEnded ? CLUB_SETTING_TEXT.MEETING_NOT_ENDED : CLUB_SETTING_TEXT.CLUB_CLOSE_DESCRIPTION
          }
          descriptionId={CLUB_CLOSE_DESCRIPTION_ID}
        >
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isMeetingNotEnded}
            aria-describedby={CLUB_CLOSE_DESCRIPTION_ID}
            className={styles.action}
            onClick={onClubCloseClick}
          >
            {CLUB_SETTING_TEXT.CLUB_CLOSE}
          </Button>
        </SettingSectionRow>
      )}
      <SettingSectionRow title={CLUB_SETTING_TEXT.CLUB_DELETE} description={CLUB_SETTING_TEXT.CLUB_DELETE_DESCRIPTION}>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className={cn(styles.action, styles.delete)}
          onClick={onClubDeleteClick}
        >
          {CLUB_SETTING_TEXT.CLUB_DELETE}
        </Button>
      </SettingSectionRow>
      {!isClubClosed && (
        <SettingSectionRow title={CLUB_SETTING_TEXT.CLUB_LEAVE} description={CLUB_SETTING_TEXT.LEADER_LEAVE_DESCRIPTION}>
          <Button asChild variant="secondary" size="sm" className={styles.action}>
            <Link href={ROUTES.CLUB_MEMBERS(clubId)}>{CLUB_SETTING_TEXT.CLUB_MEMBERS_LINK}</Link>
          </Button>
        </SettingSectionRow>
      )}
    </SettingSectionCard>
  );
}
