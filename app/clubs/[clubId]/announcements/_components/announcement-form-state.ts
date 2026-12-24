import type { AnnouncementFormValues, AnnouncementResponse } from '@/services/club';
import { isBlankText } from '@/shared/lib/blank-text';

import type { AnnouncementFormState, AnnouncementItem } from '../types';

const toAnnouncementFormState = (
  announcement: AnnouncementResponse | null,
  initialValues: AnnouncementFormValues
): AnnouncementFormState => ({
  announcement,
  announcementRegisterReqId: crypto.randomUUID(),
  initialValues,
  values: initialValues,
  unknownResultBody: null,
  hasUnknownResult: false,
});

export const getRegisterFormState = (): AnnouncementFormState =>
  toAnnouncementFormState(null, { announcementTitle: '', announcementText: '', pinned: false });

export const getUpdateFormState = ({ announcement, isPinned }: AnnouncementItem): AnnouncementFormState =>
  toAnnouncementFormState(announcement, {
    announcementTitle: announcement.announcementTitle,
    announcementText: announcement.announcementText,
    pinned: isPinned,
  });

const isTextChanged = (text: string, initialText: string): boolean =>
  text !== initialText && !(isBlankText(text) && isBlankText(initialText));

// 새 공지에서 고정만 체크한 것은 잃을 글이 없어 쓴 것으로 보지 않는다
export const isAnnouncementFormChanged = ({ announcement, values, initialValues }: AnnouncementFormState): boolean =>
  (announcement !== null && values.pinned !== initialValues.pinned) ||
  isTextChanged(values.announcementTitle, initialValues.announcementTitle) ||
  isTextChanged(values.announcementText, initialValues.announcementText);

// 고치던 공지가 다시 받은 목록에 없어도 쓰던 글을 잃지 않게, 그 공지가 있던 순서의 자리에 남긴다
export const getAnnouncementItemList = (
  pinnedAnnouncement: AnnouncementResponse | null,
  announcementList: readonly AnnouncementResponse[],
  form: AnnouncementFormState | null
): AnnouncementItem[] => {
  const itemList: AnnouncementItem[] = announcementList.map((announcement) => ({ announcement, isPinned: false }));
  if (pinnedAnnouncement !== null) itemList.unshift({ announcement: pinnedAnnouncement, isPinned: true });

  const updatingAnnouncement = form?.announcement ?? null;
  if (form === null || updatingAnnouncement === null) return itemList;
  const { announcementId } = updatingAnnouncement;
  if (itemList.some(({ announcement }) => announcement.announcementId === announcementId)) return itemList;

  const isPinned = form.initialValues.pinned;
  const nextIndex = itemList.findIndex(
    (item) => isPinned || (!item.isPinned && item.announcement.announcementId < announcementId)
  );
  itemList.splice(nextIndex < 0 ? itemList.length : nextIndex, 0, { announcement: updatingAnnouncement, isPinned });
  return itemList;
};
