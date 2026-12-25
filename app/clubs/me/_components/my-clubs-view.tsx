import Image from 'next/image';
import Link from 'next/link';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ROUTES } from '@/constants/routes';
import { findUnreadCountList } from '@/services/chat';
import { EMPTY_BOOK_IMAGE_SRC } from '@/services/club';

import { MY_CLUBS_TEXT } from '../constants';
import type { MyClubsTab, MyClubsViewProps } from '../types';
import { ClubCard } from './club-card';

const ID = {
  LIMIT_REASON: 'my-clubs-limit-reason',
} as const;

const DEFAULT_TAB: MyClubsTab = 'participating';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:pt-14 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
  tabs: 'gap-8',
  pageHead: 'flex flex-col gap-6',
  headTop: 'flex flex-col gap-2',
  titleRow: 'flex flex-col gap-4 md:flex-row md:items-center md:gap-2',
  titleGroup: 'flex min-w-0 flex-1 items-center gap-2',
  title: 'text-heading-24-bold text-text-primary md:text-heading-32-bold',
  count: 'text-body-18-medium text-text-tertiary',
  actions: 'flex gap-2 max-md:*:flex-1',
  limitReason: 'text-label-13-regular text-text-tertiary md:text-right',
  cardList: 'grid grid-cols-1 gap-5 md:grid-cols-3',
  empty: 'flex min-h-117.75 items-center justify-center rounded-2xl border border-border-default px-5',
  emptyContent: 'flex w-80 max-w-full flex-col items-center gap-6',
  emptyMessage: 'flex flex-col items-center gap-1',
  emptyTitle: 'text-center text-heading-28-semibold text-text-primary',
  emptyDescription: 'text-center text-label-16-regular text-text-secondary',
  codeGuide: 'flex items-center gap-2',
  codeGuideText: 'text-label-16-regular text-text-secondary',
};

function MyClubCardList({
  myClubList,
  chatUnreadCountList,
}: Pick<MyClubsViewProps, 'myClubList' | 'chatUnreadCountList'>) {
  return (
    <ul className={styles.cardList}>
      {myClubList.map((myClub) => (
        <li key={myClub.clubId}>
          <ClubCard myClub={myClub} unreadCountList={findUnreadCountList(chatUnreadCountList, myClub.clubId)} />
        </li>
      ))}
    </ul>
  );
}

function MyClubsEmpty({
  title,
  description,
  onInviteCodeJoinClick,
}: {
  title: string;
  description?: string;
  onInviteCodeJoinClick?: () => void;
}) {
  return (
    <div className={styles.empty}>
      <div className={styles.emptyContent}>
        <div className={styles.emptyMessage}>
          <Image src={EMPTY_BOOK_IMAGE_SRC} alt="" width={56} height={56} unoptimized />
          <p className={styles.emptyTitle}>{title}</p>
          {description !== undefined && <p className={styles.emptyDescription}>{description}</p>}
        </div>
        {onInviteCodeJoinClick && (
          <div className={styles.codeGuide}>
            <p className={styles.codeGuideText}>{MY_CLUBS_TEXT.INVITE_CODE_GUIDE}</p>
            <Button type="button" variant="link" onClick={onInviteCodeJoinClick}>
              {MY_CLUBS_TEXT.INVITE_CODE_JOIN}
              <ChevronRightIcon />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function MyClubsView({
  myClubList,
  chatUnreadCountList,
  myJoinRequestList,
  isMyJoinRequestsLoading,
  participation,
  onInviteCodeJoinClick,
  onMyJoinRequestsRetry,
  onJoinRequestCancelClick,
}: MyClubsViewProps) {
  const { participatingClubCount, maxParticipatingClubCount } = participation;
  const participatingClubList = myClubList.filter(({ clubClosed }) => !clubClosed);
  const closedClubList = myClubList.filter(({ clubClosed }) => clubClosed);
  const isClubRegisterDisabled = participatingClubCount >= maxParticipatingClubCount;

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <Tabs defaultValue={DEFAULT_TAB} className={styles.tabs}>
          <div className={styles.pageHead}>
            <div className={styles.headTop}>
              <div className={styles.titleRow}>
                <div className={styles.titleGroup}>
                  <h1 className={styles.title}>{MY_CLUBS_TEXT.TITLE}</h1>
                  <p className={styles.count}>
                    {MY_CLUBS_TEXT.PARTICIPATING_CLUB_COUNT(participatingClubCount, maxParticipatingClubCount)}
                  </p>
                </div>
                <div className={styles.actions}>
                  <Button type="button" variant="secondary" onClick={onInviteCodeJoinClick}>
                    {MY_CLUBS_TEXT.INVITE_CODE_JOIN}
                  </Button>
                  {isClubRegisterDisabled ? (
                    <Button type="button" disabled aria-describedby={ID.LIMIT_REASON}>
                      {MY_CLUBS_TEXT.CLUB_REGISTER}
                    </Button>
                  ) : (
                    <Button asChild>
                      <Link href={ROUTES.CLUB_REGISTER}>{MY_CLUBS_TEXT.CLUB_REGISTER}</Link>
                    </Button>
                  )}
                </div>
              </div>
              {isClubRegisterDisabled && (
                <p id={ID.LIMIT_REASON} className={styles.limitReason}>
                  {MY_CLUBS_TEXT.PARTICIPATING_CLUB_COUNT_EXCEEDED(maxParticipatingClubCount)}
                </p>
              )}
            </div>
            <TabsList>
              <TabsTrigger value="participating">
                {MY_CLUBS_TEXT.TAB_PARTICIPATING(participatingClubList.length)}
              </TabsTrigger>
              <TabsTrigger value="joinRequested">
                {MY_CLUBS_TEXT.TAB_JOIN_REQUESTED(myJoinRequestList?.length ?? null)}
              </TabsTrigger>
              <TabsTrigger value="ended">{MY_CLUBS_TEXT.TAB_ENDED(closedClubList.length)}</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="participating">
            {participatingClubList.length > 0 ? (
              <MyClubCardList myClubList={participatingClubList} chatUnreadCountList={chatUnreadCountList} />
            ) : (
              <MyClubsEmpty
                title={MY_CLUBS_TEXT.EMPTY_PARTICIPATING}
                description={MY_CLUBS_TEXT.EMPTY_PARTICIPATING_GUIDE}
                onInviteCodeJoinClick={onInviteCodeJoinClick}
              />
            )}
          </TabsContent>
          <TabsContent value="joinRequested">
            {myJoinRequestList === null &&
              (isMyJoinRequestsLoading ? (
                <SectionSkeleton variant="card" />
              ) : (
                <SectionFailed onRetry={onMyJoinRequestsRetry} />
              ))}
            {myJoinRequestList !== null && myJoinRequestList.length > 0 && (
              <ul className={styles.cardList}>
                {myJoinRequestList.map((myJoinRequest) => (
                  <li key={myJoinRequest.clubId}>
                    <ClubCard
                      myJoinRequest={myJoinRequest}
                      onJoinRequestCancelClick={() => onJoinRequestCancelClick(myJoinRequest.clubId)}
                    />
                  </li>
                ))}
              </ul>
            )}
            {myJoinRequestList?.length === 0 && <MyClubsEmpty title={MY_CLUBS_TEXT.EMPTY_JOIN_REQUESTED} />}
          </TabsContent>
          <TabsContent value="ended">
            {closedClubList.length > 0 ? (
              <MyClubCardList myClubList={closedClubList} chatUnreadCountList={chatUnreadCountList} />
            ) : (
              <MyClubsEmpty title={MY_CLUBS_TEXT.EMPTY_ENDED} />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
