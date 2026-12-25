import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

import { ChatEmpty } from '../../chat/_components/chat-empty';
import { MANAGER_CHAT_TEXT } from '../constants';
import type { ManagerChatEmptyProps } from '../types';

const styles = {
  clubMembersLink:
    'max-md:h-10 max-md:px-4 max-md:text-label-15-semibold max-md:before:absolute max-md:before:inset-x-0 max-md:before:-inset-y-0.75',
} as const;

export function ManagerChatEmpty({ clubId, memberCount, isClubClosed }: ManagerChatEmptyProps) {
  if (isClubClosed) return <ChatEmpty title={MANAGER_CHAT_TEXT.CLUB_CLOSED_EMPTY} />;
  if (memberCount > 1) return <ChatEmpty title={MANAGER_CHAT_TEXT.EMPTY} />;
  return (
    <ChatEmpty title={MANAGER_CHAT_TEXT.ALONE} description={MANAGER_CHAT_TEXT.ALONE_GUIDE} variant="managerChatAlone">
      <Button asChild variant="secondary" size="lg" className={styles.clubMembersLink}>
        <Link href={ROUTES.CLUB_MEMBERS(clubId)}>{MANAGER_CHAT_TEXT.CLUB_MEMBERS_LINK}</Link>
      </Button>
    </ChatEmpty>
  );
}
