export type ServiceNoticeType = 'GENERAL' | 'MAINTENANCE' | 'UPDATE' | 'TERMS';

export interface ServiceNoticeResponse {
  serviceNoticeId: number;
  serviceNoticeType: ServiceNoticeType;
  serviceNoticeTitle: string;
  serviceNoticeText: string;
  publishDtm: string;
  // 게시한 뒤 고친 적이 없으면 null 이다
  editDtm: string | null;
}

export interface ServiceNoticeSearchRequest {
  page?: number;
  // 주면 서버가 이 공지가 있는 쪽을 열고 page 는 보지 않는다
  serviceNoticeId?: number;
}

export type ImportantServiceNotice = Pick<
  ServiceNoticeResponse,
  'serviceNoticeId' | 'serviceNoticeType' | 'serviceNoticeTitle'
>;

export interface ImportantServiceNoticeResponse {
  importantServiceNotice: ImportantServiceNotice | null;
}
