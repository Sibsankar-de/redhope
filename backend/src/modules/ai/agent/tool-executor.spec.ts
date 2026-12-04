import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { defineTool } from './define-tool.js';
import { ToolExecutor } from './tool-executor.js';

interface Ctx {
  userId: string;
  canWrite: boolean;
}

const ctx: Ctx = { userId: 'user-1', canWrite: true };

function setup() {
  const readImpl = vi.fn(async (args: { q: string }, c: Ctx) => ({ q: args.q, user: c.userId }));
  const writeImpl = vi.fn(async (args: { amount: number }, c: Ctx) => ({ done: args.amount, user: c.userId }));
  const tools = [
    defineTool({
      name: 'lookup',
      description: 'read',
      effect: 'read',
      actionLabel: () => 'Working',
      parameters: z.strictObject({ q: z.string() }),
      execute: readImpl,
    }),
    defineTool({
      name: 'change',
      description: 'write',
      effect: 'write',
      actionLabel: () => 'Working',
      isAvailable: (c: Ctx) => c.canWrite,
      parameters: z.strictObject({ amount: z.number().int() }),
      execute: writeImpl,
    }),
    defineTool({
      name: 'forbidden',
      description: 'throws',
      effect: 'read',
      actionLabel: () => 'Working',
      parameters: z.strictObject({}),
      execute: async () => {
        throw new ForbiddenException('Not your request');
      },
    }),
    defineTool({
      name: 'crash',
      description: 'throws',
      effect: 'read',
      actionLabel: () => 'Working',
      parameters: z.strictObject({}),
      execute: async () => {
        throw new Error('db exploded: secret connection string');
      },
    }),
  ];
  return { tools, readImpl, writeImpl };
}

const call = (name: string, args: unknown) => ({ id: `c-${name}`, name, arguments: JSON.stringify(args) });

describe('ToolExecutor', () => {
  it('runs read tools with the server-built context', async () => {
    const { tools } = setup();
    const executor = new ToolExecutor(tools, ctx, []);
    const step = await executor.execute(call('lookup', { q: 'O+' }));
    expect(step).toMatchObject({ status: 'success', output: { q: 'O+', user: 'user-1' } });
  });

  it('rejects unknown argument keys such as an injected userId', async () => {
    const { tools, readImpl } = setup();
    const executor = new ToolExecutor(tools, ctx, []);
    const step = await executor.execute(call('lookup', { q: 'O+', userId: 'victim' }));
    expect(step.status).toBe('failed');
    expect(step.error).toContain('Invalid arguments');
    expect(readImpl).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON and unknown tools', async () => {
    const { tools } = setup();
    const executor = new ToolExecutor(tools, ctx, []);
    expect((await executor.execute({ id: '1', name: 'lookup', arguments: '{bad' })).error).toBe(
      'Arguments were not valid JSON.',
    );
    expect((await executor.execute(call('drop_tables', {}))).status).toBe('failed');
  });

  it('hides tools unavailable to the context', async () => {
    const { tools, writeImpl } = setup();
    const executor = new ToolExecutor(tools, { ...ctx, canWrite: false }, [
      { tool: 'change', args: { amount: 1 } },
    ]);
    expect(executor.availableTools.map((t) => t.name)).not.toContain('change');
    expect((await executor.execute(call('change', { amount: 1 }))).status).toBe('failed');
    expect(writeImpl).not.toHaveBeenCalled();
  });

  it('holds unconfirmed write actions as pending instead of executing them', async () => {
    const { tools, writeImpl } = setup();
    const executor = new ToolExecutor(tools, ctx, []);
    const step = await executor.execute(call('change', { amount: 3 }));
    expect(step.status).toBe('awaiting_confirmation');
    expect(writeImpl).not.toHaveBeenCalled();
    expect(executor.pendingActions).toEqual([{ tool: 'change', args: { amount: 3 } }]);
  });

  it('executes a write only with exactly the approved arguments, at most once', async () => {
    const { tools, writeImpl } = setup();
    const executor = new ToolExecutor(tools, ctx, [{ tool: 'change', args: { amount: 3 } }]);

    expect((await executor.execute(call('change', { amount: 4 }))).status).toBe('awaiting_confirmation');
    expect((await executor.execute(call('change', { amount: 3 }))).status).toBe('success');
    expect((await executor.execute(call('change', { amount: 3 }))).status).toBe('failed');
    expect(writeImpl).toHaveBeenCalledTimes(1);
  });

  it('reports domain errors to the model but masks unexpected ones', async () => {
    const { tools } = setup();
    const executor = new ToolExecutor(tools, ctx, []);
    expect((await executor.execute(call('forbidden', {}))).error).toBe('Not your request');
    const crashed = await executor.execute(call('crash', {}));
    expect(crashed.error).toBe('The action failed due to an internal error.');
    expect(crashed.error).not.toContain('secret');
  });
  it('answers a repeated reusable call from conversation memory without running it', async () => {
    const profile = vi.fn(async () => ({ name: 'Asha', city: 'Kolkata' }));
    const tools = [
      defineTool({
        name: 'get_profile',
        description: 'profile',
        effect: 'read',
        reusable: true,
        actionLabel: () => 'Checking your profile',
        parameters: z.strictObject({}),
        execute: profile,
      }),
    ];
    const first = new ToolExecutor(tools, ctx, []);
    expect((await first.execute(call('get_profile', {}))).fromMemory).toBeUndefined();
    expect(first.facts).toEqual([
      { tool: 'get_profile', args: {}, output: { name: 'Asha', city: 'Kolkata' }, recordedAt: expect.any(String) },
    ]);

    const onStart = vi.fn();
    const nextTurn = new ToolExecutor(tools, ctx, [], first.facts);
    const step = await nextTurn.execute(call('get_profile', {}), onStart);

    expect(step).toMatchObject({ status: 'success', fromMemory: true, output: { name: 'Asha', city: 'Kolkata' } });
    expect(profile).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();
  });

  it('forgets remembered results after a successful write, since it may have changed them', async () => {
    const { tools } = setup();
    const fact = { tool: 'lookup', args: { q: 'x' }, output: 1, recordedAt: new Date().toISOString() };
    const executor = new ToolExecutor(tools, ctx, [{ tool: 'change', args: { amount: 1 } }], [fact]);

    await executor.execute(call('change', { amount: 1 }));

    expect(executor.facts).toEqual([]);
  });
});
