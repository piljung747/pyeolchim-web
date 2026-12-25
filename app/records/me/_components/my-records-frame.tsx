import { MY_RECORDS_TEXT } from '../constants';
import type { MyRecordsFrameProps } from '../types';
import { MyRecordTabs } from './my-record-tabs';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:pt-22 md:pb-30',
  container: 'mx-auto w-full md:max-w-360',
  title: 'mb-2 text-heading-24-bold text-text-primary md:mb-6 md:text-heading-28-bold',
  content: 'mt-6',
} as const;

export function MyRecordsFrame({ selectedTab, children }: MyRecordsFrameProps) {
  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <h1 className={styles.title}>{MY_RECORDS_TEXT.TITLE}</h1>
        <MyRecordTabs selectedTab={selectedTab} />
        <div className={styles.content}>{children}</div>
      </div>
    </main>
  );
}
