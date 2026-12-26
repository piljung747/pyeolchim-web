import { toDtText } from '@/services/club';

const YEAR_LENGTH = 4;

// 지난 버전과 예정 버전은 해를 넘기는 일이 많아 올해여도 해를 적는다
export const toEffectiveDtText = (effectiveDt: string): string =>
  `${effectiveDt.slice(0, YEAR_LENGTH)}년 ${toDtText(effectiveDt)}`;
