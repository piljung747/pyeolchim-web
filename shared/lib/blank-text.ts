// 서버의 공백 판정과 같은 집합이다. trim 은 폭 없는 공백과 한글 채움 문자를 지우지 않아 보이지 않는 글이 올라간다
const BLANK_TEXT_PATTERN = /^[\p{Z}\p{Cc}\p{Cf}\u115F\u1160\u3164\uFFA0\u2800]*$/u;

export const isBlankText = (text: string): boolean => BLANK_TEXT_PATTERN.test(text);

export const trimText = (text: string): string => (isBlankText(text) ? '' : text.trim());
