import { Button } from '@/components/ui/button';

import { CLUB_SETTING_TEXT } from '../constants';
import type { RecruitSectionProps } from '../types';

const styles = {
  root: 'flex min-h-8 items-center justify-between gap-5 md:flex-1 md:justify-end',
  guide: 'min-w-0 break-keep text-label-13-regular text-text-tertiary',
  // 그림은 32 높이 그대로 두고 누르는 영역만 44 로 넓힌다
  update: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
} as const;

const RECRUIT_UPDATE_TEXT = {
  CLOSE_AVAILABLE: { guide: CLUB_SETTING_TEXT.RECRUIT_OPEN_GUIDE, action: CLUB_SETTING_TEXT.RECRUIT_CLOSE },
  REOPEN_AVAILABLE: { guide: CLUB_SETTING_TEXT.RECRUIT_CLOSED_GUIDE, action: CLUB_SETTING_TEXT.RECRUIT_REOPEN },
  CLUB_MEMBER_COUNT_EXCEEDED: {
    guide: CLUB_SETTING_TEXT.CLUB_MEMBER_COUNT_EXCEEDED,
    action: CLUB_SETTING_TEXT.RECRUIT_REOPEN,
  },
} as const satisfies Record<RecruitSectionProps['recruitUpdateAvailability'], { guide: string; action: string }>;

export function RecruitSection({ recruitUpdateAvailability, isUpdating, onRecruitUpdateClick }: RecruitSectionProps) {
  const { guide, action } = RECRUIT_UPDATE_TEXT[recruitUpdateAvailability];

  return (
    <div className={styles.root}>
      <p className={styles.guide}>{guide}</p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className={styles.update}
        disabled={recruitUpdateAvailability === 'CLUB_MEMBER_COUNT_EXCEEDED'}
        isPending={isUpdating}
        onClick={onRecruitUpdateClick}
      >
        {action}
      </Button>
    </div>
  );
}
