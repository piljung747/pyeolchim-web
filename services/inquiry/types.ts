export type InquiryType = 'USAGE' | 'ERROR' | 'ACCOUNT' | 'SUGGESTION' | 'ETC';

export type InquiryStat = 'RECEIVED' | 'ANSWERED';

export interface InquiryRegisterRequest {
  inquiryRegisterReqId: string;
  inquiryType: InquiryType;
  inquiryText: string;
  replyEmail: string;
}

export interface InquiryRegisterResponse {
  inquiryId: number;
}

export interface InquiryResponse {
  inquiryId: number;
  inquiryType: InquiryType;
  inquiryText: string;
  inquiryDtm: string;
  inquiryStat: InquiryStat;
  // 답변 전이면 answerDtm 과 함께 null 이다
  answerText: string | null;
  answerDtm: string | null;
}

export interface InquiryListResponse {
  inquiryList: InquiryResponse[];
}
