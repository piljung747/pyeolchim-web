import Image from 'next/image';
import { useId } from 'react';

import { BookCover } from '@/components/common/book-cover/book-cover';
import { LockIcon } from '@/components/common/icons/lock-icon';
import { Badge } from '@/components/ui/badge';
import {
  CLUB_TYPE_TEXT,
  MEETING_METHOD_TEXT,
  RECRUIT_STAT_TEXT,
  toClubImageProps,
  toMeetingDtmText,
  toMemberNickname,
  toRegularScheduleText,
  toTmText,
  type ClubIntroductionResponse,
} from '@/services/club';

import { CLUB_INTRODUCTION_TEXT } from '../constants';
import type { ClubIntroductionViewProps } from '../types';
import { JoinRequestBox } from './join-request-box';
import { ReadBookList } from './read-book-list';

const TM_PERIOD_LENGTH = '오전 '.length;

const styles = {
  // 두 단으로 놓을지는 화면 폭이 아니라 콘텐츠 폭(1100)으로 가른다
  root: '@container flex flex-col gap-12',
  hero: 'flex flex-col gap-4',
  cover: 'relative aspect-[24/7] w-full overflow-hidden rounded-xl bg-bg-subtle md:rounded-2xl',
  header: 'flex items-center gap-5 border-b border-border-default pt-7',
  representativeImage:
    'relative size-14 shrink-0 overflow-hidden rounded-full border border-border-default bg-bg-subtle md:size-18',
  headerGroup: 'flex min-w-0 flex-col gap-1.5',
  badgeRow: 'flex flex-wrap gap-1.5',
  clubName: 'text-heading-24-bold break-keep wrap-break-word text-text-primary md:text-heading-32-bold',
  headerInfo: 'text-label-15-regular text-text-secondary',
  columns:
    'flex flex-col gap-12 @min-[1100px]:grid @min-[1100px]:grid-cols-[minmax(0,1fr)_400px] @min-[1100px]:items-start @min-[1100px]:gap-20',
  joinRequestBox: 'order-first @min-[1100px]:sticky @min-[1100px]:top-6 @min-[1100px]:order-none',
  leftColumn: 'flex min-w-0 flex-col gap-12',
  section: 'flex flex-col gap-4',
  sectionTitle: 'text-heading-24-bold text-text-primary',
  readBookTitle: 'flex flex-wrap gap-x-2 text-heading-24-bold text-text-primary',
  readBookCount: 'text-accent-point',
  introduction: 'text-body-16-regular whitespace-pre-line break-keep wrap-break-word text-text-secondary',
  infoBox: 'flex flex-col gap-3.5 rounded-lg bg-bg-subtle p-6',
  infoRow: 'flex gap-4',
  infoLabel: 'w-20 shrink-0 text-label-15-regular text-text-tertiary',
  infoValue: 'flex min-w-0 flex-col gap-1.5 text-label-15-medium break-keep wrap-break-word text-text-primary',
  maskedPlace: 'flex flex-wrap items-center gap-x-2 gap-y-1',
  maskedPlaceText: 'text-label-15-medium text-text-primary opacity-85 blur-[2px] select-none',
  memberOnly: 'flex items-center gap-1 text-label-13-regular text-text-tertiary',
  lockIcon: 'text-icon-tertiary',
  nextMeeting: 'flex items-center gap-4 rounded-lg border border-border-default p-5',
  nextMeetingCover: 'h-20 w-14 rounded-sm',
  nextMeetingBody: 'flex min-w-0 flex-col gap-1',
  nextMeetingDtm: 'text-body-14-medium text-text-secondary',
  nextMeetingBookTitle: 'text-label-18-bold break-keep wrap-break-word text-text-primary',
  nextMeetingBookAuthor: 'text-body-14-regular text-text-tertiary',
} as const;

const toEndTmText = (startTm: string, endTm: string): string => {
  const startTmText = toTmText(startTm);
  const endTmText = toTmText(endTm);
  const isSamePeriod = startTmText.slice(0, TM_PERIOD_LENGTH) === endTmText.slice(0, TM_PERIOD_LENGTH);
  return isSamePeriod ? endTmText.slice(TM_PERIOD_LENGTH) : endTmText;
};

// 다음 회차 응답에 끝 일시가 없어서 한 번 모임과 정기 일정 없는 정기 모임은 시작 시각까지만 보인다
const toScheduleText = ({ regularSchedule, nextMeeting }: ClubIntroductionResponse): string | null => {
  if (regularSchedule !== null) {
    return `${toRegularScheduleText(regularSchedule)} ~ ${toEndTmText(regularSchedule.startTm, regularSchedule.endTm)}`;
  }
  return nextMeeting === null ? null : toMeetingDtmText(nextMeeting.startDtm);
};

const toMeetingPlaceText = ({ meetingMethod, regionName }: ClubIntroductionResponse): string => {
  if (meetingMethod === 'ONLINE') return MEETING_METHOD_TEXT.ONLINE;
  const methodText =
    meetingMethod === 'BOTH'
      ? `${MEETING_METHOD_TEXT.OFFLINE} · ${MEETING_METHOD_TEXT.ONLINE}`
      : MEETING_METHOD_TEXT.OFFLINE;
  return regionName === null ? methodText : `${regionName} · ${methodText}`;
};

export function ClubIntroductionView({
  clubIntroduction,
  onJoinRequest,
  onJoinRequestCancel,
  onShare,
}: ClubIntroductionViewProps) {
  const introductionTitleId = useId();
  const nextMeetingTitleId = useId();
  const readBookTitleId = useId();
  const {
    clubName,
    clubType,
    recruitStat,
    registerDtm,
    introduction,
    leaderNickname,
    memberCount,
    maxMemberCount,
    attendeeCount,
    nextMeeting,
    readBookCount,
    readBookList,
    joinAvailability,
  } = clubIntroduction;
  const isEnded = joinAvailability === 'RECRUIT_CLOSED';
  const cover = isEnded ? null : toClubImageProps(clubIntroduction.coverImage, 'coverImage');
  const representative = toClubImageProps(clubIntroduction.representativeImage, 'representativeImage');
  const headCount = attendeeCount ?? memberCount;
  const scheduleText = toScheduleText(clubIntroduction);
  const memberCountText = CLUB_INTRODUCTION_TEXT.MEMBER_COUNT(headCount, maxMemberCount);
  const memberGuide =
    clubType === 'ONE_TIME' ? CLUB_INTRODUCTION_TEXT.ONE_TIME_JOIN_GUIDE : CLUB_INTRODUCTION_TEXT.JOIN_APPROVAL_GUIDE;

  return (
    <div className={styles.root}>
      <div className={styles.hero}>
        {!isEnded && (
          <div className={styles.cover}>
            {cover && (
              <Image
                src={cover.src}
                alt={CLUB_INTRODUCTION_TEXT.COVER_IMAGE}
                fill
                priority
                sizes="(min-width: 768px) 1440px, 100vw"
                unoptimized={cover.unoptimized}
                className="object-cover"
              />
            )}
          </div>
        )}
        <div className={styles.header}>
          <div className={styles.representativeImage}>
            {representative && (
              <Image
                src={representative.src}
                alt={CLUB_INTRODUCTION_TEXT.REPRESENTATIVE_IMAGE}
                fill
                sizes="72px"
                unoptimized={representative.unoptimized}
                className="object-cover"
              />
            )}
          </div>
          <div className={styles.headerGroup}>
            <div className={styles.badgeRow}>
              <Badge>{CLUB_TYPE_TEXT[clubType]}</Badge>
              {isEnded ? (
                <Badge variant="muted">{CLUB_INTRODUCTION_TEXT.ENDED_CLUB}</Badge>
              ) : (
                <Badge variant={recruitStat === 'OPEN' ? 'accentPoint' : 'muted'}>{RECRUIT_STAT_TEXT[recruitStat]}</Badge>
              )}
            </div>
            <h1 className={styles.clubName}>{clubName}</h1>
            <p className={styles.headerInfo}>
              {CLUB_INTRODUCTION_TEXT.LEADER_AND_SINCE(
                toMemberNickname(leaderNickname),
                Number(registerDtm.slice(0, 4)),
                Number(registerDtm.slice(5, 7))
              )}
            </p>
          </div>
        </div>
      </div>
      <div className={styles.columns}>
        <div className={styles.leftColumn}>
          <section aria-labelledby={introductionTitleId} className={styles.section}>
            <h2 id={introductionTitleId} className={styles.sectionTitle}>
              {CLUB_INTRODUCTION_TEXT.INTRODUCTION}
            </h2>
            {introduction !== null && <p className={styles.introduction}>{introduction}</p>}
            <dl className={styles.infoBox}>
              {scheduleText !== null && (
                <div className={styles.infoRow}>
                  <dt className={styles.infoLabel}>{CLUB_INTRODUCTION_TEXT.SCHEDULE}</dt>
                  <dd className={styles.infoValue}>{scheduleText}</dd>
                </div>
              )}
              <div className={styles.infoRow}>
                <dt className={styles.infoLabel}>{CLUB_INTRODUCTION_TEXT.MEETING_PLACE}</dt>
                <dd className={styles.infoValue}>
                  <span>{toMeetingPlaceText(clubIntroduction)}</span>
                  {clubIntroduction.meetingMethod !== 'ONLINE' && (
                    <span className={styles.maskedPlace}>
                      <span aria-hidden="true" className={styles.maskedPlaceText}>
                        {CLUB_INTRODUCTION_TEXT.PLACE_PLACEHOLDER}
                      </span>
                      <span className={styles.memberOnly}>
                        <LockIcon className={styles.lockIcon} />
                        {CLUB_INTRODUCTION_TEXT.MEMBER_ONLY_PLACE}
                      </span>
                    </span>
                  )}
                </dd>
              </div>
              <div className={styles.infoRow}>
                <dt className={styles.infoLabel}>{CLUB_INTRODUCTION_TEXT.MEMBER}</dt>
                {/* 끝난 모임 프레임은 신청 안내 없이 인원만 둔다 */}
                <dd className={styles.infoValue}>{isEnded ? memberCountText : `${memberCountText} · ${memberGuide}`}</dd>
              </div>
            </dl>
          </section>
          {nextMeeting !== null && !isEnded && (
            <section aria-labelledby={nextMeetingTitleId} className={styles.section}>
              <h2 id={nextMeetingTitleId} className={styles.sectionTitle}>
                {CLUB_INTRODUCTION_TEXT.NEXT_MEETING}
              </h2>
              <div className={styles.nextMeeting}>
                <BookCover src={nextMeeting.bookCoverUri} alt="" className={styles.nextMeetingCover} />
                <div className={styles.nextMeetingBody}>
                  <p className={styles.nextMeetingDtm}>{toMeetingDtmText(nextMeeting.startDtm)}</p>
                  <p className={styles.nextMeetingBookTitle}>{nextMeeting.bookTitle}</p>
                  {nextMeeting.bookAuthor !== null && (
                    <p className={styles.nextMeetingBookAuthor}>{nextMeeting.bookAuthor}</p>
                  )}
                </div>
              </div>
            </section>
          )}
          <section aria-labelledby={readBookTitleId} className={styles.section}>
            <h2 id={readBookTitleId} className={styles.readBookTitle}>
              {CLUB_INTRODUCTION_TEXT.READ_BOOKS}{' '}
              <span className={styles.readBookCount}>{CLUB_INTRODUCTION_TEXT.READ_BOOK_COUNT(readBookCount)}</span>
            </h2>
            <ReadBookList readBookList={readBookList} />
          </section>
        </div>
        <div className={styles.joinRequestBox}>
          <JoinRequestBox
            clubType={clubType}
            memberCount={headCount}
            maxMemberCount={maxMemberCount}
            joinAvailability={joinAvailability}
            onJoinRequest={onJoinRequest}
            onJoinRequestCancel={onJoinRequestCancel}
            onShare={onShare}
          />
        </div>
      </div>
    </div>
  );
}
