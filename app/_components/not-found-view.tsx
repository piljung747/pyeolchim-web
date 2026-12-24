import Link from 'next/link';

import { CenteredCardLayout } from '@/components/common/centered-card-layout/centered-card-layout';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { NOT_FOUND_TEXT } from '../constants';
import type { NotFoundViewProps } from '../types';

const styles = {
  layout: 'px-5',
  title: 'text-heading-24-bold break-keep wrap-break-word text-text-primary',
  action: 'w-full',
};

// [홈으로] 의 목적지 '/' 는 middleware 가 마커 유무로 보내는 곳이 갈리므로 미리 받지 않는다
export function NotFoundView({ title = NOT_FOUND_TEXT.TITLE, action }: NotFoundViewProps) {
  return (
    <CenteredCardLayout className={styles.layout}>
      <h1 className={styles.title}>{title}</h1>
      <Button asChild size="lg" className={styles.action}>
        {action ? (
          <Link href={action.href}>{action.label}</Link>
        ) : (
          <Link href={ROUTES.HOME} prefetch={false}>
            {NOT_FOUND_TEXT.GO_HOME}
          </Link>
        )}
      </Button>
    </CenteredCardLayout>
  );
}
