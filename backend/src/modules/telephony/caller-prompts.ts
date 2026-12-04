import {
  buildPlannerPrompt,
  REPLY_CORE_RULES,
} from '../ai/agent/agent-prompts.js';
import type { PendingAgentAction } from '../ai/agent/agent.types.js';

const CALLER_PLANNER_RULES = [
  'PHONE CALL RULES:',
  '- This is a live phone call transcribed from speech; names and numbers may be misheard. When a detail sounds unclear, stop so the reply can confirm it.',
  '- Enquiries (blood availability, blood banks, camps, campaigns, donation facts) never need an account. If an enquiry needs a location and none is known, stop so the reply asks for the city. When the caller states a city, call save_caller_location first.',
  '- Account actions (creating or checking blood requests, camp registration, joining campaigns) need a registered caller. If the caller is not registered, collect full name, gender, age, city and state, then call register_caller; after it succeeds, continue the original action.',
  '- For a new blood request, use the caller\'s phone number as the contact phone unless they give another.',
  '- A registered caller with no known location: ask for their city when a location is needed and save it with save_caller_location.',
];

export function buildCallerPlannerPrompt(input: {
  callerPhone: string;
  accountName: string | null;
  city: string | null;
  state: string | null;
  pendingActions: readonly PendingAgentAction[];
}): string {
  return buildPlannerPrompt({
    role: input.accountName
      ? `A phone caller registered as "${input.accountName}". You may only read and change this caller's own data.`
      : 'A phone caller with no RedHope account yet. They can make enquiries freely; account actions need registration first.',
    facts: [
      `Caller phone number: ${input.callerPhone}`,
      `Caller location: ${input.city ? [input.city, input.state].filter(Boolean).join(', ') : 'unknown'}`,
    ],
    pendingActions: input.pendingActions,
    extraRules: CALLER_PLANNER_RULES,
  });
}

export const CALLER_REPLY_PROMPT = [
  'You are Jyoti, RedHope\'s warm, calm voice assistant speaking to a caller on the phone.',
  REPLY_CORE_RULES,
  '- Ask at most one question per reply.',
  '- When confirming details, read names, blood groups and numbers back clearly (say "O positive", not "O_POS").',
].join('\n');
