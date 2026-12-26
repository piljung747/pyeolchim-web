import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import { AppFooter } from '@/components/common/app-footer/app-footer';
import { AppFrame } from '@/components/common/app-frame/app-frame';
import { AppHeader } from '@/components/common/app-header/app-header';
import { OfflineBanner } from '@/components/common/offline-banner/offline-banner';
import { SESSION_MARKER_HEADER } from '@/features/auth';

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

export default async function RootLayout({ children }: { children: ReactNode }) {
  const hasSessionMarker = (await headers()).get(SESSION_MARKER_HEADER) === '1';

  return (
    <html lang="ko" className={pretendard.variable}>
      <body className={styles.body}>
        <Providers>
          <AppFrame header={<AppHeader hasSessionMarker={hasSessionMarker} />} footer={<AppFooter />}>
            <OfflineBanner />
            <div className={styles.main}>{children}</div>
          </AppFrame>
        </Providers>
      </body>
    </html>
  );
}
