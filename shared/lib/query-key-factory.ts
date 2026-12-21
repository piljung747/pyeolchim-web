// 훅·화면에 배열 리터럴을 쓰면 invalidate 대상이 어긋나므로 쿼리 키는 여기서만 만든다 — 여는 줄은 /new-fe-domain 의 앵커다
export const queryKeys = {
  club: {
    all: ['club'] as const,
    byIdRoot: () => [...queryKeys.club.all, 'byId'] as const,
    byId: (clubId: number) => [...queryKeys.club.byIdRoot(), clubId] as const,
    myParticipation: () => [...queryKeys.club.all, 'me', 'participation'] as const,
    myClubs: () => [...queryKeys.club.all, 'me', 'clubs'] as const,
    regions: () => [...queryKeys.club.all, 'regions'] as const,
    regularScheduleNextDtsRoot: () => [...queryKeys.club.all, 'regularScheduleNextDts'] as const,
    regularScheduleNextDts: (params: { repeatType: string; dayOfWeek: string; weekOfMonth: number | null }) =>
      [...queryKeys.club.regularScheduleNextDtsRoot(), params] as const,
    inviteLinkRoot: () => [...queryKeys.club.all, 'inviteLink'] as const,
    inviteLink: (clubId: number) => [...queryKeys.club.inviteLinkRoot(), clubId] as const,
    inviteCodesRoot: () => [...queryKeys.club.all, 'inviteCodes'] as const,
    inviteCodes: (clubId: number) => [...queryKeys.club.inviteCodesRoot(), clubId] as const,
    publicInviteRoot: () => [...queryKeys.club.all, 'publicInvite'] as const,
    publicInvite: (inviteLinkToken: string) => [...queryKeys.club.publicInviteRoot(), inviteLinkToken] as const,
    inviteRoot: () => [...queryKeys.club.all, 'invite'] as const,
    invite: (inviteLinkToken: string) => [...queryKeys.club.inviteRoot(), inviteLinkToken] as const,
  },
  session: {
    all: ['session'] as const,
    me: () => [...queryKeys.session.all, 'me'] as const,
  },
} as const;
