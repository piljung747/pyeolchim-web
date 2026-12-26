import { useRef, type ChangeEvent, type MouseEvent } from 'react';

import { ProfileAvatar } from '@/components/common/profile-avatar/profile-avatar';
import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { AUTH_FIELD_ERROR_MESSAGE } from '@/services/auth';
import { ALLOWED_PROFILE_IMAGE_EXTENSION_LIST, ALLOWED_PROFILE_IMAGE_TYPE_LIST } from '@/services/file';

import { ACCOUNT_ID, ACCOUNT_TEXT } from '../constants';
import type { ProfileSectionProps } from '../types';

const ACCEPT = [...ALLOWED_PROFILE_IMAGE_TYPE_LIST, ...ALLOWED_PROFILE_IMAGE_EXTENSION_LIST].join(',');

const styles = {
  root: 'max-md:rounded-none max-md:border-x-0 max-md:border-t-0 max-md:border-b-3 max-md:border-bg-table-header max-md:px-5 max-md:pt-4 max-md:pb-7 max-md:[&>h2]:sr-only',
  row: 'flex items-center gap-6 max-md:flex-col max-md:gap-4',
  imageGroup: 'flex w-22 shrink-0 flex-col items-center gap-2 max-md:w-full max-md:gap-4',
  avatar: 'size-22 text-heading-28-bold max-md:size-20 max-md:text-heading-32-bold',
  pendingAvatar: 'opacity-45',
  imageActions: 'relative flex flex-col items-center gap-2 max-md:flex-row max-md:gap-4',
  // 그림은 글자 높이 그대로 두고 누르는 영역만 넓힌다. 위아래로 쌓인 두 버튼은 맞닿는 쪽을 4 까지만 넓혀야 서로 덮지 않는다
  imageAction:
    'relative rounded-sm text-label-13-medium text-text-secondary outline-none before:absolute before:inset-x-0 before:-inset-y-3.5 focus-visible:ring-2 focus-visible:ring-border-focus disabled:text-text-disabled',
  upperImageAction: 'md:before:-bottom-1',
  lowerImageAction: 'md:before:-top-1',
  form: 'w-full min-w-0 md:flex-1 md:pt-1.25',
  inputRow: 'flex gap-2',
  input: 'flex-1',
  save: 'md:w-24',
  message: '-mt-0.5 max-md:mt-2 max-md:text-caption-12-regular',
} as const;

export function ProfileSection({
  accountId,
  account,
  imageChangeButtonRef,
  isImagePending,
  nicknameInputRef,
  nickname,
  isNicknameInvalid,
  isNicknameSaving,
  onImageButtonClick,
  onImageSelect,
  onImageDelete,
  onNicknameChange,
  onNicknameSave,
}: ProfileSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasImage = account.profileFileId !== null;

  const handleImageChangeClick = (event: MouseEvent<HTMLButtonElement>) => {
    onImageButtonClick(event);
    fileInputRef.current?.click();
  };

  const handleImageDeleteClick = (event: MouseEvent<HTMLButtonElement>) => {
    onImageButtonClick(event);
    onImageDelete();
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 비워 두어야 실패한 뒤 같은 파일을 다시 골라도 change 가 온다
    event.target.value = '';
    if (file) onImageSelect(file);
  };

  return (
    <SettingSectionCard title={ACCOUNT_TEXT.PROFILE_TITLE} className={styles.root}>
      <div className={styles.row}>
        <div className={styles.imageGroup}>
          <ProfileAvatar
            accountId={accountId}
            nickname={account.nickname}
            profileFileId={account.profileFileId}
            className={cn(styles.avatar, isImagePending && styles.pendingAvatar)}
          />
          <div className={styles.imageActions}>
            <button
              ref={imageChangeButtonRef}
              type="button"
              disabled={isImagePending}
              className={cn(styles.imageAction, hasImage && styles.upperImageAction)}
              onClick={handleImageChangeClick}
            >
              {ACCOUNT_TEXT.PROFILE_IMAGE_CHANGE}
            </button>
            {hasImage && (
              <button
                type="button"
                disabled={isImagePending}
                className={cn(styles.imageAction, styles.lowerImageAction)}
                onClick={handleImageDeleteClick}
              >
                {ACCOUNT_TEXT.PROFILE_IMAGE_DELETE}
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT}
              aria-label={ACCOUNT_TEXT.PROFILE_IMAGE_FILE_INPUT_LABEL}
              className="sr-only"
              tabIndex={-1}
              onChange={handleFileInputChange}
            />
          </div>
        </div>
        <form noValidate className={styles.form} onSubmit={(event) => event.preventDefault()}>
          <Field>
            <FieldLabel htmlFor={ACCOUNT_ID.NICKNAME}>{ACCOUNT_TEXT.NICKNAME_LABEL}</FieldLabel>
            <div className={styles.inputRow}>
              <Input
                ref={nicknameInputRef}
                id={ACCOUNT_ID.NICKNAME}
                autoComplete="nickname"
                value={nickname}
                disabled={isNicknameSaving}
                aria-invalid={isNicknameInvalid}
                aria-describedby={ACCOUNT_ID.NICKNAME_MESSAGE}
                className={styles.input}
                onChange={(event) => onNicknameChange(event.target.value)}
              />
              <Button
                type="submit"
                size="lg"
                disabled={isNicknameInvalid}
                isPending={isNicknameSaving}
                className={styles.save}
                onClick={onNicknameSave}
              >
                {ACCOUNT_TEXT.SAVE}
              </Button>
            </div>
            {isNicknameInvalid ? (
              <FieldError id={ACCOUNT_ID.NICKNAME_MESSAGE} className={styles.message}>
                {AUTH_FIELD_ERROR_MESSAGE.nickname}
              </FieldError>
            ) : (
              <FieldDescription id={ACCOUNT_ID.NICKNAME_MESSAGE} className={styles.message}>
                {ACCOUNT_TEXT.NICKNAME_HELP}
              </FieldDescription>
            )}
          </Field>
        </form>
      </div>
    </SettingSectionCard>
  );
}
