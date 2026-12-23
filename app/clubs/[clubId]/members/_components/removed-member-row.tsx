import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { Button } from '@/components/ui/button';
import { toMemberNickname } from '@/services/club';

import { REMOVED_MEMBER_SECTION_TEXT } from '../constants';
import type { RemovedMemberRowProps } from '../types';

const styles = {
  root: 'flex items-center gap-3 border-t border-border-default pt-3',
  avatar: 'size-9 text-label-14-semibold',
  textGroup: 'flex min-w-0 flex-1 flex-col gap-0.5',
  nickname: 'text-label-15-semibold wrap-break-word text-text-primary',
  removeDt: 'text-label-13-regular text-text-tertiary',
  release: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
} as const;

export function RemovedMemberRow({
  removedMember,
  isReleaseVisible,
  isReleasing,
  isReleaseDisabled,
  onRelease,
}: RemovedMemberRowProps) {
  const nickname = toMemberNickname(removedMember.nickname);

  return (
    <li className={styles.root}>
      {/* 내보낸 사람 응답에 계정 ID 가 없어 얼굴 원의 색을 닉네임으로 고른다 */}
      <InitialAvatar nickname={nickname} className={styles.avatar} />
      <div className={styles.textGroup}>
        <p className={styles.nickname}>{nickname}</p>
        <p className={styles.removeDt}>
          {REMOVED_MEMBER_SECTION_TEXT.REMOVE_DT(removedMember.removeDtm.slice(0, 10).replaceAll('-', '.'))}
        </p>
      </div>
      {isReleaseVisible && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label={REMOVED_MEMBER_SECTION_TEXT.RELEASE_LABEL(nickname)}
          className={styles.release}
          disabled={isReleaseDisabled}
          isPending={isReleasing}
          onClick={(event) => onRelease(removedMember, event)}
        >
          {REMOVED_MEMBER_SECTION_TEXT.RELEASE}
        </Button>
      )}
    </li>
  );
}
