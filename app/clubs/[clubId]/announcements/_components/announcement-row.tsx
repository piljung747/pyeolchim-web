import { ChevronDownIcon } from '@/components/common/icons/chevron-down-icon';
import { Badge } from '@/components/ui/badge';
import { useIsMobile } from '@/hooks/use-is-mobile';
import { cn } from '@/lib/utils';
import { toDtTextWithYear, toMemberNickname } from '@/services/club';

import { ANNOUNCEMENT_ID, CLUB_ANNOUNCEMENTS_TEXT } from '../constants';
import type { AnnouncementRowProps } from '../types';

// 나란한 두 버튼의 누르는 영역은 간격(12, 768 미만은 14)의 가운데에서 만난다
const styles = {
  toggle:
    'flex w-full items-center gap-2.5 px-6 py-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-inset max-md:gap-3 max-md:px-0 max-md:py-4',
  toggleExpanded: 'pb-3 max-md:pb-3',
  textGroup: 'flex min-w-0 flex-1 items-center gap-2.5 max-md:flex-col max-md:items-start max-md:gap-0.5',
  title: 'min-w-0 flex-1 text-label-16-semibold wrap-anywhere text-text-primary max-md:flex-none max-md:text-label-15-semibold',
  meta: 'shrink-0 text-label-13-regular text-text-tertiary max-md:text-caption-12-regular',
  chevron: 'shrink-0 text-icon-secondary',
  chevronExpanded: 'rotate-180',
  content: 'flex flex-col gap-3 px-6 pb-5 max-md:px-0 max-md:pb-4',
  announcementText:
    'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-14-regular',
  actions: 'flex gap-3 max-md:gap-3.5',
  action:
    'relative rounded-sm text-label-13-medium text-text-secondary outline-none before:absolute before:-top-2.5 before:-bottom-4.25 focus-visible:ring-2 focus-visible:ring-border-focus disabled:text-text-disabled max-md:text-label-13-semibold',
  update: 'before:-right-1.5 before:-left-3.5 max-md:before:-right-1.75',
  delete: 'before:-right-3.5 before:-left-1.5 max-md:before:-left-1.75',
  // 카드는 본문과 버튼의 간격이 8 이라, 누르는 영역이 본문을 덮지 않게 위를 줄이고 아래를 늘린다
  cardAction: 'before:-top-2 before:-bottom-4.75',
  card: 'flex flex-col gap-2',
  cardHead: 'flex items-center justify-between gap-2',
  cardTitle: 'text-label-16-bold wrap-anywhere text-text-primary',
} as const;

export function AnnouncementRow({
  announcement,
  isPinned,
  isExpanded,
  isActionDisabled,
  onToggle,
  onUpdate,
  onDelete,
}: AnnouncementRowProps) {
  const isCard = useIsMobile() && isPinned;
  const { announcementId, announcementTitle, announcementText, nickname, announcementDtm, writable } = announcement;
  const metaText = CLUB_ANNOUNCEMENTS_TEXT.META(toMemberNickname(nickname), toDtTextWithYear(announcementDtm));

  const text = <p className={styles.announcementText}>{announcementText}</p>;
  const actions = writable && (
    <div className={styles.actions}>
      <button
        id={ANNOUNCEMENT_ID.UPDATE(announcementId)}
        type="button"
        className={cn(styles.action, styles.update, isCard && styles.cardAction)}
        disabled={isActionDisabled}
        onClick={onUpdate}
      >
        {CLUB_ANNOUNCEMENTS_TEXT.UPDATE}
      </button>
      <button
        id={ANNOUNCEMENT_ID.DELETE(announcementId)}
        type="button"
        className={cn(styles.action, styles.delete, isCard && styles.cardAction)}
        disabled={isActionDisabled}
        onClick={onDelete}
      >
        {CLUB_ANNOUNCEMENTS_TEXT.DELETE}
      </button>
    </div>
  );

  if (isCard) {
    return (
      <div className={styles.card}>
        <div className={styles.cardHead}>
          <Badge variant="accentPoint">{CLUB_ANNOUNCEMENTS_TEXT.PINNED}</Badge>
          <p className={styles.meta}>{metaText}</p>
        </div>
        <p className={styles.cardTitle}>{announcementTitle}</p>
        {text}
        {actions}
      </div>
    );
  }

  return (
    <>
      <button
        id={ANNOUNCEMENT_ID.TOGGLE(announcementId)}
        type="button"
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? ANNOUNCEMENT_ID.CONTENT(announcementId) : undefined}
        className={cn(styles.toggle, isExpanded && styles.toggleExpanded)}
        onClick={onToggle}
      >
        {isPinned && <Badge variant="accentSubtle">{CLUB_ANNOUNCEMENTS_TEXT.PINNED}</Badge>}
        <span className={styles.textGroup}>
          <span className={styles.title}>{announcementTitle}</span>
          <span className={styles.meta}>{metaText}</span>
        </span>
        <ChevronDownIcon
          variant="removedMemberSection"
          className={cn(styles.chevron, isExpanded && styles.chevronExpanded)}
        />
      </button>
      {isExpanded && (
        <div id={ANNOUNCEMENT_ID.CONTENT(announcementId)} className={styles.content}>
          {text}
          {actions}
        </div>
      )}
    </>
  );
}
