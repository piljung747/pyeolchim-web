import Link from 'next/link';

import { ChevronRightIcon } from '@/components/common/icons/chevron-right-icon';
import { SectionEmpty } from '@/components/common/section-empty/section-empty';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { CLUB_SEARCH_TEXT } from '../constants';
import type { ClubSearchEmptyProps } from '../types';

const styles = {
  root: 'flex flex-col items-center',
  box: 'w-full',
  clubRegister: 'mt-4 flex items-center gap-2',
  clubRegisterGuide: 'text-label-16-regular text-text-secondary',
} as const;

export function ClubSearchEmpty({ onFilterClear }: ClubSearchEmptyProps) {
  return (
    <div className={styles.root}>
      <div className={styles.box}>
        <SectionEmpty
          title={CLUB_SEARCH_TEXT.EMPTY_TITLE}
          action={
            <Button type="button" variant="secondary" onClick={onFilterClear}>
              {CLUB_SEARCH_TEXT.FILTER_CLEAR}
            </Button>
          }
        />
      </div>
      <div className={styles.clubRegister}>
        <p className={styles.clubRegisterGuide}>{CLUB_SEARCH_TEXT.CLUB_REGISTER_GUIDE}</p>
        {/* 비로그인이면 middleware 가 로그인으로 보내는 목적지라, 받은 리다이렉트가 라우터 캐시에 남지 않게 미리 받지 않는다 */}
        <Button asChild variant="link">
          <Link href={ROUTES.CLUB_REGISTER} prefetch={false}>
            {CLUB_SEARCH_TEXT.CLUB_REGISTER}
            <ChevronRightIcon />
          </Link>
        </Button>
      </div>
    </div>
  );
}
