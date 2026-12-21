import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { toMemberNickname } from '@/services/club';

import { MEETING_TEXT } from '../constants';
import type { MemberAvatarListProps } from '../types';

const styles = {
  root: 'flex flex-wrap gap-x-3 gap-y-4',
  item: 'flex w-16 flex-col items-center gap-1.5',
  avatar: 'size-12 text-label-16-semibold',
  text: 'flex w-full flex-col gap-1 text-center',
  nickname: 'truncate text-label-13-medium text-text-secondary',
  waitingNo: 'text-label-13-regular text-text-tertiary',
} as const;

export function MemberAvatarList({ label, memberRsvpList }: MemberAvatarListProps) {
  return (
    <ul aria-label={label} className={styles.root}>
      {memberRsvpList.map(({ accountId, nickname, waitingNo }) => (
        <li key={accountId} className={styles.item}>
          <InitialAvatar accountId={accountId} nickname={toMemberNickname(nickname)} className={styles.avatar} />
          <div className={styles.text}>
            <span className={styles.nickname}>{toMemberNickname(nickname)}</span>
            {waitingNo !== null && <span className={styles.waitingNo}>{MEETING_TEXT.WAITING_NO(waitingNo)}</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}
