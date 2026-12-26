import { useId } from 'react';

import { OPEN_SOURCE_LICENSE_LIST, TERMS_TEXT } from '../constants';

// 두 링크는 바로 위가 글이라 누르는 영역을 아래로만, 다음 항목에 닿기 전까지 넓힌다
const styles = {
  root: 'flex flex-col gap-4.5 border-t border-border-default pt-6 max-md:mx-5 max-md:mt-7 max-md:mb-10 md:gap-6',
  title: 'text-label-16-bold text-text-primary md:text-body-17-bold',
  list: 'flex flex-col gap-4.5 md:gap-6',
  item: 'flex flex-col text-body-14-regular text-text-secondary md:text-body-15-regular',
  library: 'text-text-primary',
  linkRow: 'flex flex-wrap gap-x-4',
  link: 'relative self-start rounded-sm before:absolute before:inset-x-0 before:top-0 before:-bottom-4.5 md:before:-bottom-5.25 wrap-anywhere underline outline-none focus-visible:ring-2 focus-visible:ring-border-focus',
} as const;

export function OpenSourceLicenseSection() {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={styles.root}>
      <h2 id={titleId} className={styles.title}>
        {TERMS_TEXT.OPEN_SOURCE_LICENSE}
      </h2>
      <ul className={styles.list}>
        {OPEN_SOURCE_LICENSE_LIST.map(({ libraryName, libraryVersion, licenseName, sourceUri, licenseTextUri, usageText }) => (
          <li key={libraryName} className={styles.item}>
            <p className={styles.library}>{`${libraryName} ${libraryVersion} · ${licenseName}`}</p>
            {usageText !== undefined && <p>{usageText}</p>}
            <div className={styles.linkRow}>
              <a
                href={licenseTextUri}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${libraryName} ${TERMS_TEXT.LICENSE_TEXT_VIEW}`}
                className={styles.link}
              >
                {TERMS_TEXT.LICENSE_TEXT_VIEW}
              </a>
              <a href={sourceUri} target="_blank" rel="noopener noreferrer" className={styles.link}>
                {sourceUri}
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
