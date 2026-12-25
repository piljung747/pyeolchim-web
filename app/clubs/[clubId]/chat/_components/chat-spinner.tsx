import { ClubFrameSpinner } from '../../_components/club-frame';

const styles = {
  root: 'flex flex-1 items-center justify-center *:pt-0',
} as const;

export function ChatSpinner() {
  return (
    <div className={styles.root}>
      <ClubFrameSpinner />
    </div>
  );
}
