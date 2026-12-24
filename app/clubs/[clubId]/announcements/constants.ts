import type { AnnouncementFormVariant } from './types';

// 쓰기와 고치기 상자는 한 번에 하나만 열리므로 칸의 id 는 고정 값이다
export const ANNOUNCEMENT_ID = {
  REGISTER: 'announcement-register',
  LIST: 'announcement-list',
  ROW: (announcementId: number) => `announcement-row-${announcementId}`,
  TOGGLE: (announcementId: number) => `announcement-toggle-${announcementId}`,
  CONTENT: (announcementId: number) => `announcement-content-${announcementId}`,
  UPDATE: (announcementId: number) => `announcement-update-${announcementId}`,
  DELETE: (announcementId: number) => `announcement-delete-${announcementId}`,
  FORM_TITLE: 'announcement-form-title',
  FORM_TITLE_MESSAGE: 'announcement-form-title-message',
  FORM_TEXT: 'announcement-form-text',
  FORM_TEXT_MESSAGE: 'announcement-form-text-message',
  FORM_PINNED: 'announcement-form-pinned',
  FORM_PINNED_GUIDE: 'announcement-form-pinned-guide',
  FORM_CANCEL: 'announcement-form-cancel',
  FORM_SUBMIT: 'announcement-form-submit',
} as const;

export const CLUB_ANNOUNCEMENTS_TEXT = {
  TITLE: '공지',
  REGISTER: '공지 쓰기',
  EMPTY: '아직 공지가 없어요',
  MORE: '더 보기',
  PINNED: '고정',
  META: (nickname: string, announcementDtText: string) => `${nickname} · ${announcementDtText}`,
  UPDATE: '수정',
  DELETE: '삭제',
  REGISTERED: '공지를 올렸어요',
  UPDATED: '공지를 고쳤어요',
  DELETED: '공지를 지웠어요',
} as const;

export const ANNOUNCEMENT_FORM_TEXT = {
  TITLE_LABEL: '제목',
  TEXT_LABEL: '내용',
  TEXT_LENGTH: (length: number, maxLength: number) =>
    `${length.toLocaleString('ko-KR')} / ${maxLength.toLocaleString('ko-KR')}`,
  PINNED_LABEL: '맨 위에 고정',
  PINNED_GUIDE: '고정하면 모임원에게 알림이 가요',
  CANCEL: '취소',
  SUBMIT: { register: '올리기', update: '저장' } satisfies Record<AnnouncementFormVariant, string>,
} as const;

export const ANNOUNCEMENT_DELETE_ALERT_TEXT = {
  TITLE: '이 공지를 지울까요?',
  CONFIRM: '지우기',
} as const;

export const ANNOUNCEMENT_FORM_CANCEL_ALERT_TEXT = {
  TITLE: '작성 중인 내용이 저장되지 않아요.',
  DESCRIPTION: '나갈까요?',
  CANCEL: '계속 쓰기',
  CONFIRM: '나가기',
} as const;
