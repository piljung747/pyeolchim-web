import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';

import { CLUB_SETTING_TEXT } from '../constants';
import type { ClubSettingViewProps } from '../types';
import { BasicInfoSection } from './basic-info-section';
import { ChatSection } from './chat-section';
import { DangerSection } from './danger-section';
import { JoinSettingSection } from './join-setting-section';
import { RecruitSection } from './recruit-section';
import { RegularScheduleSection } from './regular-schedule-section';
import { VisibilitySection } from './visibility-section';

export function ClubSettingView({
  isLeader,
  basicInfo,
  chat,
  visibility,
  recruit,
  regularSchedule,
  joinSetting,
  danger,
}: ClubSettingViewProps) {
  const recruitSection = recruit !== null && <RecruitSection {...recruit} />;

  return (
    <>
      <BasicInfoSection {...basicInfo} />
      {(isLeader || !chat.chatEnabled) && <ChatSection {...chat} />}
      {isLeader ? (
        <VisibilitySection {...visibility}>{recruitSection}</VisibilitySection>
      ) : (
        recruitSection && <SettingSectionCard title={CLUB_SETTING_TEXT.RECRUIT_TITLE}>{recruitSection}</SettingSectionCard>
      )}
      {regularSchedule !== null && <RegularScheduleSection {...regularSchedule} />}
      <JoinSettingSection {...joinSetting} />
      <DangerSection {...danger} />
    </>
  );
}
