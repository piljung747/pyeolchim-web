import type { SocialProvider } from '@/services/auth';

export const ACCOUNT_WITHDRAWAL_ID = {
  LEADER_CLUB_BOX: 'account-withdrawal-leader-club-box',
  LEADER_CLUB_MESSAGE: 'account-withdrawal-leader-club-message',
  CHECK: 'account-withdrawal-check',
  SUBMIT: 'account-withdrawal-submit',
  SUBMIT_REASON: 'account-withdrawal-submit-reason',
} as const;

export const ACCOUNT_WITHDRAWAL_TEXT = {
  TITLE: '회원 탈퇴',
  BACK_LABEL: '내 정보로',
  DELETED: '지워지는 것',
  DELETED_MESSAGE_LIST: ['계정, 프로필, 알림', '탈퇴하면 내가 올린 사진은 지워져요'],
  KEPT: '남는 것',
  KEPT_MESSAGE: '모임에 남긴 기록은 「탈퇴한 모임원」 이름으로 남아요',
  LEADER_CLUB_MESSAGE: '모임장인 모임이 있어요. 모임장을 넘기거나 모임을 삭제해 주세요',
  CLUB_MEMBERS_LINK: '모임원 관리로',
  CLUB_MEMBERS_LINK_LABEL: (clubName: string) => `${clubName} 모임원 관리로`,
  CHECK: '위 내용을 확인했어요',
  SUBMIT_REASON: '안내를 확인하고 체크해 주세요',
  CANCEL: '취소',
  SUBMIT: '탈퇴하기',
  WITHDRAWN: '탈퇴했어요. 그동안 고마웠어요',
} as const;

// 카카오는 서버가 끊으므로 끊지 못했을 때만 탈퇴한 뒤에 알린다
export const MANUAL_UNLINK_PROVIDER_LIST: readonly SocialProvider[] = ['NAVER', 'GOOGLE'];
