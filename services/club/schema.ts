import { z } from 'zod';

import { trimText } from '@/shared/lib/blank-text';

import {
  ANNOUNCEMENT_FIELD_ERROR_MESSAGE,
  CLUB_FIELD_ERROR_MESSAGE,
  DEFAULT_IMAGE_COUNT,
  MEETING_FIELD_ERROR_MESSAGE,
  type MeetingFieldErrorKey,
} from './constants';
import type { ClubType, ClubVisibility, MeetingUpdateRequest } from './types';

const CLUB_NAME_MIN_LENGTH = 2;
const CLUB_NAME_MAX_LENGTH = 20;
const PUBLIC_INTRODUCTION_MIN_LENGTH = 20;
export const INTRODUCTION_MAX_LENGTH = 1000;
const MIN_MEMBER_COUNT = 2;
const MAX_MEMBER_COUNT = 50;
export const JOIN_QUESTION_MAX_LENGTH = 100;
export const OPEN_CHAT_URI_PREFIX = 'https://open.kakao.com/';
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

const basicInfoFields = {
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
};

type BasicInfoValues = z.infer<z.ZodObject<typeof basicInfoFields>>;

const addPublicClubIssues = (
  { introduction, meetingMethod, sidoName }: BasicInfoValues,
  ctx: z.RefinementCtx
): void => {
  if (introduction === null || introduction.length < PUBLIC_INTRODUCTION_MIN_LENGTH) {
    ctx.addIssue({ code: 'custom', path: ['introduction'], message: CLUB_FIELD_ERROR_MESSAGE.introduction });
  }
  if (meetingMethod !== 'ONLINE' && sidoName === null) {
    ctx.addIssue({ code: 'custom', path: ['sidoName'], message: CLUB_FIELD_ERROR_MESSAGE.sidoName });
  }
};

const isJoinQuestionValid = (joinQuestion: string | null): boolean =>
  joinQuestion === null || joinQuestion.length <= JOIN_QUESTION_MAX_LENGTH;

const isOpenChatUriValid = (openChatUri: string | null): boolean =>
  openChatUri === null ||
  (openChatUri.startsWith(OPEN_CHAT_URI_PREFIX) && openChatUri.length <= OPEN_CHAT_URI_MAX_LENGTH);

// 숨긴 칸(온라인의 지역, 승인 끔의 신청 질문, 채팅 켬의 오픈채팅 링크)은 서버가 무시하므로 검사하지 않는다
export const clubRegisterSchema = z
  .object({
    visibility: z.enum(['PUBLIC', 'PRIVATE']),
    ...basicInfoFields,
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
    if (isPublic) addPublicClubIssues(value, ctx);
    if (isPublic && !value.joinApprovalEnabled) {
      ctx.addIssue({ code: 'custom', path: ['joinApprovalEnabled'] });
    }
    if (value.joinApprovalEnabled && !isJoinQuestionValid(value.joinQuestion)) {
      ctx.addIssue({ code: 'custom', path: ['joinQuestion'] });
    }
    if (!value.chatEnabled && !isOpenChatUriValid(value.openChatUri)) {
      ctx.addIssue({ code: 'custom', path: ['openChatUri'], message: CLUB_FIELD_ERROR_MESSAGE.openChatUri });
    }
  });

export type ClubRegisterFormValues = z.infer<typeof clubRegisterSchema>;

// 공개 모임에만 걸리는 소개·지역 규칙이 있어서 모임의 공개 여부를 받는다
export const getBasicInfoSchema = (visibility: ClubVisibility) =>
  z.object(basicInfoFields).superRefine((value, ctx) => {
    if (visibility === 'PUBLIC') addPublicClubIssues(value, ctx);
  });

// 만들기와 같은 칸 이름(regularSchedule.*)으로 오류가 나와야 칸 문구를 함께 쓸 수 있어서 한 겹 감싼다
export const regularScheduleUpdateSchema = z.object({ regularSchedule: regularScheduleSchema });

export const openChatUriUpdateSchema = z.object({
  openChatUri: trimmedOrNull.refine(isOpenChatUriValid, CLUB_FIELD_ERROR_MESSAGE.openChatUri),
});

export const joinSettingUpdateSchema = z
  .object({ joinApprovalEnabled: z.boolean(), joinQuestion: trimmedOrNull })
  .refine((value) => !value.joinApprovalEnabled || isJoinQuestionValid(value.joinQuestion), {
    path: ['joinQuestion'],
  });

// 직접 입력 칸·안내문·장소는 입력 제한(maxLength)으로 먼저 막는다. 그래도 넘으면 서버 900004 가 저장 실패 토스트로 간다
export const MANUAL_BOOK_TITLE_MAX_LENGTH = 100;
export const MANUAL_BOOK_AUTHOR_MAX_LENGTH = 100;
// 검색에서 고른 책(ISBN 있음)의 상한이다. ISBN 이 없으면 위 직접 입력 상한을 쓴다
export const BOOK_TITLE_MAX_LENGTH = 255;
export const BOOK_AUTHOR_MAX_LENGTH = 255;
export const PLACE_MAX_LENGTH = 60;
export const ONLINE_URI_MAX_LENGTH = 255;
export const NOTICE_MAX_LENGTH = 1000;
// 서버 책 검색의 query 규칙(앞뒤 공백을 지운 2~100자)과 같다
export const BOOK_SEARCH_QUERY_MIN_LENGTH = 2;
export const BOOK_SEARCH_QUERY_MAX_LENGTH = 100;
const ONLINE_URI_PREFIX = 'https://';
const MIN_ATTENDEE_COUNT = 2;
const DT_LENGTH = 10;

export interface MeetingSchemaParams {
  now: string;
  clubType: ClubType;
  maxMemberCount: number;
  // 수정 화면만 준다. 참석 수보다 작은 정원을 막고, '지금 이후' 는 처음 값과 다른 일시 칸에만 판정한다
  attendeeCount?: number;
  initial?: MeetingUpdateRequest;
}

const isEmpty = (value: string | null): value is null | '' => value === null || value === '';

// 서버 errors[].field 와 같은 칸 이름으로 issue 를 남긴다. 결과는 MeetingUpdateRequest 모양이다
export const getMeetingSchema = ({ now, clubType, maxMemberCount, attendeeCount, initial }: MeetingSchemaParams) =>
  z
    .object({
      bookTitle: z.string().nullable(),
      bookAuthor: trimmedOrNull,
      bookIsbn: z.string().nullable(),
      startDtm: z.string().nullable(),
      endDtm: z.string().nullable(),
      rsvpDeadlineDtm: z.string().nullable(),
      meetingMethod: z.enum(['OFFLINE', 'ONLINE']),
      place: z.string().nullable(),
      onlineUri: z.string().nullable(),
      // 빈 칸·숫자 아닌 글은 NaN 으로 받는다. null 은 '제한 없음' 이다
      maxAttendeeCount: z.union([z.number(), z.nan()]).nullable(),
      presenterAccountId: z.number().nullable(),
      notice: trimmedOrNull,
    })
    .superRefine((value, ctx) => {
      const addIssue = (key: MeetingFieldErrorKey, message: string) =>
        ctx.addIssue({ code: 'custom', path: [key], message });
      const isAfterNowRequired = (key: 'startDtm' | 'rsvpDeadlineDtm') =>
        initial === undefined || value[key] !== initial[key];
      const { bookTitle, startDtm, endDtm, rsvpDeadlineDtm, place, onlineUri, maxAttendeeCount } = value;

      if (isEmpty(bookTitle)) addIssue('bookTitle', MEETING_FIELD_ERROR_MESSAGE.BOOK_REQUIRED);
      else if (bookTitle.trim() === '') addIssue('bookTitle', MEETING_FIELD_ERROR_MESSAGE.BLANK);

      if (startDtm === null || (isAfterNowRequired('startDtm') && !(now < startDtm))) {
        addIssue('startDtm', MEETING_FIELD_ERROR_MESSAGE.PAST_DTM);
      }
      const isEndDtmValid =
        endDtm !== null &&
        (startDtm === null || (startDtm < endDtm && startDtm.slice(0, DT_LENGTH) === endDtm.slice(0, DT_LENGTH)));
      if (!isEndDtmValid) addIssue('endDtm', MEETING_FIELD_ERROR_MESSAGE.END_DTM_NOT_AFTER_START);

      if (rsvpDeadlineDtm === null || (isAfterNowRequired('rsvpDeadlineDtm') && !(now < rsvpDeadlineDtm))) {
        addIssue('rsvpDeadlineDtm', MEETING_FIELD_ERROR_MESSAGE.PAST_DTM);
      } else if (startDtm !== null && !(rsvpDeadlineDtm < startDtm)) {
        addIssue('rsvpDeadlineDtm', MEETING_FIELD_ERROR_MESSAGE.RSVP_DEADLINE_NOT_BEFORE_START);
      }

      if (value.meetingMethod === 'OFFLINE') {
        if (isEmpty(place)) addIssue('place', MEETING_FIELD_ERROR_MESSAGE.PLACE_REQUIRED);
        else if (place.trim() === '') addIssue('place', MEETING_FIELD_ERROR_MESSAGE.BLANK);
      } else if (!isEmpty(onlineUri) && onlineUri.trim() === '') {
        addIssue('onlineUri', MEETING_FIELD_ERROR_MESSAGE.BLANK);
      } else {
        const trimmedOnlineUri = onlineUri?.trim() ?? '';
        if (!trimmedOnlineUri.startsWith(ONLINE_URI_PREFIX) || trimmedOnlineUri.length > ONLINE_URI_MAX_LENGTH) {
          addIssue('onlineUri', MEETING_FIELD_ERROR_MESSAGE.ONLINE_URI_INVALID);
        }
      }

      // 한 번 모임은 서버가 정원 값을 무시하고 모임 정원을 쓴다
      if (clubType === 'REGULAR' && maxAttendeeCount !== null) {
        if (
          !Number.isInteger(maxAttendeeCount) ||
          maxAttendeeCount < MIN_ATTENDEE_COUNT ||
          maxAttendeeCount > maxMemberCount
        ) {
          addIssue('maxAttendeeCount', MEETING_FIELD_ERROR_MESSAGE.MAX_ATTENDEE_COUNT_OUT_OF_RANGE(maxMemberCount));
        } else if (attendeeCount !== undefined && maxAttendeeCount < attendeeCount) {
          addIssue(
            'maxAttendeeCount',
            MEETING_FIELD_ERROR_MESSAGE.MAX_ATTENDEE_COUNT_BELOW_ATTENDEE_COUNT(attendeeCount)
          );
        }
      }
    })
    .transform((value): MeetingUpdateRequest => {
      const { bookTitle, startDtm, endDtm, rsvpDeadlineDtm } = value;
      if (bookTitle === null || startDtm === null || endDtm === null || rsvpDeadlineDtm === null) return z.NEVER;
      const isOffline = value.meetingMethod === 'OFFLINE';
      return {
        bookTitle: bookTitle.trim(),
        bookAuthor: value.bookAuthor,
        bookIsbn: value.bookIsbn,
        startDtm,
        endDtm,
        rsvpDeadlineDtm,
        meetingMethod: value.meetingMethod,
        place: isOffline ? (value.place?.trim() ?? null) : null,
        onlineUri: isOffline ? null : (value.onlineUri?.trim() ?? null),
        maxAttendeeCount: clubType === 'ONE_TIME' ? null : value.maxAttendeeCount,
        presenterAccountId: value.presenterAccountId,
        notice: value.notice,
      };
    });

export const JOIN_ANSWER_MAX_LENGTH = 300;

// 답은 앞뒤 공백을 지운 1~300자다. 공백만 넣은 답은 서버가 900004 로 거부하므로 같은 규칙으로 막는다
export const joinAnswerSchema = z.string().trim().min(1).max(JOIN_ANSWER_MAX_LENGTH);

// 출력은 MeetingUpdateRequest 라서, 폼이 채우는 쪽은 스키마 입력 모양이다
export type MeetingFormValues = z.input<ReturnType<typeof getMeetingSchema>>;

export const ANNOUNCEMENT_TITLE_MAX_LENGTH = 40;
export const ANNOUNCEMENT_TEXT_MAX_LENGTH = 2000;

const getAnnouncementFieldSchema = (maxLength: number) =>
  z
    .string()
    .overwrite(trimText)
    .min(1, ANNOUNCEMENT_FIELD_ERROR_MESSAGE.BLANK)
    .max(maxLength, ANNOUNCEMENT_FIELD_ERROR_MESSAGE.MAX_LENGTH_EXCEEDED(maxLength));

export const announcementSchema = z.object({
  announcementTitle: getAnnouncementFieldSchema(ANNOUNCEMENT_TITLE_MAX_LENGTH),
  announcementText: getAnnouncementFieldSchema(ANNOUNCEMENT_TEXT_MAX_LENGTH),
  pinned: z.boolean(),
});

export type AnnouncementFormValues = z.input<typeof announcementSchema>;
