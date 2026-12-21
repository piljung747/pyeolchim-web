import Link from 'next/link';

import { CenteredCardLayout } from '@/components/common/centered-card-layout/centered-card-layout';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { NOT_FOUND_TEXT } from '../constants';

const styles = {
  title: 'text-heading-24-bold text-text-primary',
  goHome: 'w-full',
};

// [홈으로] 의 목적지 '/' 는 middleware 가 마커 유무로 보내는 곳이 갈리므로 미리 받지 않는다
export function NotFoundView({ title = NOT_FOUND_TEXT.TITLE }: { title?: string }) {
  return (
    <CenteredCardLayout>
      <h1 className={styles.title}>{title}</h1>
      <Button asChild size="lg" className={styles.goHome}>
        <Link href={ROUTES.HOME} prefetch={false}>
          {NOT_FOUND_TEXT.GO_HOME}
        </Link>
      </Button>
    </CenteredCardLayout>
  );
}
