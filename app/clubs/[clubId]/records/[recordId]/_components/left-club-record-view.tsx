import Link from 'next/link';

import { ChevronLeftIcon } from '@/components/common/icons/chevron-left-icon';
import { ROUTES } from '@/constants/routes';
import { RECORD_TYPE_TEXT } from '@/services/record';

import { LEFT_CLUB_RECORD_TEXT, RECORD_TEXT } from '../constants';
import type { LeftClubRecordViewProps } from '../types';
import { LeftClubRecordBanner } from './left-club-record-banner';
import { LeftClubRecordQuestionBox } from './left-club-record-question-box';
import { RecordBody } from './record-body';
import { RecordMobileHeader } from './record-mobile-header';
import { RecordQuestionSection } from './record-question-section';

const styles = {
  root: 'flex flex-col md:gap-6',
  back: 'relative flex items-center gap-1 self-start rounded-sm text-body-14-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3 focus-visible:ring-2 focus-visible:ring-border-focus max-md:hidden',
  backIcon: 'shrink-0 text-icon-secondary',
  record: 'flex flex-col gap-6 max-md:gap-3.5 max-md:px-5 max-md:py-6',
  meetingTitle: 'text-body-14-medium wrap-anywhere text-text-secondary max-md:hidden',
} as const;

export function LeftClubRecordView({ leftClubRecord, accountId, nickname }: LeftClubRecordViewProps) {
  const { clubName, meetingNo, bookTitle, recordType, myself, questionList } = leftClubRecord;
  const meetingTitle = RECORD_TEXT.MEETING_TITLE(meetingNo, bookTitle);
  const recordTypeText = RECORD_TYPE_TEXT[recordType];

  return (
    <div className={styles.root}>
      <RecordMobileHeader
        title={meetingTitle}
        backHref={ROUTES.MY_RECORDS}
        backLabel={LEFT_CLUB_RECORD_TEXT.BACK_LABEL}
      />
      <Link href={ROUTES.MY_RECORDS} className={styles.back}>
        <ChevronLeftIcon variant="recordContent" className={styles.backIcon} />
        {LEFT_CLUB_RECORD_TEXT.BACK}
      </Link>
      <LeftClubRecordBanner clubName={clubName} />
      <div className={styles.record}>
        <h1 className="sr-only">
          {myself
            ? RECORD_TEXT.TITLE(nickname, recordTypeText)
            : LEFT_CLUB_RECORD_TEXT.FORMER_CLUB_MEMBER_TITLE(recordTypeText)}
        </h1>
        <p className={styles.meetingTitle}>{meetingTitle}</p>
        <RecordBody
          recordType={recordType}
          accountId={myself ? accountId : undefined}
          nickname={myself ? LEFT_CLUB_RECORD_TEXT.MY_NICKNAME(nickname) : LEFT_CLUB_RECORD_TEXT.FORMER_CLUB_MEMBER}
          recordDtm={leftClubRecord.recordDtm}
          quoteText={leftClubRecord.quoteText}
          quotePageNo={leftClubRecord.quotePageNo}
          recordText={leftClubRecord.recordText}
        />
      </div>
      {recordType === 'PRESENTATION' && (
        <RecordQuestionSection questionCount={questionList.length} isClubMemberOnlyTextVisible={false}>
          {questionList.map((question) => (
            <LeftClubRecordQuestionBox
              key={question.questionId}
              question={question}
              accountId={accountId}
              nickname={nickname}
            />
          ))}
        </RecordQuestionSection>
      )}
    </div>
  );
}
