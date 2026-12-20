// 훅·화면에 배열 리터럴을 쓰면 invalidate 대상이 어긋나므로 쿼리 키는 여기서만 만든다 — 여는 줄은 /new-fe-domain 의 앵커다
export const queryKeys = {
  session: {
    all: ['session'] as const,
    me: () => [...queryKeys.session.all, 'me'] as const,
  },
} as const;
