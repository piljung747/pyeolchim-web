import type { TermsTextBoxProps } from '../types';
import { toTermsArticleList } from './to-terms-article-list';

const styles = {
  root: 'flex flex-col gap-4.5 md:gap-6 md:rounded-lg md:border md:border-border-default md:p-8',
  article: 'flex flex-col gap-1.5 md:gap-2',
  title: 'text-label-16-bold wrap-anywhere text-text-primary md:text-body-17-bold',
  text: 'text-body-14-regular wrap-anywhere whitespace-pre-wrap text-text-secondary md:text-body-15-regular',
} as const;

export function TermsTextBox({ termsText }: TermsTextBoxProps) {
  return (
    <div className={styles.root}>
      {toTermsArticleList(termsText).map(({ articleTitle, articleText }, index) => (
        <div key={index} className={styles.article}>
          {articleTitle !== null && <h2 className={styles.title}>{articleTitle}</h2>}
          {articleText !== '' && <p className={styles.text}>{articleText}</p>}
        </div>
      ))}
    </div>
  );
}
