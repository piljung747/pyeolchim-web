'use client';

import { useCallback, useState } from 'react';

import type { InviteDialogsProps } from '../types';
import { InviteCodeManageDialog } from './invite-code-manage-dialog';
import { InviteShareDialog } from './invite-share-dialog';

// 코드 관리를 닫으면 공유 팝업으로 돌아와야 하므로 공유 팝업 열림은 호출부가, 코드 관리 열림은 여기서 갖는다
export function InviteDialogs({ clubId, isInviteShareDialogOpen, onInviteShareDialogClose }: InviteDialogsProps) {
  const [isInviteCodeManageDialogOpen, setIsInviteCodeManageDialogOpen] = useState(false);
  const openInviteCodeManageDialog = useCallback(() => setIsInviteCodeManageDialogOpen(true), []);
  const closeInviteCodeManageDialog = useCallback(() => setIsInviteCodeManageDialogOpen(false), []);

  return (
    <>
      {isInviteShareDialogOpen && !isInviteCodeManageDialogOpen && (
        <InviteShareDialog
          clubId={clubId}
          onInviteCodeManageClick={openInviteCodeManageDialog}
          onClose={onInviteShareDialogClose}
        />
      )}
      {isInviteCodeManageDialogOpen && <InviteCodeManageDialog clubId={clubId} onClose={closeInviteCodeManageDialog} />}
    </>
  );
}
