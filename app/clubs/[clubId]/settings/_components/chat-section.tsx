import { SettingSectionCard } from '@/components/common/setting-section-card/setting-section-card';
import { SettingSectionRow } from '@/components/common/setting-section-card/setting-section-row';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { OPEN_CHAT_URI_MAX_LENGTH } from '@/services/club';

import { CLUB_SETTING_TEXT } from '../constants';
import type { ChatSectionProps } from '../types';

const ID = {
  CHAT_ENABLED_TITLE: 'club-setting-chat-enabled-title',
  CHAT_ENABLED_DESCRIPTION: 'club-setting-chat-enabled-description',
  OPEN_CHAT_URI: 'club-setting-open-chat-uri',
  OPEN_CHAT_URI_MESSAGE: 'club-setting-open-chat-uri-message',
} as const;

const styles = {
  help: 'text-label-13-regular text-text-tertiary',
  inputRow: 'flex gap-2',
  input: 'flex-1',
} as const;

export function ChatSection({
  isLeader,
  isClubClosed,
  chatEnabled,
  isChatSwitchChecked,
  isChatEnabledUpdating,
  openChatUriInputRef,
  openChatUri,
  openChatUriErrorMessage,
  isOpenChatUriChanged,
  isOpenChatUriSaving,
  onChatSwitchClick,
  onOpenChatUriChange,
  onOpenChatUriSave,
}: ChatSectionProps) {
  return (
    <SettingSectionCard title={CLUB_SETTING_TEXT.CHAT_TITLE}>
      {isLeader && (
        <SettingSectionRow
          title={CLUB_SETTING_TEXT.CHAT_ENABLED_TITLE}
          titleId={ID.CHAT_ENABLED_TITLE}
          description={CLUB_SETTING_TEXT.CHAT_ENABLED_DESCRIPTION}
          descriptionId={ID.CHAT_ENABLED_DESCRIPTION}
        >
          <Switch
            checked={isChatSwitchChecked}
            disabled={isClubClosed || isChatEnabledUpdating}
            aria-labelledby={ID.CHAT_ENABLED_TITLE}
            aria-describedby={ID.CHAT_ENABLED_DESCRIPTION}
            onClick={onChatSwitchClick}
          />
        </SettingSectionRow>
      )}
      {chatEnabled && !isClubClosed && <p className={styles.help}>{CLUB_SETTING_TEXT.CHAT_ENABLED_HELP}</p>}
      {!chatEnabled && (
        <form noValidate onSubmit={(event) => event.preventDefault()}>
          <Field>
            <FieldLabel htmlFor={ID.OPEN_CHAT_URI}>{CLUB_SETTING_TEXT.OPEN_CHAT_URI_LABEL}</FieldLabel>
            <div className={styles.inputRow}>
              <Input
                ref={openChatUriInputRef}
                id={ID.OPEN_CHAT_URI}
                type="url"
                inputMode="url"
                placeholder={CLUB_SETTING_TEXT.OPEN_CHAT_URI_PLACEHOLDER}
                value={openChatUri}
                maxLength={OPEN_CHAT_URI_MAX_LENGTH}
                disabled={isClubClosed || isOpenChatUriSaving}
                aria-invalid={openChatUriErrorMessage !== undefined}
                aria-describedby={ID.OPEN_CHAT_URI_MESSAGE}
                className={styles.input}
                onChange={(event) => onOpenChatUriChange(event.target.value)}
              />
              {!isClubClosed && (
                <Button
                  type="submit"
                  variant="secondary"
                  size="lg"
                  disabled={!isOpenChatUriChanged}
                  isPending={isOpenChatUriSaving}
                  onClick={onOpenChatUriSave}
                >
                  {CLUB_SETTING_TEXT.SAVE}
                </Button>
              )}
            </div>
            {openChatUriErrorMessage !== undefined ? (
              <FieldError id={ID.OPEN_CHAT_URI_MESSAGE}>{openChatUriErrorMessage}</FieldError>
            ) : (
              <FieldDescription id={ID.OPEN_CHAT_URI_MESSAGE}>{CLUB_SETTING_TEXT.OPEN_CHAT_URI_HELP}</FieldDescription>
            )}
          </Field>
        </form>
      )}
    </SettingSectionCard>
  );
}
