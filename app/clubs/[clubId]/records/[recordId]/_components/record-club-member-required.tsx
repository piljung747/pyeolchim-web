import { NotFoundView } from '../../../../../_components/not-found-view';
import { ClubFrameMobileHeader } from '../../../_components/club-frame';
import { CLUB_FRAME_TEXT } from '../../../constants';
import type { RecordClubMemberRequiredProps } from '../types';

export function RecordClubMemberRequired({ clubId }: RecordClubMemberRequiredProps) {
  return (
    <>
      <ClubFrameMobileHeader clubId={clubId} />
      <NotFoundView title={CLUB_FRAME_TEXT.CLUB_MEMBER_REQUIRED} />
    </>
  );
}
