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

const styles = {
  root: 'flex min-h-42 flex-col justify-center border-t border-border-default bg-bg-page',
  inner: 'mx-auto flex w-full max-w-360 flex-col gap-2.5 py-7',
  firstRow: 'flex flex-wrap items-center justify-between gap-6',
  links: 'flex flex-wrap items-center gap-6',
  link: 'text-label-14-medium text-text-secondary',
  boldLink: 'text-label-14-bold text-text-secondary',
  copyright: 'text-label-14-regular text-text-tertiary',
  businessInfo: 'text-label-14-regular text-text-tertiary',
};

export function AppFooter() {
  return (
    <footer className={styles.root}>
      <div className={styles.inner}>
        <div className={styles.firstRow}>
          <nav className={styles.links}>
            <DisabledLink className={styles.link}>{APP_FOOTER_TEXT.TERMS}</DisabledLink>
            <DisabledLink className={styles.boldLink}>{APP_FOOTER_TEXT.PRIVACY}</DisabledLink>
            <DisabledLink className={styles.link}>{APP_FOOTER_TEXT.NOTICE}</DisabledLink>
            <DisabledLink className={styles.link}>{APP_FOOTER_TEXT.CONTACT}</DisabledLink>
            <DisabledLink className={styles.link}>{APP_FOOTER_TEXT.TEAM}</DisabledLink>
          </nav>
          <p className={styles.copyright}>{APP_FOOTER_TEXT.COPYRIGHT}</p>
        </div>
        <p className={styles.businessInfo}>{APP_FOOTER_TEXT.BUSINESS_INFO}</p>
      </div>
    </footer>
  );
}
