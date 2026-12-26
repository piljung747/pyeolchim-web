import { SERVICE_INTRODUCTION_FAQ_LIST } from '../constants';
import { ExampleClubSection } from './example-club-section';
import { FaqSection } from './faq-section';
import { HomeBanner } from './home-banner';
import { UsageSection } from './usage-section';

const styles = {
  main: 'flex-1 bg-bg-page px-5 pt-6 pb-12 md:px-10 md:py-22.5',
  container: 'mx-auto flex w-full flex-col gap-12 md:max-w-360 md:gap-22.5',
} as const;

export function ServiceIntroductionView() {
  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <HomeBanner />
        <ExampleClubSection />
        <UsageSection />
        <FaqSection faqList={SERVICE_INTRODUCTION_FAQ_LIST} />
      </div>
    </main>
  );
}
