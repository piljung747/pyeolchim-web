import type { RecordItemResponse, RecordType } from '@/services/record';
import type { VoteType } from '@/services/vote';

import type { ClubTab } from './types';

export const CLUB_HOME_TEXT = {
  CLOSED_CLUB: '끝난 모임',
  MEMBER_COUNT: (memberCount: number, maxMemberCount: number) => `모임원 ${memberCount}/${maxMemberCount}명`,
  LEADER: (leaderNickname: string) => `모임장 ${leaderNickname}`,
  REPRESENTATIVE_IMAGE: '대표 이미지',
  COVER_IMAGE: '커버 이미지',
  COVER_IMAGE_UPDATE: '이미지 바꾸기',
  INVITE: '초대하기',
  OPEN_CHAT: '오픈채팅',
  CLUB_MENU_LABEL: '모임 메뉴',
  CLUB_LEAVE: '모임 나가기',
  CLUB_TABS_LABEL: '모임 탭',
  NEXT_MEETING_TITLE: '다음 모임',
  MEETING_REGISTER: '회차 만들기',
  MEETING_TITLE: (meetingNo: number, bookTitle: string) => `${meetingNo}회차 · ${bookTitle}`,
  DTM_AND_PLACE: (startDtmText: string, place: string) => `${startDtmText} · ${place}`,
  ATTENDEE_COUNT_AND_RSVP_DEADLINE: (
    attendeeCount: number,
    maxAttendeeCount: number | null,
    rsvpDeadlineDtmText: string
  ) =>
    `참석 ${attendeeCount}${maxAttendeeCount === null ? '' : `/${maxAttendeeCount}`}명 · 응답 마감 ${rsvpDeadlineDtmText}`,
  MY_RSVP: '내 응답',
  PINNED: '고정',
  ANNOUNCEMENT: '공지',
  PINNED_ANNOUNCEMENT_META: (dtText: string, nickname: string) => `${dtText} · ${nickname}`,
  RECENT_PHOTO_TITLE: '최근 사진',
  PHOTOS_LINK: '사진첩 보기',
  RECENT_RECORD_TITLE: '최근 기록',
  RECENT_RECORD_META: (nickname: string, recordChildCountText: string) => `${nickname} · ${recordChildCountText}`,
  RECENT_RECORD_EMPTY: '아직 남긴 기록이 없어요',
  RECENT_RECORD_EMPTY_GUIDE: '첫 모임이 끝나면 발제와 후기가 여기에 모여요',
  CLUB_MEMBER_TITLE: '모임원',
  CLUB_MEMBERS_LINK: '모두 보기',
  CLUB_MEMBERS_LINK_LABEL: '모임원 모두 보기',
  REMAINING_MEMBER_COUNT: (count: number) => `+${count}`,
  MEMBER_AVATAR_LIST_LABEL: (nicknameList: string[], remainingMemberCount: number) =>
    remainingMemberCount > 0 ? `${nicknameList.join(', ')} 외 ${remainingMemberCount}명` : nicknameList.join(', '),
} as const;

export const CLUB_HOME_VOTE_TEXT = {
  SECTION_TITLE: (openVoteCount: number) => `진행 중인 투표 ${openVoteCount}`,
  VOTES_LINK: '모두 보기',
  VOTES_LINK_LABEL: '투표 모두 보기',
  VOTED: '투표함',
  NOT_VOTED: '미투표',
  TITLE: {
    BOOK: (voteQuestion, candidateCount) => `${voteQuestion} · 후보 ${candidateCount}권`,
    TEXT: (voteQuestion, candidateCount) => `${voteQuestion} · 후보 ${candidateCount}개`,
  } satisfies Record<VoteType, (voteQuestion: string, candidateCount: number) => string>,
  VOTE_LINK: '투표하러 가기',
} as const;

type RecordChildCounts = Pick<RecordItemResponse, 'questionCount' | 'answerCount' | 'commentCount'>;

export const RECORD_CHILD_COUNT_TEXT: Readonly<Record<RecordType, (counts: RecordChildCounts) => string>> = {
  PRESENTATION: ({ questionCount, answerCount, commentCount }) =>
    `질문 ${questionCount} · 답 ${answerCount} · 댓글 ${commentCount}`,
  REFLECTION: ({ commentCount }) => `댓글 ${commentCount}`,
};

export const NEXT_MEETING_EMPTY_TEXT = {
  FIRST_REGISTER: '첫 회차를 만들어 보세요',
  FIRST_REGISTER_GUIDE: '첫 회차를 만들면 여기에 다음 모임이 보여요',
  NEXT_REGISTER: '다음 회차를 만들어 보세요',
  MEMBER: '다음 회차가 정해지면 알려 드릴게요',
  UPCOMING_EMPTY: '예정된 회차가 없어요',
  PREPARING: (dtText: string) => `다음 모임 ${dtText} · 책 준비 중`,
  BOOK_CHOOSE: '책 정하기',
} as const;

export const MANAGER_CHAT_UNREAD_LINK_TEXT = {
  UNREAD_COUNT: (unreadCountText: string) => `관리자 톡방 새 메시지 ${unreadCountText}`,
} as const;

export const CLUB_CLOSED_BANNER_TEXT = {
  TITLE: '끝난 모임이에요',
  DESCRIPTION: (year: number, month: number, day: number) =>
    `${year}년 ${month}월 ${day}일에 모임을 마쳤어요. 지난 회차와 기록은 계속 볼 수 있어요`,
} as const;

export const CLUB_TAB_TEXT: Readonly<Record<ClubTab, string>> = {
  home: '모임 홈',
  meetings: '회차',
  votes: '투표',
  photos: '사진첩',
  bookshelf: '책장',
  chat: '채팅',
  'manager-chat': '관리자 톡방',
  members: '모임원',
  announcements: '공지',
  settings: '설정',
};

export const CLUB_ALERT_FRAME_TEXT = {
  BACK: '돌아가기',
} as const;

export const FORM_CANCEL_ALERT_TEXT = {
  TITLE: '작성 중인 내용이 저장되지 않아요.',
  DESCRIPTION: '나갈까요?',
  CANCEL: '계속 쓰기',
  CONFIRM: '나가기',
} as const;

export const RECORD_QUOTE_BOX_TEXT = {
  QUOTE_PAGE_NO: (quotePageNo: number) => `p. ${quotePageNo}`,
  INFO_SEPARATOR: ' · ',
} as const;

export const CLUB_LEAVE_ALERT_TEXT = {
  TITLE: '모임에서 나갈까요?',
  DESCRIPTION: '남긴 기록은 그대로 있어요.',
  CONFIRM: '나가기',
  LEFT: '모임에서 나왔어요',
  LEADER_LEAVE_NOT_ALLOWED: '모임장을 넘긴 뒤 나갈 수 있어요',
} as const;

export const CLUB_FRAME_TEXT = {
  CLUB_MEMBER_REQUIRED: '이 모임의 모임원만 볼 수 있어요',
  CLUB_MANAGER_REQUIRED: '모임 관리자만 열 수 있어요',
  SPINNER_LABEL: '불러오는 중',
  BACK: '모임 홈으로',
} as const;

const INVITE_CODE_COPIED = '코드를 복사했어요. 한 사람만 쓸 수 있어요';
const INVITE_CODE_REGISTERED = '새 코드를 만들었어요';

export const INVITE_SHARE_DIALOG_TEXT = {
  TITLE: '단톡방에 초대 링크를 올려 주세요',
  CLOSE: '닫기',
  INVITE_LINK_LABEL: '초대 링크',
  INVITE_LINK_GUIDE: '링크를 받은 사람은 로그인하면 바로 참여해요',
  JOIN_REQUEST_INVITE_LINK_GUIDE: '링크를 받은 사람이 신청하면 모임 관리자가 승인해요',
  SEARCH_LISTED_GUIDE: '찾기에 올라갔어요. 신청이 오면 알려 드릴게요',
  INVITE_CODE_LABEL: '초대 코드',
  INVITE_CODE_GUIDE: '7일 동안 한 사람만 쓸 수 있어요. 초대 코드로 온 사람은 승인 없이 바로 들어와요',
  UNUSED_INVITE_CODE_EMPTY: '쓰지 않은 코드가 없어요',
  COPY: '복사',
  INVITE_LINK_COPY_LABEL: '링크 복사',
  INVITE_CODE_COPY_LABEL: '코드 복사',
  INVITE_LINK_COPIED: '링크를 복사했어요',
  INVITE_CODE_COPIED,
  INVITE_CODE_REGISTER_MORE: '코드 하나 더',
  INVITE_CODE_REGISTER: '코드 만들기',
  INVITE_CODE_REGISTERED,
  INVITE_CODE_MANAGE: '코드 관리',
  UNUSED_INVITE_CODE_COUNT_EXCEEDED: (maxUnusedInviteCodeCount: number) =>
    `쓰지 않은 코드가 ${maxUnusedInviteCodeCount}개예요. 코드 관리에서 취소해 주세요`,
  KAKAO_SHARE: '카카오톡으로 보내기',
  KAKAO_SHARE_FAILED: '카카오톡을 열 수 없어서 링크를 복사했어요',
  KAKAO_SHARE_DESCRIPTION: (leaderNickname: string) => `${leaderNickname}님이 초대했어요`,
  KAKAO_SHARE_BUTTON: '참여하기',
  LATER: '나중에 하기',
} as const;

export const INVITE_CODE_MANAGE_DIALOG_TEXT = {
  TITLE: '초대 코드',
  CLOSE: '닫기',
  DESCRIPTION: '코드는 한 사람만 쓸 수 있어요. 코드로 온 사람은 승인 없이 바로 들어와요. 7일이 지나면 끝나요',
  INVITE_CODE_REGISTER: '코드 만들기',
  INVITE_CODE_REGISTERED,
  UNUSED_INVITE_CODE_COUNT: (unusedInviteCodeCount: number, maxUnusedInviteCodeCount: number) =>
    `쓰지 않은 코드 ${unusedInviteCodeCount}/${maxUnusedInviteCodeCount}`,
  UNUSED_INVITE_CODE_COUNT_EXCEEDED: (maxUnusedInviteCodeCount: number) =>
    `쓰지 않은 코드가 ${maxUnusedInviteCodeCount}개예요. 쓰지 않을 코드를 취소해 주세요`,
  TAB_UNUSED: '쓰지 않음',
  TAB_USED: '쓴 코드',
  TAB_ENDED: '지난 · 취소',
  UNUSED_EMPTY: '쓰지 않은 코드가 없어요',
  USED_EMPTY: '아직 코드로 들어온 사람이 없어요',
  ENDED_EMPTY: '지난 코드가 없어요',
  COPY: '복사',
  CANCEL: '취소',
  COPY_LABEL: (inviteCode: string) => `${inviteCode} 복사`,
  CANCEL_LABEL: (inviteCode: string) => `${inviteCode} 취소`,
  INVITE_CODE_COPIED,
  INVITE_CODE_CANCELLED: '코드를 취소했어요',
  INVITE_CODE_USED_BEFORE_CANCEL: (useNickname: string) => `방금 ${useNickname}님이 이 코드를 썼어요`,
  REGISTER_NICKNAME: (registerNickname: string) => `만든 사람 ${registerNickname}`,
  EXPIRES_IN_DAYS: (expiresInDays: number) => `${expiresInDays}일 남음`,
  EXPIRED: '기간 지남',
  CANCELLED: '취소함',
  DT: (month: number, day: number) => `${month}월 ${day}일`,
  INFO_SEPARATOR: ' · ',
} as const;
