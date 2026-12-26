import Image from 'next/image';

import { InitialAvatar } from '@/components/common/initial-avatar/initial-avatar';
import { cn } from '@/lib/utils';
import { toPublicFileUri } from '@/services/file';

interface ProfileAvatarProps {
  accountId?: number;
  nickname: string;
  profileFileId: string | null | undefined;
  className?: string;
}

const styles = {
  root: 'relative block size-8 shrink-0 overflow-hidden rounded-full',
};

export function ProfileAvatar({ accountId, nickname, profileFileId, className }: ProfileAvatarProps) {
  if (!profileFileId) return <InitialAvatar accountId={accountId} nickname={nickname} className={className} />;

  return (
    <span aria-hidden="true" className={cn(styles.root, className)}>
      <Image src={toPublicFileUri(profileFileId)} alt="" fill unoptimized className="object-cover" />
    </span>
  );
}
