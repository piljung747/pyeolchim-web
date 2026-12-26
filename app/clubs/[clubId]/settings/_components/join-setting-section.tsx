import { SectionFailed } from '@/components/common/section-failed/section-failed';
import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { SettingSectionRow } from '@/components/common/setting-section-card/setting-section-row';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { JOIN_QUESTION_MAX_LENGTH } from '@/services/club';

import { INVITE_CODE_MANAGE_DIALOG_TEXT, INVITE_SHARE_DIALOG_TEXT } from '../../constants';
import { CLUB_SETTING_TEXT } from '../constants';
import type { JoinSettingSectionProps } from '../types';

const ID = {
  JOIN_APPROVAL_TITLE: 'club-setting-join-approval-title',
  JOIN_APPROVAL_DESCRIPTION: 'club-setting-join-approval-description',
  JOIN_QUESTION: 'club-setting-join-question',
  INVITE_LINK_TITLE: 'club-setting-invite-link-title',
  INVITE_CODE_MESSAGE: 'club-setting-invite-code-message',
} as const;

const styles = {
  inputRow: 'flex gap-2',
  input: 'flex-1',
  subtitle: 'text-label-15-semibold text-text-primary',
  inviteLinkRow: 'flex flex-wrap gap-2 md:flex-nowrap',
  // 고르고 복사할 수 있게 readOnly 로 두고 모양만 비활성으로 그린다
  inviteLink: 'basis-full truncate border-border-default bg-bg-sunken text-text-disabled md:flex-1 md:basis-0',
  inviteLinkAction: 'flex-1 md:flex-none',
  inviteCode: 'flex flex-col gap-2',
  inviteCodeBox:
    'flex flex-col gap-3 rounded-md bg-bg-subtle px-4 py-3 md:min-h-14 md:flex-row md:items-center md:gap-2',
  inviteCodeText: 'min-w-0 break-keep text-body-14-regular text-text-secondary md:flex-1',
  inviteCodeActions: 'flex shrink-0 gap-2',
  // 그림은 32 높이 그대로 두고 누르는 영역만 44 로 넓힌다
  inviteCodeAction: 'before:absolute before:inset-x-0 before:-inset-y-1.75',
  guide: 'text-label-13-regular text-text-tertiary',
} as const;

export function JoinSettingSection({
  isClubClosed,
  isPublic,
  joinApprovalEnabled,
  isJoinSettingUpdating,
  joinQuestionInputRef,
  joinQuestion,
  isJoinQuestionChanged,
  isJoinQuestionSaving,
  inviteLinkUri,
  isInviteLinkFailed,
  unusedInviteCodeCount,
  maxUnusedInviteCodeCount,
  isInviteCodesFailed,
  isInviteCodeRegistering,
  onJoinApprovalSwitchClick,
  onJoinQuestionChange,
  onJoinQuestionSave,
  onInviteLinkRetry,
  onInviteLinkCopy,
  onInviteLinkReissueClick,
  onInviteCodesRetry,
  onInviteCodeRegister,
  onInviteCodeManageClick,
}: JoinSettingSectionProps) {
  const isInviteCodesLoaded = unusedInviteCodeCount !== null && maxUnusedInviteCodeCount !== null;
  const isUnusedInviteCodeCountExceeded =
    !isClubClosed && isInviteCodesLoaded && unusedInviteCodeCount >= maxUnusedInviteCodeCount;
  const toUnusedInviteCodeCountText = isClubClosed
    ? CLUB_SETTING_TEXT.UNUSED_INVITE_CODE_COUNT
    : CLUB_SETTING_TEXT.UNUSED_INVITE_CODE_COUNT_WITH_GUIDE;

  return (
    <SettingSectionCard title={CLUB_SETTING_TEXT.JOIN_SETTING_TITLE}>
      <SettingSectionRow
        title={CLUB_SETTING_TEXT.JOIN_APPROVAL_TITLE}
        titleId={ID.JOIN_APPROVAL_TITLE}
        description={
          isPublic
            ? CLUB_SETTING_TEXT.JOIN_APPROVAL_PUBLIC_DESCRIPTION
            : CLUB_SETTING_TEXT.JOIN_APPROVAL_PRIVATE_DESCRIPTION
        }
        descriptionId={ID.JOIN_APPROVAL_DESCRIPTION}
      >
        <Switch
          checked={joinApprovalEnabled}
          disabled={isClubClosed || isPublic || isJoinSettingUpdating}
          aria-labelledby={ID.JOIN_APPROVAL_TITLE}
          aria-describedby={ID.JOIN_APPROVAL_DESCRIPTION}
          onClick={onJoinApprovalSwitchClick}
        />
      </SettingSectionRow>
      {joinApprovalEnabled && (
        <form noValidate onSubmit={(event) => event.preventDefault()}>
          <Field>
            <FieldLabel htmlFor={ID.JOIN_QUESTION}>{CLUB_SETTING_TEXT.JOIN_QUESTION_LABEL}</FieldLabel>
            <div className={styles.inputRow}>
              <Input
                ref={joinQuestionInputRef}
                id={ID.JOIN_QUESTION}
                placeholder={CLUB_SETTING_TEXT.JOIN_QUESTION_PLACEHOLDER}
                value={joinQuestion}
                maxLength={JOIN_QUESTION_MAX_LENGTH}
                disabled={isClubClosed || isJoinQuestionSaving}
                className={styles.input}
                onChange={(event) => onJoinQuestionChange(event.target.value)}
              />
              {!isClubClosed && (
                <Button
                  type="submit"
                  variant="secondary"
                  size="lg"
                  disabled={!isJoinQuestionChanged || isJoinSettingUpdating}
                  isPending={isJoinQuestionSaving}
                  onClick={onJoinQuestionSave}
                >
                  {CLUB_SETTING_TEXT.SAVE}
                </Button>
              )}
            </div>
          </Field>
        </form>
      )}
      <h3 id={ID.INVITE_LINK_TITLE} className={styles.subtitle}>
        {CLUB_SETTING_TEXT.INVITE_LINK_TITLE}
      </h3>
      {isInviteLinkFailed ? (
        <SectionFailed onRetry={onInviteLinkRetry} />
      ) : (
        <div className={styles.inviteLinkRow}>
          <Input
            value={inviteLinkUri ?? ''}
            readOnly
            aria-labelledby={ID.INVITE_LINK_TITLE}
            className={styles.inviteLink}
          />
          {!isClubClosed && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={inviteLinkUri === null}
                aria-label={INVITE_SHARE_DIALOG_TEXT.INVITE_LINK_COPY_LABEL}
                className={styles.inviteLinkAction}
                onClick={onInviteLinkCopy}
              >
                {CLUB_SETTING_TEXT.INVITE_LINK_COPY}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                disabled={inviteLinkUri === null}
                className={styles.inviteLinkAction}
                onClick={onInviteLinkReissueClick}
              >
                {CLUB_SETTING_TEXT.INVITE_LINK_REISSUE}
              </Button>
            </>
          )}
        </div>
      )}
      <h3 className={styles.subtitle}>{CLUB_SETTING_TEXT.INVITE_CODE_TITLE}</h3>
      {isInviteCodesFailed ? (
        <SectionFailed onRetry={onInviteCodesRetry} />
      ) : (
        <div className={styles.inviteCode}>
          <div className={styles.inviteCodeBox}>
            <p className={styles.inviteCodeText}>
              {unusedInviteCodeCount !== null && toUnusedInviteCodeCountText(unusedInviteCodeCount)}
            </p>
            <div className={styles.inviteCodeActions}>
              {!isClubClosed && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!isInviteCodesLoaded || isUnusedInviteCodeCountExceeded}
                  isPending={isInviteCodeRegistering}
                  aria-describedby={isUnusedInviteCodeCountExceeded ? ID.INVITE_CODE_MESSAGE : undefined}
                  className={styles.inviteCodeAction}
                  onClick={onInviteCodeRegister}
                >
                  {CLUB_SETTING_TEXT.INVITE_CODE_REGISTER}
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={!isInviteCodesLoaded}
                className={styles.inviteCodeAction}
                onClick={onInviteCodeManageClick}
              >
                {CLUB_SETTING_TEXT.INVITE_CODE_MANAGE}
              </Button>
            </div>
          </div>
          {isUnusedInviteCodeCountExceeded && (
            <p id={ID.INVITE_CODE_MESSAGE} className={styles.guide}>
              {INVITE_CODE_MANAGE_DIALOG_TEXT.UNUSED_INVITE_CODE_COUNT_EXCEEDED(maxUnusedInviteCodeCount)}
            </p>
          )}
        </div>
      )}
    </SettingSectionCard>
  );
}
