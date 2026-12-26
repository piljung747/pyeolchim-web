import Link from 'next/link';

import { ROUTES } from '@/constants/routes';
import { INQUIRY_EMAIL } from '@/services/inquiry';

const APP_FOOTER_TEXT = {
  TERMS: '이용약관',
  PRIVACY: '개인정보 처리방침',
  SERVICE_NOTICES: '서비스 공지',
  INQUIRIES: '문의',
  TEAM: '팀 소개',
  COPYRIGHT: '© 펼침',
  BUSINESS_INFO: `상호 펼침 · 대표 홍길동 · 사업자등록번호 000-00-00000 (샘플) · 문의 메일 ${INQUIRY_EMAIL} (샘플)`,
} as const;

// 768 미만은 모바일 푸터다. 같은 글을 두 번 그리지 않고 배치만 바꿔 '© 펼침' 이 웹은 첫 줄 오른쪽, 모바일은 셋째 줄에 온다
// 글자는 그대로 두고 누르는 영역만 이웃한 링크와 아래 글에 닿기 전까지 넓힌다. 375 미만은 링크가 두 줄로 접혀 줄 사이의 절반까지만 넓힌다
const linkHitAreaClassName =
  'relative before:absolute before:-inset-x-2 before:-inset-y-1 min-[375px]:before:-top-3.75 min-[375px]:before:-bottom-3 md:before:-inset-x-3 md:before:-top-4 md:before:-bottom-2.5';

const styles = {
  root: 'flex flex-col justify-center border-t border-border-default bg-bg-page md:min-h-42',
  inner:
    'mx-auto flex w-full flex-col gap-3 px-5 pt-8 pb-10 md:grid md:max-w-380 md:grid-cols-[1fr_auto] md:items-center md:gap-x-6 md:gap-y-2.5 md:px-10 md:py-7',
  links: 'flex flex-wrap items-center gap-x-4 gap-y-2 md:gap-6',
  link: `${linkHitAreaClassName} text-label-13-medium text-text-secondary md:text-label-14-medium`,
  boldLink: `${linkHitAreaClassName} text-label-13-semibold text-text-secondary md:text-label-14-bold`,
  copyright: 'order-3 text-caption-12-regular text-text-tertiary md:order-none md:text-label-14-regular',
  businessInfo: 'order-2 text-caption-12-regular text-text-tertiary md:order-none md:col-span-2 md:text-label-14-regular',
};

// 팀 소개를 뺀 목적지는 세션 마커로 화면이 갈려, 로그인하기 전에 받은 화면이 남지 않게 미리 받지 않는다
export function AppFooter() {
  return (
    <footer className={styles.root}>
      <div className={styles.inner}>
        <nav className={styles.links}>
          <Link href={ROUTES.TERMS('TERMS_OF_SERVICE')} prefetch={false} className={styles.link}>
            {APP_FOOTER_TEXT.TERMS}
          </Link>
          <Link href={ROUTES.TERMS('PRIVACY_POLICY')} prefetch={false} className={styles.boldLink}>
            {APP_FOOTER_TEXT.PRIVACY}
          </Link>
          <Link href={ROUTES.SERVICE_NOTICES()} prefetch={false} className={styles.link}>
            {APP_FOOTER_TEXT.SERVICE_NOTICES}
          </Link>
          <Link href={ROUTES.INQUIRIES} prefetch={false} className={styles.link}>
            {APP_FOOTER_TEXT.INQUIRIES}
          </Link>
          <Link href={ROUTES.TEAM} prefetch={false} className={styles.link}>
            {APP_FOOTER_TEXT.TEAM}
          </Link>
        </nav>
        <p className={styles.copyright}>{APP_FOOTER_TEXT.COPYRIGHT}</p>
        <p className={styles.businessInfo}>{APP_FOOTER_TEXT.BUSINESS_INFO}</p>
      </div>
    </footer>
  );
}
