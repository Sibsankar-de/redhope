import { z } from 'zod';

/** Fields Twilio sends on every voice webhook; other fields are ignored. */
export const twilioCallSchema = z.object({
  CallSid: z.string().trim().min(1).max(64),
  From: z.string().trim().min(1).max(40),
});

export const twilioSpeechSchema = twilioCallSchema.extend({
  SpeechResult: z.string().trim().max(2000).optional(),
});

export const twilioStatusSchema = twilioCallSchema.extend({
  CallStatus: z.string().trim().min(1).max(30),
});

export const turnResultQuerySchema = z.object({
  turn: z.string().trim().min(16).max(128),
});

export const audioTokenSchema = z.string().trim().min(16).max(128);

export type TwilioCallDto = z.infer<typeof twilioCallSchema>;
export type TwilioSpeechDto = z.infer<typeof twilioSpeechSchema>;
export type TwilioStatusDto = z.infer<typeof twilioStatusSchema>;
export type TurnResultQuery = z.infer<typeof turnResultQuerySchema>;
