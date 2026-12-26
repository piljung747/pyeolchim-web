import { ExpandableRow } from '@/components/common/expandable-row/expandable-row';
import { ServiceNoticeBody } from '@/components/common/service-notice-body/service-notice-body';
import { Badge } from '@/components/ui/badge';
import { toDtTextWithYear } from '@/services/club';
import { SERVICE_NOTICE_TYPE_TEXT } from '@/services/service-notice';

import { SERVICE_NOTICES_ID, SERVICE_NOTICE_TYPE_BADGE_VARIANT, SERVICE_NOTICES_TEXT } from '../constants';
import type { ServiceNoticeRowProps } from '../types';

export function ServiceNoticeRow({ serviceNotice, isExpanded, onToggle }: ServiceNoticeRowProps) {
  const { serviceNoticeId, serviceNoticeType, serviceNoticeTitle, serviceNoticeText, publishDtm, editDtm } =
    serviceNotice;
  const publishDtText = toDtTextWithYear(publishDtm);

  return (
    <ExpandableRow
      toggleId={SERVICE_NOTICES_ID.TOGGLE(serviceNoticeId)}
      contentId={SERVICE_NOTICES_ID.CONTENT(serviceNoticeId)}
      variant="badgeTop"
      badge={
        <Badge variant={SERVICE_NOTICE_TYPE_BADGE_VARIANT[serviceNoticeType]}>
          {SERVICE_NOTICE_TYPE_TEXT[serviceNoticeType]}
        </Badge>
      }
      title={serviceNoticeTitle}
      infoText={
        editDtm === null
          ? publishDtText
          : SERVICE_NOTICES_TEXT.INFO_WITH_EDIT_DT(publishDtText, toDtTextWithYear(editDtm))
      }
      isExpanded={isExpanded}
      onToggle={onToggle}
    >
      <ServiceNoticeBody serviceNoticeText={serviceNoticeText} />
    </ExpandableRow>
  );
}
