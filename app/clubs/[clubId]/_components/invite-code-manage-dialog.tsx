'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useToast } from '@/components/common/toast/use-toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { COMMON_MESSAGE } from '@/constants/messages';
import {
  inviteCodesQueryOptions,
  useCancelInviteCode,
  useInviteCodes,
  useRegisterInviteCode,
} from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import {
  CLUB_ERROR_CODE,
  getClubClosedMessage,
  getErrorCode,
  toMemberNickname,
  toTmText,
  type InviteCodeResponse,
} from '@/services/club';

import { INVITE_CODE_MANAGE_DIALOG_TEXT } from '../constants';
import type { InviteCodeManageDialogProps } from '../types';
import { InviteCodeRow } from './invite-code-row';

type InviteCodeTab = 'unused' | 'used' | 'ended';

const DTM_PATTERN = /^\d{4}-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

const styles = {
  content: 'w-140',
  description: 'text-body-14-regular text-text-secondary',
  registerGroup: 'flex flex-col gap-2',
  registerRow: 'flex items-center gap-3',
  guide: 'text-label-13-regular text-text-tertiary',
  tabs: 'gap-5',
  list: 'flex flex-col',
  empty: 'py-8 text-center text-body-14-regular text-text-tertiary',
};

// 서버 일시는 오프셋 없는 서울 시각이라 Date 로 바꾸면 보는 기기의 시간대로 밀린다. 글자 그대로 읽는다
const parseDtm = (dtm: string | null) => {
  const match = dtm === null ? null : DTM_PATTERN.exec(dtm);
  if (!match) return null;
  const [month, day] = match.slice(1, 3).map(Number);
  return { month, day, tm: `${match[3]}:${match[4]}` };
};

const toDtText = (dtm: string | null): string | null => {
  const parsed = parseDtm(dtm);
  return parsed && INVITE_CODE_MANAGE_DIALOG_TEXT.DT(parsed.month, parsed.day);
};

const toDtmText = (dtm: string | null): string | null => {
  const parsed = parseDtm(dtm);
  return parsed && `${INVITE_CODE_MANAGE_DIALOG_TEXT.DT(parsed.month, parsed.day)} ${toTmText(parsed.tm)}`;
};

const joinInfo = (partList: (string | null)[]): string =>
  partList.filter((part): part is string => part !== null).join(INVITE_CODE_MANAGE_DIALOG_TEXT.INFO_SEPARATOR);

const toUnusedInfo = ({ registerNickname, expiresInDays }: InviteCodeResponse): string =>
  joinInfo([INVITE_CODE_MANAGE_DIALOG_TEXT.REGISTER_NICKNAME(toMemberNickname(registerNickname)), expiresInDays === null ? null : INVITE_CODE_MANAGE_DIALOG_TEXT.EXPIRES_IN_DAYS(expiresInDays)]);

const toUsedInfo = ({ useNickname, useDtm, registerNickname }: InviteCodeResponse): string =>
  joinInfo([
    toMemberNickname(useNickname),
    toDtmText(useDtm),
    INVITE_CODE_MANAGE_DIALOG_TEXT.REGISTER_NICKNAME(toMemberNickname(registerNickname)),
  ]);

const toEndedInfo = ({ inviteCodeStat, endDtm }: InviteCodeResponse): string =>
  joinInfo([inviteCodeStat === 'CANCELLED' ? INVITE_CODE_MANAGE_DIALOG_TEXT.CANCELLED : INVITE_CODE_MANAGE_DIALOG_TEXT.EXPIRED, toDtText(endDtm)]);

export function InviteCodeManageDialog({
  clubId,
  isClubClosed = false,
  onClose,
  onFocusReturn,
}: InviteCodeManageDialogProps) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const inviteCodes = useInviteCodes(clubId);
  const registerInviteCode = useRegisterInviteCode();
  const cancelInviteCode = useCancelInviteCode();
  const [tab, setTab] = useState<InviteCodeTab>('unused');

  const failedDtm =
    inviteCodes.isError && inviteCodes.data === undefined && !isUnauthorizedError(inviteCodes.error)
      ? inviteCodes.errorUpdatedAt
      : 0;

  useEffect(() => {
    if (failedDtm === 0) return;
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    onClose();
  }, [failedDtm, showToast, onClose]);

  if (!inviteCodes.data) return null;

  const {
    unusedInviteCodeCount,
    maxUnusedInviteCodeCount,
    unusedInviteCodeList,
    usedInviteCodeList,
    endedInviteCodeList,
  } = inviteCodes.data;
  const isUnusedInviteCodeCountExceeded = unusedInviteCodeCount >= maxUnusedInviteCodeCount;

  const copyInviteCode = (inviteCode: string) =>
    navigator.clipboard.writeText(inviteCode).then(
      () => showToast({ message: INVITE_CODE_MANAGE_DIALOG_TEXT.INVITE_CODE_COPIED }),
      () => showToast({ message: COMMON_MESSAGE.REQ_FAILED })
    );

  const handleInviteCodeRegister = () =>
    registerInviteCode.mutate(clubId, {
      onSuccess: () => {
        setTab('unused');
        showToast({ message: INVITE_CODE_MANAGE_DIALOG_TEXT.INVITE_CODE_REGISTERED });
      },
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        if (getErrorCode(error) === CLUB_ERROR_CODE.UNUSED_INVITE_CODE_COUNT_EXCEEDED) {
          void inviteCodes.refetch();
          return;
        }
        showToast({ message: getClubClosedMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
      },
    });

  const handleInviteCodeUsedBeforeCancel = (inviteCodeId: number) => {
    const refreshed = queryClient.getQueryData(inviteCodesQueryOptions(clubId).queryKey);
    const usedInviteCode = refreshed?.usedInviteCodeList.find((code) => code.inviteCodeId === inviteCodeId);
    if (usedInviteCode === undefined) return;
    showToast({
      message: INVITE_CODE_MANAGE_DIALOG_TEXT.INVITE_CODE_USED_BEFORE_CANCEL(toMemberNickname(usedInviteCode.useNickname)),
    });
  };

  const handleInviteCodeCancel = (inviteCodeId: number) =>
    cancelInviteCode.mutate(
      { clubId, inviteCodeId },
      {
        onSuccess: () => showToast({ message: INVITE_CODE_MANAGE_DIALOG_TEXT.INVITE_CODE_CANCELLED }),
        onError: (error) => {
          if (isUnauthorizedError(error)) return;
          const code = getErrorCode(error);
          if (code === CLUB_ERROR_CODE.INVITE_CODE_USED) return handleInviteCodeUsedBeforeCancel(inviteCodeId);
          if (code === CLUB_ERROR_CODE.INVITE_CODE_EXPIRED) return;
          if (code === CLUB_ERROR_CODE.INVITE_CODE_NOT_FOUND) {
            void inviteCodes.refetch();
            return;
          }
          showToast({ message: getClubClosedMessage(error) ?? COMMON_MESSAGE.REQ_FAILED });
        },
      }
    );

  const handleCloseAutoFocus = (event: Event) => {
    if (onFocusReturn === undefined) return;
    event.preventDefault();
    onFocusReturn();
  };

  const handleTabChange = (value: string) => {
    if (value === 'unused' || value === 'used' || value === 'ended') setTab(value);
  };

  const isCancelPending = (inviteCodeId: number) =>
    cancelInviteCode.isPending && cancelInviteCode.variables?.inviteCodeId === inviteCodeId;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={styles.content}
        onCloseAutoFocus={handleCloseAutoFocus}
        {...(isClubClosed && { 'aria-describedby': undefined })}
      >
        <DialogHeader closeLabel={INVITE_CODE_MANAGE_DIALOG_TEXT.CLOSE}>
          <DialogTitle>{INVITE_CODE_MANAGE_DIALOG_TEXT.TITLE}</DialogTitle>
        </DialogHeader>
        {!isClubClosed && (
          <>
            <DialogDescription className={styles.description}>{INVITE_CODE_MANAGE_DIALOG_TEXT.DESCRIPTION}</DialogDescription>
            <div className={styles.registerGroup}>
              <div className={styles.registerRow}>
                <Button
                  type="button"
                  disabled={isUnusedInviteCodeCountExceeded}
                  isPending={registerInviteCode.isPending}
                  onClick={handleInviteCodeRegister}
                >
                  {INVITE_CODE_MANAGE_DIALOG_TEXT.INVITE_CODE_REGISTER}
                </Button>
                <p className={styles.guide}>{INVITE_CODE_MANAGE_DIALOG_TEXT.UNUSED_INVITE_CODE_COUNT(unusedInviteCodeCount, maxUnusedInviteCodeCount)}</p>
              </div>
              {isUnusedInviteCodeCountExceeded && (
                <p className={styles.guide}>{INVITE_CODE_MANAGE_DIALOG_TEXT.UNUSED_INVITE_CODE_COUNT_EXCEEDED(maxUnusedInviteCodeCount)}</p>
              )}
            </div>
          </>
        )}
        <Tabs value={tab} onValueChange={handleTabChange} className={styles.tabs}>
          <TabsList>
            <TabsTrigger value="unused">{INVITE_CODE_MANAGE_DIALOG_TEXT.TAB_UNUSED}</TabsTrigger>
            <TabsTrigger value="used">{INVITE_CODE_MANAGE_DIALOG_TEXT.TAB_USED}</TabsTrigger>
            <TabsTrigger value="ended">{INVITE_CODE_MANAGE_DIALOG_TEXT.TAB_ENDED}</TabsTrigger>
          </TabsList>
          <TabsContent value="unused">
            {unusedInviteCodeList.length === 0 ? (
              <p className={styles.empty}>{INVITE_CODE_MANAGE_DIALOG_TEXT.UNUSED_EMPTY}</p>
            ) : (
              <ul className={styles.list}>
                {unusedInviteCodeList.map((inviteCode) => (
                  <InviteCodeRow
                    key={inviteCode.inviteCodeId}
                    inviteCode={inviteCode.inviteCode}
                    info={toUnusedInfo(inviteCode)}
                    onCopy={isClubClosed ? undefined : () => void copyInviteCode(inviteCode.inviteCode)}
                    onCancel={isClubClosed ? undefined : () => handleInviteCodeCancel(inviteCode.inviteCodeId)}
                    isCancelPending={isCancelPending(inviteCode.inviteCodeId)}
                  />
                ))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="used">
            {usedInviteCodeList.length === 0 ? (
              <p className={styles.empty}>{INVITE_CODE_MANAGE_DIALOG_TEXT.USED_EMPTY}</p>
            ) : (
              <ul className={styles.list}>
                {usedInviteCodeList.map((inviteCode) => (
                  <InviteCodeRow
                    key={inviteCode.inviteCodeId}
                    inviteCode={inviteCode.inviteCode}
                    info={toUsedInfo(inviteCode)}
                  />
                ))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="ended">
            {endedInviteCodeList.length === 0 ? (
              <p className={styles.empty}>{INVITE_CODE_MANAGE_DIALOG_TEXT.ENDED_EMPTY}</p>
            ) : (
              <ul className={styles.list}>
                {endedInviteCodeList.map((inviteCode) => (
                  <InviteCodeRow
                    key={inviteCode.inviteCodeId}
                    inviteCode={inviteCode.inviteCode}
                    info={toEndedInfo(inviteCode)}
                    isEnded
                  />
                ))}
              </ul>
            )}
          </TabsContent>
        </Tabs>
        <Button type="button" variant="secondary" size="lg" onClick={onClose}>
          {INVITE_CODE_MANAGE_DIALOG_TEXT.CLOSE}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
