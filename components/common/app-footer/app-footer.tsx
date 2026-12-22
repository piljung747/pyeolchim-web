import { DisabledLink } from '@/components/common/disabled-link/disabled-link';

const APP_FOOTER_TEXT = {
  TERMS: '이용약관',
  PRIVACY: '개인정보 처리방침',
  NOTICE: '서비스 공지',
  CONTACT: '문의',
  TEAM: '팀 소개',
  COPYRIGHT: '© 펼침',
  BUSINESS_INFO: '상호 펼침 · 대표 홍길동 · 사업자등록번호 000-00-00000 (샘플) · 문의 메일 help@pyeolchim.kr (샘플)',
} as const;

// 768 미만은 모바일 푸터다. 같은 글을 두 번 그리지 않고 배치만 바꿔 '© 펼침' 이 웹은 첫 줄 오른쪽, 모바일은 셋째 줄에 온다
const styles = {
  root: 'flex flex-col justify-center border-t border-border-default bg-bg-page md:min-h-42',
  inner:
    'mx-auto flex w-full flex-col gap-3 px-5 pt-8 pb-10 md:grid md:max-w-380 md:grid-cols-[1fr_auto] md:items-center md:gap-x-6 md:gap-y-2.5 md:px-10 md:py-7',
  links: 'flex flex-wrap items-center gap-x-4 gap-y-2 md:gap-6',
  link: 'text-label-13-medium text-text-secondary md:text-label-14-medium',
  boldLink: 'text-label-13-semibold text-text-secondary md:text-label-14-bold',
  copyright: 'order-3 text-caption-12-regular text-text-tertiary md:order-none md:text-label-14-regular',
  businessInfo: 'order-2 text-caption-12-regular text-text-tertiary md:order-none md:col-span-2 md:text-label-14-regular',
};

export function AppFooter() {
  return (
    <footer className={styles.root}>
      <div className={styles.inner}>
        <nav className={styles.links}>
          <DisabledLink className={styles.link}>{APP_FOOTER_TEXT.TERMS}</DisabledLink>
          <DisabledLink className={styles.boldLink}>{APP_FOOTER_TEXT.PRIVACY}</DisabledLink>
          <DisabledLink className={styles.link}>{APP_FOOTER_TEXT.NOTICE}</DisabledLink>
          <DisabledLink className={styles.link}>{APP_FOOTER_TEXT.CONTACT}</DisabledLink>
          <DisabledLink className={styles.link}>{APP_FOOTER_TEXT.TEAM}</DisabledLink>
        </nav>
        <p className={styles.copyright}>{APP_FOOTER_TEXT.COPYRIGHT}</p>
        <p className={styles.businessInfo}>{APP_FOOTER_TEXT.BUSINESS_INFO}</p>
      </div>
    </footer>
  );
}
