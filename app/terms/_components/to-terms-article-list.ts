import type { TermsArticle } from '../types';

const ARTICLE_TITLE_PATTERN = /^제\d+조/;
const LEADING_BLANK_LINES_PATTERN = /^(?:[^\S\n]*\n)+/;

// 조 사이는 화면이 간격으로 띄우므로 조의 앞뒤에 있는 빈 줄은 뺀다
const toArticleText = (lineList: readonly string[]): string =>
  lineList.join('\n').trimEnd().replace(LEADING_BLANK_LINES_PATTERN, '');

export const toTermsArticleList = (termsText: string): TermsArticle[] => {
  const articleList: { articleTitle: string | null; lineList: string[] }[] = [{ articleTitle: null, lineList: [] }];
  for (const line of termsText.split(/\r?\n/)) {
    if (ARTICLE_TITLE_PATTERN.test(line)) articleList.push({ articleTitle: line.trimEnd(), lineList: [] });
    else articleList[articleList.length - 1].lineList.push(line);
  }
  return articleList
    .map(({ articleTitle, lineList }) => ({ articleTitle, articleText: toArticleText(lineList) }))
    .filter(({ articleTitle, articleText }) => articleTitle !== null || articleText !== '');
};
