import { cn } from '@/lib/utils';

interface InitialAvatarProps {
  // 계정 ID 를 모르는 자리는 빼고 넘기며, 그때 색은 닉네임 첫 글자의 코드로 고른다
  accountId?: number;
  nickname: string;
  className?: string;
}

// Tailwind 는 소스의 완성된 클래스 문자열만 읽으므로 색 번호마다 클래스를 통째로 적어 둔다
const AVATAR_COLOR_CLASSES = [
  'bg-avatar-bg-1 text-avatar-text-1',
  'bg-avatar-bg-2 text-avatar-text-2',
  'bg-avatar-bg-3 text-avatar-text-3',
  'bg-avatar-bg-4 text-avatar-text-4',
  'bg-avatar-bg-5 text-avatar-text-5',
] as const;

const styles = {
  root: 'flex size-8 shrink-0 items-center justify-center rounded-full text-label-15-semibold',
};

export function InitialAvatar({ accountId, nickname, className }: InitialAvatarProps) {
  const colorKey = accountId ?? nickname.codePointAt(0) ?? 0;
  return (
    <span
      aria-hidden="true"
      className={cn(styles.root, AVATAR_COLOR_CLASSES[colorKey % AVATAR_COLOR_CLASSES.length], className)}
    >
      {Array.from(nickname)[0]}
    </span>
  );
}
