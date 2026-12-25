import { Button } from '@/components/ui/button';
import { useReturnFocus } from '@/hooks/use-return-focus';

import { CHAT_ID, CHAT_TEXT } from '../constants';
import type { ChatReenterSectionProps } from '../types';
import { ChatEmpty } from './chat-empty';

export function ChatReenterSection({ isPending, onReenter }: ChatReenterSectionProps) {
  const rememberReenterButton = useReturnFocus(isPending, () => {});

  return (
    <ChatEmpty title={CHAT_TEXT.LEFT} description={CHAT_TEXT.LEFT_GUIDE}>
      <Button
        id={CHAT_ID.REENTER}
        type="button"
        isPending={isPending}
        onClick={(event) => {
          rememberReenterButton(event);
          onReenter();
        }}
      >
        {CHAT_TEXT.REENTER}
      </Button>
    </ChatEmpty>
  );
}
