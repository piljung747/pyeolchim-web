import type { AccountWithdrawalMessageBoxProps } from '../types';

const styles = {
  root: 'flex flex-col gap-2 rounded-lg bg-bg-subtle p-4 md:p-6',
  title: 'text-label-14-bold text-text-primary md:text-body-17-bold',
  messageList: 'flex flex-col gap-2',
  message: 'flex gap-2 text-body-14-regular text-text-secondary md:text-body-15-regular',
  bullet: 'w-1 shrink-0',
  messageText: 'min-w-0 flex-1',
} as const;

export function AccountWithdrawalMessageBox({ title, messageList }: AccountWithdrawalMessageBoxProps) {
  return (
    <div className={styles.root}>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.messageList}>
        {messageList.map((message) => (
          <li key={message} className={styles.message}>
            <span aria-hidden="true" className={styles.bullet}>
              ·
            </span>
            <span className={styles.messageText}>{message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
