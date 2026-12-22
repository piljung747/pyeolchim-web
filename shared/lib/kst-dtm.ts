// 서버와 같은 한국 벽시계 19자 문자열(YYYY-MM-DDTHH:mm:ss)만 다룬다. 같은 형식이라 앞뒤 비교는 문자열 비교(<)로 한다
const KST_TIME_ZONE = 'Asia/Seoul';
const MS_PER_MINUTE = 60 * 1000;

const kstDtmFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: KST_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const pad2 = (value: number): string => String(value).padStart(2, '0');

// 브라우저 시간대와 상관없이 같은 값이어야 해서 '지금' 은 이 함수로만 만든다
export const getKstNow = (): string => {
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const { type, value } of kstDtmFormat.formatToParts(new Date())) parts[type] = value;
  // 오래된 엔진은 h23 을 줘도 자정을 24 로 낸다
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return `${parts.year}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}`;
};

const toUtcMs = (dtm: string): number => {
  const [year, month, day, hour, minute, second] = dtm.split(/[-T:]/).map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, second);
};

// 한국은 일광 절약 시간이 없어서 UTC 계산 공간에서 분을 더해도 벽시계 값이 맞다
export const addMinutesToDtm = (dtm: string, minutes: number): string => {
  const shifted = new Date(toUtcMs(dtm) + minutes * MS_PER_MINUTE);
  return (
    `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}` +
    `T${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}:${pad2(shifted.getUTCSeconds())}`
  );
};

export const getMinutesBetweenDtms = (fromDtm: string, toDtm: string): number =>
  Math.floor((toUtcMs(toDtm) - toUtcMs(fromDtm)) / MS_PER_MINUTE);

// 0 이 일요일이다. YYYY-MM-DD 로 시작하는 값이면 일시도 받는다
export const getDayOfWeekIndex = (dt: string): number => {
  const [year, month, day] = dt.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};
