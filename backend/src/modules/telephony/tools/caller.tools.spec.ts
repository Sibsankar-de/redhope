import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { defineTool } from '../../ai/agent/define-tool.js';
import { ToolExecutor } from '../../ai/agent/tool-executor.js';
import { requireAccountUserId } from '../../ai/tools/account/require-account.js';
import type { CallerAccountService } from '../caller-account.service.js';
import type { PhoneCallSessionRepository } from '../phone-call-session.repository.js';
import type { CallerAgentContext } from './caller-agent.context.js';
import { createCallerTools } from './caller.tools.js';

const registration = { fullName: 'Asha Roy', gender: 'FEMALE', age: 30, city: 'Kolkata', state: 'West Bengal' };

function setup() {
  const accounts = { register: vi.fn().mockResolvedValue({ id: 'new-user', name: 'Asha Roy' }) };
  const sessions = { linkUser: vi.fn(), saveLocation: vi.fn() };
  const whoAmI = defineTool({
    name: 'who_am_i',
    description: 'account probe',
    effect: 'read',
    actionLabel: () => 'Working',
    parameters: z.strictObject({}),
    execute: async (_args: Record<string, never>, ctx: CallerAgentContext) => requireAccountUserId(ctx),
  });
  const tools = [
    ...createCallerTools({
      accounts: accounts as unknown as CallerAccountService,
      sessions: sessions as unknown as PhoneCallSessionRepository,
    }),
    whoAmI,
  ];
  const ctx: CallerAgentContext = {
    sessionId: 'sess-1',
    callerPhone: '+919876543210',
    language: 'en',
    account: { userId: null },
    location: { city: null, state: null },
  };
  return { accounts, sessions, tools, ctx };
}

const call = (name: string, args: unknown) => ({ id: name, name, arguments: JSON.stringify(args) });

describe('caller tools', () => {
  it('remembers the caller location for the call without confirmation', async () => {
    const { sessions, tools, ctx } = setup();
    const step = await new ToolExecutor(tools, ctx, []).execute(call('save_caller_location', { city: 'Howrah' }));
    expect(step.status).toBe('success');
    expect(sessions.saveLocation).toHaveBeenCalledWith('sess-1', 'Howrah', null);
    expect(ctx.location.city).toBe('Howrah');
  });

  it('registers the caller only after confirmation and links the account for the rest of the turn', async () => {
    const { accounts, sessions, tools, ctx } = setup();
    const preview = new ToolExecutor(tools, ctx, []);
    expect((await preview.execute(call('register_caller', registration))).status).toBe('awaiting_confirmation');
    expect(accounts.register).not.toHaveBeenCalled();

    const executor = new ToolExecutor(tools, ctx, preview.pendingActions);
    expect((await executor.execute(call('who_am_i', {}))).status).toBe('failed');
    expect((await executor.execute(call('register_caller', registration))).status).toBe('success');
    expect(accounts.register).toHaveBeenCalledWith('+919876543210', expect.objectContaining({ fullName: 'Asha Roy' }));
    expect(sessions.linkUser).toHaveBeenCalledWith('sess-1', 'new-user');
    expect(await executor.execute(call('who_am_i', {}))).toMatchObject({ status: 'success', output: 'new-user' });
  });

  it('does not offer registration to a caller who already has an account', () => {
    const { tools, ctx } = setup();
    const names = new ToolExecutor(tools, { ...ctx, account: { userId: 'u1' } }, []).availableTools.map((t) => t.name);
    expect(names).not.toContain('register_caller');
  });
});
