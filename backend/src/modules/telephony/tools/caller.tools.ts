import { ConflictException } from '@nestjs/common';
import { z } from 'zod';
import { Gender } from '../../../generated/prisma/client.js';
import type { AgentTool } from '../../ai/agent/agent.types.js';
import { defineTool } from '../../ai/agent/define-tool.js';
import type { CallerAccountService } from '../caller-account.service.js';
import type { PhoneCallSessionRepository } from '../phone-call-session.repository.js';
import type { CallerAgentContext } from './caller-agent.context.js';

export interface CallerToolDeps {
  accounts: CallerAccountService;
  sessions: PhoneCallSessionRepository;
}

export function createCallerTools(deps: CallerToolDeps): AgentTool<CallerAgentContext>[] {
  return [
    defineTool({
      name: 'save_caller_location',
      description:
        "Remember the city (and state, if given) the caller says they are in, for location-based searches during this call. Use it as soon as the caller tells you their location.",
      effect: 'session',
      actionLabel: (args) => `Noting your location: ${args.city}`,
      parameters: z.strictObject({
        city: z.string().trim().min(2).max(100),
        state: z.string().trim().min(2).max(100).optional(),
      }),
      execute: async (args, ctx: CallerAgentContext) => {
        const state = args.state ?? null;
        await deps.sessions.saveLocation(ctx.sessionId, args.city, state);
        ctx.location.city = args.city;
        ctx.location.state = state;
        return { saved: true, city: args.city, state };
      },
    }),
    defineTool({
      name: 'register_caller',
      description:
        "Create a RedHope account for an unregistered caller with their phone number. Needed only before account actions such as creating a blood request; never for enquiries. Collect every field from the caller first.",
      effect: 'write',
      actionLabel: () => 'Preparing your RedHope registration',
      intent: 'CREATE_REQUEST',
      isAvailable: (ctx: CallerAgentContext) => ctx.account.userId === null,
      parameters: z.strictObject({
        fullName: z.string().trim().min(2).max(120),
        gender: z.enum([Gender.MALE, Gender.FEMALE, Gender.OTHER, Gender.PREFER_NOT_TO_SAY]),
        age: z.number().int().min(1).max(120),
        city: z.string().trim().min(2).max(100),
        state: z.string().trim().min(2).max(100),
        address: z.string().trim().min(3).max(255).optional(),
      }),
      execute: async (args, ctx: CallerAgentContext) => {
        if (ctx.account.userId) {
          throw new ConflictException('The caller already has an account.');
        }
        const account = await deps.accounts.register(ctx.callerPhone, {
          ...args,
          preferredLanguage: ctx.language,
        });
        await deps.sessions.linkUser(ctx.sessionId, account.id);
        await deps.sessions.saveLocation(ctx.sessionId, args.city, args.state);
        ctx.account.userId = account.id;
        ctx.location.city = args.city;
        ctx.location.state = args.state;
        return { registered: true, name: account.name, phone: ctx.callerPhone };
      },
    }),
  ];
}
