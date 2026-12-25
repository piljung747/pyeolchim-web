import Image from 'next/image';
import { Fragment } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CLUB_TYPE_TEXT,
  CLUB_VISIBILITY_TEXT,
  OPEN_CHAT_URI_PREFIX,
  toClubImageProps,
  toRegularScheduleText,
  type ClubResponse,
} from '@/services/club';

import { CLUB_HOME_TEXT } from '../constants';
import type { ClubHeaderProps } from '../types';
import { ClubHeaderMenu } from './club-header-menu';
import { ClubTabs } from './club-tabs';

const styles = {
  root: 'flex flex-col gap-5 border-b border-border-default pt-7',
  // 글이 200 보다 좁아지면 버튼들이 머리 줄 아래로 내려간다. 276 은 거기에 대표 원 56 과 간격 20 을 더한 값이다
  head: 'flex flex-wrap items-center gap-5',
  identity: 'flex min-w-0 flex-1 basis-69 items-center gap-5',
  representativeImage:
    'relative size-14 shrink-0 overflow-hidden rounded-full border border-border-default bg-bg-subtle md:size-18',
  group: 'flex min-w-0 flex-col gap-1.5',
  badgeRow: 'flex flex-wrap gap-1.5',
  clubName: 'text-heading-24-bold break-words text-text-primary md:text-heading-32-bold',
  info: 'text-label-15-regular text-text-secondary',
  // 가운뎃점 뒤에서만 줄이 바뀌게 부분마다 한 덩어리로 둔다
  infoItem: 'inline-block max-w-full',
  actions: 'flex shrink-0 items-center gap-5',
  buttonGroup: 'flex items-center gap-2',
} as const;

const INFO_SEPARATOR = ' ·';

const getInfoList = ({ regularSchedule, memberCount, maxMemberCount, leaderNickname }: ClubResponse): string[] =>
  [
    regularSchedule && toRegularScheduleText(regularSchedule),
    CLUB_HOME_TEXT.MEMBER_COUNT(memberCount, maxMemberCount),
    leaderNickname && CLUB_HOME_TEXT.LEADER(leaderNickname),
  ].filter((info) => info !== null);

export function ClubHeader({ club, selectedTab, chatUnreadCountList, onInviteClick }: ClubHeaderProps) {
  const representative = toClubImageProps(club.representativeImage, 'representativeImage');
  const infoList = getInfoList(club);
  const isMenuVisible = club.myMemberRole !== 'LEADER';
  const openChatUri = club.openChatUri?.startsWith(OPEN_CHAT_URI_PREFIX) ? club.openChatUri : null;

  return (
    <div className={styles.root}>
      <div className={styles.head}>
        <div className={styles.identity}>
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
            <div className={styles.badgeRow}>
              <Badge>{CLUB_VISIBILITY_TEXT[club.visibility]}</Badge>
              {club.clubClosed ? (
                <Badge variant="muted">{CLUB_HOME_TEXT.CLOSED_CLUB}</Badge>
              ) : (
                <Badge>{CLUB_TYPE_TEXT[club.clubType]}</Badge>
              )}
            </div>
            <h1 className={styles.clubName}>{club.clubName}</h1>
            <p className={styles.info}>
              {infoList.map((info, index) => (
                <Fragment key={info}>
                  {index > 0 && ' '}
                  <span className={styles.infoItem}>
                    {info}
                    {index < infoList.length - 1 && INFO_SEPARATOR}
                  </span>
                </Fragment>
              ))}
            </p>
          </div>
        </div>
        {(openChatUri !== null || onInviteClick || isMenuVisible) && (
          <div className={styles.actions}>
            {(openChatUri !== null || onInviteClick) && (
              <div className={styles.buttonGroup}>
                {openChatUri !== null && (
                  <Button asChild variant="secondary">
                    <a href={openChatUri} target="_blank" rel="noopener noreferrer">
                      {CLUB_HOME_TEXT.OPEN_CHAT}
                    </a>
                  </Button>
                )}
                {onInviteClick && (
                  <Button type="button" variant="secondary" onClick={onInviteClick}>
                    {CLUB_HOME_TEXT.INVITE}
                  </Button>
                )}
              </div>
            )}
            {isMenuVisible && <ClubHeaderMenu clubId={club.clubId} />}
          </div>
        )}
      </div>
      <ClubTabs club={club} selectedTab={selectedTab} chatUnreadCountList={chatUnreadCountList} />
    </div>
  );
}
