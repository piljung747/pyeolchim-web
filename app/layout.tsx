import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import { AppFooter } from '@/components/common/app-footer/app-footer';
import { AppHeader } from '@/components/common/app-header/app-header';
import { OfflineBanner } from '@/components/common/offline-banner/offline-banner';

import { Providers } from './providers';
import './globals.css';

const pretendard = localFont({
  src: './fonts/pretendard/PretendardVariable.woff2',
  weight: '45 920',
  display: 'swap',
  variable: '--font-pretendard',
});

export const metadata: Metadata = {
  title: 'pyeolchim-web',
};

const styles = {
  body: 'flex min-h-dvh flex-col',
  main: 'flex flex-1 flex-col',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={pretendard.variable}>
      <body className={styles.body}>
        <Providers>
          <AppHeader />
          <OfflineBanner />
          <div className={styles.main}>{children}</div>
          <AppFooter />
        </Providers>
      </body>
    </html>
  );
}
