import { ClubMemberRoleBadge } from '@/components/common/club-member-role-badge/club-member-role-badge';
import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { toDtText, toMemberNickname } from '@/services/club';

import { CLUB_MEMBERS_TEXT } from '../constants';
import type { ClubMemberRowProps } from '../types';
import { ClubMemberMenu } from './club-member-menu';

// 두 줄 글을 만드는 묶음은 768 미만에서만 필요하고, 768 이상에서는 contents 로 사라져야 칸 다섯이 머리 줄과 같은 열에 놓인다
const styles = {
  root: 'grid grid-cols-[minmax(0,1fr)_160px_260px_80px_32px] items-center gap-4 border-b border-border-default px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-border-focus md:@max-[880px]:grid-cols-[minmax(0,1fr)_96px_200px_56px_32px] max-md:relative max-md:flex max-md:gap-3 max-md:px-0',
  textGroup:
    'contents max-md:flex max-md:min-h-10 max-md:min-w-0 max-md:flex-1 max-md:flex-col max-md:justify-center max-md:gap-0.5 max-md:pl-13',
  nicknameLine: 'contents max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-1.5',
  nicknameCell: 'flex min-w-0 items-center gap-3',
  avatar:
    'size-9 text-label-14-semibold max-md:absolute max-md:top-1/2 max-md:left-0 max-md:size-10 max-md:-translate-y-1/2 max-md:text-label-17-semibold',
  nickname: 'min-w-0 text-label-15-semibold wrap-break-word text-text-primary',
  memberRoleCell: 'flex',
  infoLine:
    'contents text-label-14-regular text-text-secondary max-md:block max-md:text-caption-12-regular max-md:text-text-tertiary',
  infoCell: 'max-md:inline max-md:before:content-[attr(data-mobile-prefix)]',
  menuCell: 'shrink-0 max-md:w-5',
} as const;

// display 를 바꾸면 브라우저가 표의 뜻을 지우므로 역할을 직접 준다
export function ClubMemberRow({
  ref,
  member,
  menuActionList,
  isProcessing,
  isMenuDisabled,
  onMenuActionSelect,
}: ClubMemberRowProps) {
  const { accountId, memberRole, joinDtm, recentlyJoinedByInviteCode, attendedMeetingCount, myself } = member;
  const nickname = toMemberNickname(member.nickname);

  return (
    <div ref={ref} role="row" tabIndex={ref ? -1 : undefined} className={styles.root}>
      <div className={styles.textGroup}>
        <div className={styles.nicknameLine}>
          <div role="cell" className={styles.nicknameCell}>
            <InitialAvatar accountId={accountId} nickname={nickname} className={styles.avatar} />
            <span className={styles.nickname}>{myself ? CLUB_MEMBERS_TEXT.MY_NICKNAME(nickname) : nickname}</span>
          </div>
          <div role="cell" className={styles.memberRoleCell}>
            <ClubMemberRoleBadge memberRole={memberRole} />
          </div>
        </div>
        <div className={styles.infoLine}>
          <div role="cell" data-mobile-prefix={CLUB_MEMBERS_TEXT.JOIN_DT_MOBILE_PREFIX} className={styles.infoCell}>
            {CLUB_MEMBERS_TEXT.JOIN_DT(joinDtm.slice(0, 4), toDtText(joinDtm))}
            {recentlyJoinedByInviteCode && CLUB_MEMBERS_TEXT.RECENTLY_JOINED_BY_INVITE_CODE}
          </div>
          <div
            role="cell"
            data-mobile-prefix={CLUB_MEMBERS_TEXT.ATTENDED_MEETING_COUNT_MOBILE_PREFIX}
            className={styles.infoCell}
          >
            {CLUB_MEMBERS_TEXT.ATTENDED_MEETING_COUNT(attendedMeetingCount)}
          </div>
        </div>
      </div>
      <div role="cell" className={styles.menuCell}>
        {menuActionList.length > 0 && (
          <ClubMemberMenu
            nickname={nickname}
            menuActionList={menuActionList}
            isProcessing={isProcessing}
            isDisabled={isMenuDisabled}
            onSelect={(action, menuButton) => onMenuActionSelect(member, action, menuButton)}
          />
        )}
      </div>
    </div>
  );
}
