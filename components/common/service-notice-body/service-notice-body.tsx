import { cn } from '@/lib/utils';

import { toServiceNoticeTextPartList, type ServiceNoticeTextPart } from './to-service-notice-text-part-list';

interface ServiceNoticeBodyProps {
  serviceNoticeText: string;
  className?: string;
}

const styles = {
  root: 'text-body-15-regular wrap-anywhere whitespace-pre-wrap text-text-primary max-md:text-body-14-regular',
  bold: 'font-semibold',
  link: 'rounded-sm text-text-brand underline outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

const renderPart = (part: ServiceNoticeTextPart, index: number) => {
  if (part.partType === 'text') return part.text;
  if (part.partType === 'bold') {
    return (
      <strong key={index} className={styles.bold}>
        {part.partList.map(renderPart)}
      </strong>
    );
  }
  return (
    <a key={index} href={part.linkUri} target="_blank" rel="noopener noreferrer" className={styles.link}>
      {part.text}
    </a>
  );
};

export function ServiceNoticeBody({ serviceNoticeText, className }: ServiceNoticeBodyProps) {
  return (
    <p className={cn(styles.root, className)}>{toServiceNoticeTextPartList(serviceNoticeText).map(renderPart)}</p>
  );
}
