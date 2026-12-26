import { z } from 'zod';

import { trimText } from '@/shared/lib/blank-text';

import {
  INQUIRY_FIELD_ERROR_MESSAGE,
  INQUIRY_TEXT_ERROR_MESSAGE,
  INQUIRY_TEXT_MAX_LENGTH,
  INQUIRY_TEXT_MIN_LENGTH,
  INQUIRY_TYPE_LIST,
} from './constants';
import type { InquiryRegisterRequest, InquiryType } from './types';

// 서버의 EmailNormalizer 와 같은 규칙이다. 소셜로 가입한 회원의 이메일은 가입 화면의 검사보다 넓은 이 규칙만 거친다.
// 서버의 공백 문자는 아래 여섯뿐이라 \s 로 쓰지 않는다
const REPLY_EMAIL_PATTERN =
  /^(?=[^ \t\n\v\f\r]{1,254}$)[^ \t\n\v\f\r@]+@[^ \t\n\v\f\r@.]+(?:\.[^ \t\n\v\f\r@.]+)*$/u;

// 빈 글은 문구가 둘 나오므로 화면은 첫 문구를 쓴다
export const inquirySchema = z.object({
  inquiryType: z.enum(INQUIRY_TYPE_LIST, { error: INQUIRY_FIELD_ERROR_MESSAGE.inquiryType }),
  inquiryText: z
    .string()
    .overwrite(trimText)
    .min(1, INQUIRY_TEXT_ERROR_MESSAGE.BLANK)
    .min(INQUIRY_TEXT_MIN_LENGTH, INQUIRY_TEXT_ERROR_MESSAGE.MIN_LENGTH_NOT_REACHED)
    .max(INQUIRY_TEXT_MAX_LENGTH, INQUIRY_TEXT_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED),
  replyEmail: z.string().trim().toLowerCase().regex(REPLY_EMAIL_PATTERN, INQUIRY_FIELD_ERROR_MESSAGE.replyEmail),
});

export interface InquiryFormValues extends Pick<InquiryRegisterRequest, 'inquiryText' | 'replyEmail'> {
  inquiryType: InquiryType | null;
}
