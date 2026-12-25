import { useEffect, useState } from 'react';

import { getKstNow } from '@/shared/lib/kst-dtm';

const DT_LENGTH = 10;
const TODAY_CHECK_INTERVAL_MS = 1_000;

const getToday = (): string => getKstNow().slice(0, DT_LENGTH);

// 새 메시지가 없으면 목록이 다시 그려지지 않으므로, 자정을 넘긴 오늘을 따로 다시 읽는다
export const useToday = (): string => {
  const [today, setToday] = useState(getToday);

  useEffect(() => {
    const timerId = window.setInterval(() => setToday(getToday()), TODAY_CHECK_INTERVAL_MS);
    return () => window.clearInterval(timerId);
  }, []);

  return today;
};
