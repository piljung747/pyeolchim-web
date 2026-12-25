import { z } from 'zod';

import type { ChatMessageResponse, ChatStreamEvent } from './types';

const chatMessageSchema = z.object({
  messageId: z.number(),
  accountId: z.number(),
  nickname: z.string().nullable(),
  memberRole: z.enum(['LEADER', 'SUB_LEADER', 'MEMBER']).nullable(),
  messageText: z.string().nullable(),
  sendDtm: z.string(),
  deleted: z.boolean(),
  hasMyReport: z.boolean(),
  messageRegisterReqId: z.string().nullable(),
  changeSeq: z.number(),
}) satisfies z.ZodType<ChatMessageResponse>;

export const chatStreamEventSchema = z.discriminatedUnion('eventType', [
  z.object({ eventType: z.literal('HEARTBEAT') }),
  z.object({ eventType: z.literal('MESSAGE_CHANGED'), data: chatMessageSchema }),
  z.object({ eventType: z.literal('READY'), data: z.object({ lastChangeSeq: z.number() }) }),
  z.object({ eventType: z.literal('CHAT_CHANGED') }),
  z.object({ eventType: z.literal('RESET') }),
  z.object({ eventType: z.literal('ACCESS_ENDED'), data: z.object({ code: z.string() }) }),
]) satisfies z.ZodType<ChatStreamEvent>;
