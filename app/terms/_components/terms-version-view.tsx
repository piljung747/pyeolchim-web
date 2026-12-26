import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SectionSkeleton } from '@/components/common/section-skeleton/section-skeleton';

import type { TermsVersionViewProps } from '../types';
import { ChangeSummaryBox } from './change-summary-box';
import { ScheduledTermsVersionBanner } from './scheduled-terms-version-banner';
import { TermsTextBox } from './terms-text-box';
import { TermsVersionSelect } from './terms-version-select';

const styles = {
  root: 'flex flex-col gap-5 max-md:px-5 md:gap-6',
} as const;

export function TermsVersionView({
  termsVersionList,
  selectedTermsVersion,
  scheduledTermsVersion,
  termsVersion,
  isTermsVersionsFailed,
  isTermsVersionFailed,
  changeSummaryRef,
  onTermsVersionSelect,
  onScheduledTermsVersionClick,
  onTermsVersionsRetry,
  onTermsVersionRetry,
}: TermsVersionViewProps) {
  if (termsVersionList === null || selectedTermsVersion === null) {
    return (
      <div className={styles.root}>
        {isTermsVersionsFailed ? <SectionFailed onRetry={onTermsVersionsRetry} /> : <SectionSkeleton variant="card" />}
      </div>
    );
  }

  const isScheduledSelected = selectedTermsVersion.termsVersionStat === 'SCHEDULED';

  return (
    <div className={styles.root}>
      {scheduledTermsVersion !== null && (
        <ScheduledTermsVersionBanner
          effectiveDt={scheduledTermsVersion.effectiveDt}
          isSelected={scheduledTermsVersion.termsVersionId === selectedTermsVersion.termsVersionId}
          onClick={onScheduledTermsVersionClick}
        />
      )}
      <TermsVersionSelect
        termsVersionList={termsVersionList}
        selectedTermsVersionId={selectedTermsVersion.termsVersionId}
        onTermsVersionSelect={onTermsVersionSelect}
      />
      {termsVersion !== null ? (
        <>
          {isScheduledSelected && termsVersion.changeSummary !== null && (
            <ChangeSummaryBox changeSummary={termsVersion.changeSummary} boxRef={changeSummaryRef} />
          )}
          <TermsTextBox termsText={termsVersion.termsText} />
        </>
      ) : isTermsVersionFailed ? (
        <SectionFailed onRetry={onTermsVersionRetry} />
      ) : (
        <SectionSkeleton key={selectedTermsVersion.termsVersionId} variant="card" />
      )}
    </div>
  );
}
