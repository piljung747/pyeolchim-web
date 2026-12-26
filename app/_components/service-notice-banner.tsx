import Link from 'next/link';
import { useId } from 'react';

import { XMarkIcon } from '@/components/common/icons/x-mark-icon';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/constants/routes';
import { SERVICE_NOTICE_TYPE_TEXT } from '@/services/service-notice';

import { HOME_TEXT } from '../constants';
import type { ServiceNoticeBannerProps } from '../types';

// 768 이상은 본문의 위 여백에 겹쳐 그려, 띠가 나타나거나 닫혀도 본문이 움직이지 않는다
const styles = {
  root: 'h-11 bg-bg-accent-subtle md:absolute md:inset-x-0 md:top-0 md:h-12',
  inner: 'mx-auto flex h-full w-full items-center gap-2 pr-3 pl-5 md:max-w-380 md:px-10',
  title: 'min-w-0 flex-1 truncate text-label-13-medium text-text-primary',
  detail:
    'relative shrink-0 rounded-sm text-caption-12-semibold text-text-secondary outline-none before:absolute before:-inset-x-1 before:-inset-y-3.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  // 768 미만은 화면 끝까지 12 뿐이라 누름 영역의 가로가 34 다
  close:
    'relative shrink-0 rounded-sm text-icon-primary outline-none before:absolute before:-inset-y-3.25 before:-right-3 before:-left-1 focus-visible:ring-2 focus-visible:ring-border-focus md:before:-right-5.5',
} as const;

export function ServiceNoticeBanner({ importantServiceNotice, onClose }: ServiceNoticeBannerProps) {
  const titleId = useId();
  const { serviceNoticeId, serviceNoticeType, serviceNoticeTitle } = importantServiceNotice;

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <div className={styles.inner}>
        <Badge variant="accentPoint">{SERVICE_NOTICE_TYPE_TEXT[serviceNoticeType]}</Badge>
        <p id={titleId} className={styles.title}>
          {serviceNoticeTitle}
        </p>
        <Link href={ROUTES.SERVICE_NOTICES({ serviceNoticeId })} prefetch={false} className={styles.detail}>
          {HOME_TEXT.SERVICE_NOTICE_LINK}
        </Link>
        <button type="button" aria-label={HOME_TEXT.SERVICE_NOTICE_CLOSE} className={styles.close} onClick={onClose}>
          <XMarkIcon variant="serviceNoticeBanner" />
        </button>
      </div>
    </section>
  );
}
