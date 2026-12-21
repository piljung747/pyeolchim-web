'use client';

import Script from 'next/script';
import { useEffect } from 'react';

import { KakaoSymbolIcon } from '@/components/common/icons/kakao-symbol-icon';
import { XMarkIcon } from '@/components/common/icons/x-mark-icon';
import { useToast } from '@/components/common/toast/use-toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { COMMON_MESSAGE } from '@/constants/messages';
import { ROUTES } from '@/constants/routes';
import {
  useInviteCodes,
  useInviteLink,
  usePublicClubInvite,
  useRegisterInviteCode,
} from '@/hooks/queries/club/use-club-queries';
import { isUnauthorizedError } from '@/services/auth';
import { CLUB_ERROR_CODE, getErrorCode, toClubImageProps } from '@/services/club';
import {
  KAKAO_JAVASCRIPT_KEY,
  KAKAO_SDK_INTEGRITY,
  KAKAO_SDK_SCRIPT_ID,
  KAKAO_SDK_URI,
  initKakaoSdk,
  sendKakaoShare,
} from '@/shared/lib/kakao/kakao-share';

import { INVITE_SHARE_DIALOG_TEXT } from '../constants';
import type { InviteShareDialogProps } from '../types';

const INVITE_LINK_INPUT_ID = 'invite-share-invite-link';

const styles = {
  content: 'w-130 gap-6 p-8',
  header: 'flex items-start gap-3',
  close:
    'relative flex shrink-0 items-center rounded-sm text-text-secondary outline-none before:absolute before:-inset-2.5 focus-visible:ring-2 focus-visible:ring-border-focus',
  section: 'flex flex-col gap-2',
  label: 'text-body-14-semibold text-text-primary',
  row: 'flex items-center gap-2',
  inviteLink: 'truncate',
  inviteCodeBox:
    'flex h-16 min-w-0 flex-1 items-center justify-center rounded-[10px] bg-bg-subtle text-heading-28-bold text-text-primary',
  inviteCodeEmpty: 'text-body-14-regular text-text-tertiary',
  guide: 'text-label-13-regular text-text-tertiary',
  actions: 'flex gap-2',
  smallButton: 'before:absolute before:inset-x-0 before:-inset-y-1.5',
  footer: 'flex flex-col items-center gap-2 pt-2',
  kakao:
    'relative flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-social-kakao-container px-5 text-label-16-semibold text-social-kakao-label outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2',
};

const toAbsoluteUri = (src: unknown): string => (typeof src === 'string' ? new URL(src, window.location.origin).href : '');

export function InviteShareDialog({ clubId, onInviteCodeManageClick, onClose }: InviteShareDialogProps) {
  const { showToast } = useToast();
  const inviteLink = useInviteLink(clubId);
  const inviteLinkToken = inviteLink.data?.inviteLinkToken;
  // 모임 조회 응답에는 모임장 닉네임과 가입 승인 여부가 없어서, 링크를 받은 사람이 보는 초대 정보를 그대로 읽는다
  const clubInvite = usePublicClubInvite(inviteLinkToken ?? '', { enabled: inviteLinkToken !== undefined });
  const inviteCodes = useInviteCodes(clubId);
  const registerInviteCode = useRegisterInviteCode();

  const failedQuery = [inviteLink, clubInvite, inviteCodes].find(
    (query) => query.isError && query.data === undefined && !isUnauthorizedError(query.error)
  );
  const failedDtm = failedQuery?.errorUpdatedAt ?? 0;

  useEffect(() => {
    if (failedDtm === 0) return;
    showToast({ message: COMMON_MESSAGE.REQ_FAILED });
    onClose();
  }, [failedDtm, showToast, onClose]);

  const kakaoSdkScript = KAKAO_JAVASCRIPT_KEY !== '' && (
    <Script
      id={KAKAO_SDK_SCRIPT_ID}
      src={KAKAO_SDK_URI}
      integrity={KAKAO_SDK_INTEGRITY}
      crossOrigin="anonymous"
      strategy="afterInteractive"
      onReady={initKakaoSdk}
    />
  );

  if (inviteLinkToken === undefined || !clubInvite.data || !inviteCodes.data) return kakaoSdkScript;

  const { clubName, leaderNickname, coverImage, visibility, joinApprovalEnabled } = clubInvite.data;
  const { unusedInviteCodeCount, maxUnusedInviteCodeCount, unusedInviteCodeList } = inviteCodes.data;
  const inviteLinkUri = `${window.location.origin}${ROUTES.INVITE(inviteLinkToken)}`;
  const latestInviteCode = unusedInviteCodeList[0] ?? null;
  const isUnusedInviteCodeCountExceeded = unusedInviteCodeCount >= maxUnusedInviteCodeCount;
  const isInviteLinkGuideVisible = visibility === 'PRIVATE' && !joinApprovalEnabled;

  const copyText = (text: string, message: string) =>
    navigator.clipboard.writeText(text).then(
      () => showToast({ message }),
      () => showToast({ message: COMMON_MESSAGE.REQ_FAILED })
    );

  const handleInviteCodeRegister = () =>
    registerInviteCode.mutate(clubId, {
      onSuccess: () => showToast({ message: INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_REGISTERED }),
      onError: (error) => {
        if (isUnauthorizedError(error)) return;
        if (getErrorCode(error) === CLUB_ERROR_CODE.UNUSED_INVITE_CODE_COUNT_EXCEEDED) {
          void inviteCodes.refetch();
          return;
        }
        showToast({ message: COMMON_MESSAGE.REQ_FAILED });
      },
    });

  const handleKakaoShare = () => {
    const isSent = sendKakaoShare({
      title: clubName,
      description: INVITE_SHARE_DIALOG_TEXT.KAKAO_SHARE_DESCRIPTION(leaderNickname),
      imageUri: toAbsoluteUri(toClubImageProps(coverImage, 'coverImage')?.src),
      inviteLinkUri,
      buttonTitle: INVITE_SHARE_DIALOG_TEXT.KAKAO_SHARE_BUTTON,
    });
    if (!isSent) void copyText(inviteLinkUri, INVITE_SHARE_DIALOG_TEXT.KAKAO_SHARE_FAILED);
  };

  return (
    <>
      {kakaoSdkScript}
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent aria-describedby={undefined} className={styles.content}>
          <div className={styles.header}>
            <DialogTitle>{INVITE_SHARE_DIALOG_TEXT.TITLE}</DialogTitle>
            <DialogClose aria-label={INVITE_SHARE_DIALOG_TEXT.CLOSE} className={styles.close}>
              <XMarkIcon variant="inviteShareDialog" />
            </DialogClose>
          </div>
          <div className={styles.section}>
            <label htmlFor={INVITE_LINK_INPUT_ID} className={styles.label}>
              {INVITE_SHARE_DIALOG_TEXT.INVITE_LINK_LABEL}
            </label>
            <div className={styles.row}>
              <Input id={INVITE_LINK_INPUT_ID} value={inviteLinkUri} readOnly className={styles.inviteLink} />
              <Button
                type="button"
                variant="secondary"
                size="lg"
                aria-label={INVITE_SHARE_DIALOG_TEXT.INVITE_LINK_COPY_LABEL}
                onClick={() => void copyText(inviteLinkUri, INVITE_SHARE_DIALOG_TEXT.INVITE_LINK_COPIED)}
              >
                {INVITE_SHARE_DIALOG_TEXT.COPY}
              </Button>
            </div>
            {isInviteLinkGuideVisible && <p className={styles.guide}>{INVITE_SHARE_DIALOG_TEXT.INVITE_LINK_GUIDE}</p>}
          </div>
          <div className={styles.section}>
            <p className={styles.label}>{INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_LABEL}</p>
            <div className={styles.row}>
              <p className={styles.inviteCodeBox}>
                {latestInviteCode ? (
                  latestInviteCode.inviteCode
                ) : (
                  <span className={styles.inviteCodeEmpty}>{INVITE_SHARE_DIALOG_TEXT.UNUSED_INVITE_CODE_EMPTY}</span>
                )}
              </p>
              {latestInviteCode && (
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  aria-label={INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_COPY_LABEL}
                  onClick={() =>
                    void copyText(latestInviteCode.inviteCode, INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_COPIED)
                  }
                >
                  {INVITE_SHARE_DIALOG_TEXT.COPY}
                </Button>
              )}
            </div>
            <p className={styles.guide}>{INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_GUIDE}</p>
            <div className={styles.actions}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className={styles.smallButton}
                disabled={isUnusedInviteCodeCountExceeded}
                isPending={registerInviteCode.isPending}
                onClick={handleInviteCodeRegister}
              >
                {latestInviteCode
                  ? INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_REGISTER_MORE
                  : INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_REGISTER}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className={styles.smallButton}
                onClick={onInviteCodeManageClick}
              >
                {INVITE_SHARE_DIALOG_TEXT.INVITE_CODE_MANAGE}
              </Button>
            </div>
            {isUnusedInviteCodeCountExceeded && (
              <p className={styles.guide}>
                {INVITE_SHARE_DIALOG_TEXT.UNUSED_INVITE_CODE_COUNT_EXCEEDED(maxUnusedInviteCodeCount)}
              </p>
            )}
          </div>
          <div className={styles.footer}>
            <button type="button" className={styles.kakao} onClick={handleKakaoShare}>
              <KakaoSymbolIcon />
              {INVITE_SHARE_DIALOG_TEXT.KAKAO_SHARE}
            </button>
            <Button type="button" variant="link" onClick={onClose}>
              {INVITE_SHARE_DIALOG_TEXT.LATER}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
