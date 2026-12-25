import { SectionEmpty } from '@/components/common/section-empty/section-empty';

import { MY_RECORDS_TEXT } from '../constants';

export function MyRecordsEmpty() {
  return <SectionEmpty title={MY_RECORDS_TEXT.EMPTY} />;
}
