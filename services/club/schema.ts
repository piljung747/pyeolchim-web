import { z } from 'zod';

import { CLUB_FIELD_ERROR_MESSAGE, DEFAULT_IMAGE_COUNT } from './constants';

const CLUB_NAME_MIN_LENGTH = 2;
const CLUB_NAME_MAX_LENGTH = 20;
const PUBLIC_INTRODUCTION_MIN_LENGTH = 20;
export const INTRODUCTION_MAX_LENGTH = 1000;
const MIN_MEMBER_COUNT = 2;
const MAX_MEMBER_COUNT = 50;
export const JOIN_QUESTION_MAX_LENGTH = 100;
const OPEN_CHAT_URI_PREFIX = 'https://open.kakao.com/';
export const OPEN_CHAT_URI_MAX_LENGTH = 255;
const WEEK_OF_MONTH_MIN = 1;
const WEEK_OF_MONTH_MAX = 5;
export const DEFAULT_PLACE_MAX_LENGTH = 60;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const TIME_MINUTE_STEP = 5;

// 글자 수는 앞뒤 공백을 지운 값의 string.length 로 세고, 공백만 넣은 칸은 빈 값(null)으로 본다
const trimmedOrNull = z
  .string()
  .nullable()
  .transform((value) => {
    const trimmed = value?.trim() ?? '';
    return trimmed === '' ? null : trimmed;
  });

// zod 4 는 타입 오류가 난 객체의 superRefine 을 건너뛴다. 빈 칸을 타입 오류로 두면 다른 칸의 교차 규칙 문구가 함께 사라지므로 null 을 받고 refine 으로 거부한다
const isValidTime = (value: string | null): value is string =>
  value !== null && TIME_PATTERN.test(value) && Number(value.slice(3)) % TIME_MINUTE_STEP === 0;

const requiredTimeSchema = z.string().nullable().refine(isValidTime, CLUB_FIELD_ERROR_MESSAGE.regularSchedule);

const regularScheduleSchema = z
  .object({
    repeatType: z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY_NTH_WEEKDAY'], {
      error: CLUB_FIELD_ERROR_MESSAGE.regularSchedule,
    }),
    dayOfWeek: z
      .enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])
      .nullable()
      .refine((value) => value !== null, CLUB_FIELD_ERROR_MESSAGE.regularSchedule),
    weekOfMonth: z
      .number({ error: CLUB_FIELD_ERROR_MESSAGE.regularSchedule })
      .int(CLUB_FIELD_ERROR_MESSAGE.regularSchedule)
      .min(WEEK_OF_MONTH_MIN, CLUB_FIELD_ERROR_MESSAGE.regularSchedule)
      .max(WEEK_OF_MONTH_MAX, CLUB_FIELD_ERROR_MESSAGE.regularSchedule)
      .nullable(),
    startTm: requiredTimeSchema,
    endTm: requiredTimeSchema,
    // 장소는 칸 문구가 없는 값이라 문구를 달지 않는다. 화면은 입력 제한(maxLength)으로 막는다
    defaultPlace: trimmedOrNull.refine((value) => value === null || value.length <= DEFAULT_PLACE_MAX_LENGTH),
  })
  .superRefine((value, ctx) => {
    if (value.repeatType === 'MONTHLY_NTH_WEEKDAY' && value.weekOfMonth === null) {
      ctx.addIssue({ code: 'custom', path: ['weekOfMonth'], message: CLUB_FIELD_ERROR_MESSAGE.regularSchedule });
    }
    // HH:mm 두 자리 고정이라 문자열 비교가 시각 비교와 같다
    if (value.startTm !== null && value.endTm !== null && value.endTm <= value.startTm) {
      ctx.addIssue({ code: 'custom', path: ['endTm'], message: CLUB_FIELD_ERROR_MESSAGE.regularSchedule });
    }
  })
  .transform((value) => {
    const { dayOfWeek, startTm, endTm } = value;
    if (dayOfWeek === null || startTm === null || endTm === null) return z.NEVER;
    return { ...value, dayOfWeek, startTm, endTm };
  });

const clubImageSchema = z
  .object({
    defaultImageId: z.number().int().min(1).max(DEFAULT_IMAGE_COUNT).nullable(),
    fileId: z.string().min(1).nullable(),
  })
  .refine((value) => (value.defaultImageId === null) !== (value.fileId === null));

// 숨긴 칸(온라인의 지역, 승인 끔의 신청 질문, 채팅 켬의 오픈채팅 링크)은 서버가 무시하므로 검사하지 않는다
export const clubRegisterSchema = z
  .object({
    visibility: z.enum(['PUBLIC', 'PRIVATE']),
    clubName: z
      .string({ error: CLUB_FIELD_ERROR_MESSAGE.clubName })
      .trim()
      .min(CLUB_NAME_MIN_LENGTH, CLUB_FIELD_ERROR_MESSAGE.clubName)
      .max(CLUB_NAME_MAX_LENGTH, CLUB_FIELD_ERROR_MESSAGE.clubName),
    introduction: trimmedOrNull.refine(
      (value) => value === null || value.length <= INTRODUCTION_MAX_LENGTH,
      CLUB_FIELD_ERROR_MESSAGE.introduction
    ),
    meetingMethod: z.enum(['OFFLINE', 'ONLINE', 'BOTH']),
    sidoName: trimmedOrNull,
    sigunguName: trimmedOrNull,
    // 빈 칸은 NaN 으로 온다. 타입 오류로 두면 교차 규칙 문구가 함께 사라지므로 NaN 도 받아 refine 으로 거부한다
    maxMemberCount: z
      .union([z.number(), z.nan()])
      .refine(
        (value) => Number.isInteger(value) && value >= MIN_MEMBER_COUNT && value <= MAX_MEMBER_COUNT,
        CLUB_FIELD_ERROR_MESSAGE.maxMemberCount
      ),
    joinApprovalEnabled: z.boolean(),
    joinQuestion: trimmedOrNull,
    chatEnabled: z.boolean(),
    openChatUri: trimmedOrNull,
    regularSchedule: regularScheduleSchema.nullable(),
    representativeImage: clubImageSchema,
    coverImage: clubImageSchema,
  })
  .superRefine((value, ctx) => {
    const isPublic = value.visibility === 'PUBLIC';
    if (isPublic && (value.introduction === null || value.introduction.length < PUBLIC_INTRODUCTION_MIN_LENGTH)) {
      ctx.addIssue({ code: 'custom', path: ['introduction'], message: CLUB_FIELD_ERROR_MESSAGE.introduction });
    }
    if (isPublic && value.meetingMethod !== 'ONLINE' && value.sidoName === null) {
      ctx.addIssue({ code: 'custom', path: ['sidoName'], message: CLUB_FIELD_ERROR_MESSAGE.sidoName });
    }
    if (isPublic && !value.joinApprovalEnabled) {
      ctx.addIssue({ code: 'custom', path: ['joinApprovalEnabled'] });
    }
    if (value.joinApprovalEnabled && value.joinQuestion !== null && value.joinQuestion.length > JOIN_QUESTION_MAX_LENGTH) {
      ctx.addIssue({ code: 'custom', path: ['joinQuestion'] });
    }
    const { openChatUri } = value;
    if (
      !value.chatEnabled &&
      openChatUri !== null &&
      (!openChatUri.startsWith(OPEN_CHAT_URI_PREFIX) || openChatUri.length > OPEN_CHAT_URI_MAX_LENGTH)
    ) {
      ctx.addIssue({ code: 'custom', path: ['openChatUri'], message: CLUB_FIELD_ERROR_MESSAGE.openChatUri });
    }
  });

export type ClubRegisterFormValues = z.infer<typeof clubRegisterSchema>;
