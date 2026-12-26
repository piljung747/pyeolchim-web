export type ServiceNoticeTextPart =
  | { partType: 'text'; text: string }
  | { partType: 'link'; text: string; linkUri: string }
  | { partType: 'bold'; partList: ServiceNoticeTextPart[] };

const toMarkPattern = () => /\*\*([^*\r\n]+)\*\*|\[([^[\]\r\n]+)\]\(([^\s()]+)\)/g;

// 저장된 주소를 믿지 않는다. 적힌 글자 대신 브라우저가 해석한 주소를 써야 검사한 곳과 여는 곳이 갈리지 않는다
const toSafeLinkUri = (uri: string): string | null => {
  if (!URL.canParse(uri)) return null;
  const { protocol, username, password, href } = new URL(uri);
  return protocol === 'https:' && username === '' && password === '' ? href : null;
};

const toMarkPart = ([, boldText, linkText, uri]: RegExpExecArray): ServiceNoticeTextPart | null => {
  // 굵게 안에는 * 가 없어서 다시 나눠도 링크만 나온다
  if (boldText !== undefined) return { partType: 'bold', partList: toServiceNoticeTextPartList(boldText) };
  const linkUri = toSafeLinkUri(uri);
  return linkUri === null ? null : { partType: 'link', text: linkText, linkUri };
};

export function toServiceNoticeTextPartList(serviceNoticeText: string): ServiceNoticeTextPart[] {
  const markPattern = toMarkPattern();
  const partList: ServiceNoticeTextPart[] = [];
  let textStart = 0;

  const pushText = (textEnd: number) => {
    if (textEnd > textStart) partList.push({ partType: 'text', text: serviceNoticeText.slice(textStart, textEnd) });
  };

  for (let match = markPattern.exec(serviceNoticeText); match; match = markPattern.exec(serviceNoticeText)) {
    const markPart = toMarkPart(match);
    if (markPart === null) {
      // 링크가 되지 못한 글 안에도 굵게가 있을 수 있어 여는 괄호 다음부터 다시 찾는다
      markPattern.lastIndex = match.index + 1;
      continue;
    }
    pushText(match.index);
    partList.push(markPart);
    textStart = markPattern.lastIndex;
  }
  pushText(serviceNoticeText.length);
  return partList;
}
