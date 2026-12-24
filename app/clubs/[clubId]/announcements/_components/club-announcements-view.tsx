import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionFrame } from '@/components/common/section-frame/section-frame';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { ANNOUNCEMENT_ID, CLUB_ANNOUNCEMENTS_TEXT } from '../constants';
import type { ClubAnnouncementsViewProps } from '../types';
import { AnnouncementForm } from './announcement-form';
import { AnnouncementRow } from './announcement-row';

const styles = {
  root: 'pt-6 md:pt-10',
  register: 'before:absolute before:inset-x-0 before:top-1/2 before:h-11 before:-translate-y-1/2',
  content: 'mt-2 outline-none',
  list: 'border-border-default md:border-t',
  item: 'border-b border-border-default',
  itemPinned:
    'bg-bg-accent-subtle outline-none focus-visible:ring-2 focus-visible:ring-border-focus max-md:mb-2 max-md:rounded-[14px] max-md:border-b-0 max-md:p-4',
  itemForm: 'py-4',
  itemFormPinned: 'max-md:mb-2',
  more: 'mt-5 w-full',
} as const;

const getItemClassName = (isPinned: boolean, isUpdating: boolean): string => {
  if (isUpdating) return cn(styles.item, styles.itemForm, isPinned && styles.itemFormPinned);
  return cn(styles.item, isPinned && styles.itemPinned);
};

export function ClubAnnouncementsView({
  announcementItemList,
  isFailed,
  isRegisterable,
  isRegisterFormOpen,
  updatingAnnouncementId,
  formProps,
  expandedByAnnouncementId,
  isSubmitting,
  hasNextPage,
  isMorePending,
  onRetry,
  onRegister,
  onToggle,
  onUpdate,
  onDelete,
  onMoreClick,
}: ClubAnnouncementsViewProps) {
  const renderAnnouncementList = () => {
    if (announcementItemList === null) {
      return isFailed ? <SectionFailed onRetry={onRetry} /> : <SectionSkeleton variant="list" />;
    }
    if (announcementItemList.length === 0) return <SectionEmpty title={CLUB_ANNOUNCEMENTS_TEXT.EMPTY} />;
    return (
      <ul className={styles.list}>
        {announcementItemList.map((item) => {
          const { announcement, isPinned } = item;
          const { announcementId } = announcement;
          const isUpdating = announcementId === updatingAnnouncementId;
          return (
            <li
              key={announcementId}
              id={ANNOUNCEMENT_ID.ROW(announcementId)}
              tabIndex={isPinned ? -1 : undefined}
              className={getItemClassName(isPinned, isUpdating)}
            >
              {isUpdating && formProps !== null ? (
                <AnnouncementForm {...formProps} />
              ) : (
                <AnnouncementRow
                  {...item}
                  isExpanded={expandedByAnnouncementId[announcementId] ?? isPinned}
                  isActionDisabled={isSubmitting}
                  onToggle={() => onToggle(item)}
                  onUpdate={() => onUpdate(item)}
                  onDelete={() => onDelete(announcementId)}
                />
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <SectionFrame
      title={CLUB_ANNOUNCEMENTS_TEXT.TITLE}
      className={styles.root}
      action={
        isRegisterable && (
          <Button
            id={ANNOUNCEMENT_ID.REGISTER}
            type="button"
            variant="secondary"
            size="sm"
            className={styles.register}
            disabled={isSubmitting}
            onClick={onRegister}
          >
            {CLUB_ANNOUNCEMENTS_TEXT.REGISTER}
          </Button>
        )
      }
    >
      {isRegisterFormOpen && formProps !== null && <AnnouncementForm {...formProps} />}
      <div id={ANNOUNCEMENT_ID.LIST} tabIndex={-1} className={styles.content}>
        {renderAnnouncementList()}
        {hasNextPage && (
          <Button
            type="button"
            variant="secondary"
            className={styles.more}
            disabled={isSubmitting}
            isPending={isMorePending}
            onClick={onMoreClick}
          >
            {CLUB_ANNOUNCEMENTS_TEXT.MORE}
          </Button>
        )}
      </div>
    </SectionFrame>
  );
}
