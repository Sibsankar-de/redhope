import { describe, expect, it, vi } from 'vitest';
import { AiAudience, UserRole, VerificationStatus } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { AgentConversationRepository } from './agent/agent-conversation.repository.js';
import type { AgentFinalizer, AgentRunInput, AgentTrace } from './agent/agent.types.js';
import type { JyotiAgentRunner } from './agent/jyoti-agent.runner.js';
import type { TextReplyService } from './agent/text-reply.service.js';
import { JyotiOrgAgentService } from './jyoti-org-agent.service.js';
import type { AiLlmProvider } from './providers/ai-llm.provider.js';
import type { JyotiToolsets } from './tools/jyoti-toolsets.js';

const actor = { id: 'staff-1', email: null, role: UserRole.ORGANIZATION, isActive: true };
const access = {
  organization: {
    id: 'org-1',
    name: 'Hope Blood Bank',
    verificationStatus: VerificationStatus.VERIFIED,
    city: 'Kolkata',
    state: 'WB',
    ownerId: 'owner-1',
  },
  staffRole: 'OWNER' as const,
  permissions: ['VIEW_REPORTS' as const],
};

const trace: AgentTrace = {
  stopReason: 'ready',
  facts: [],
  pendingActions: [{ tool: 'update_blood_inventory', args: { unitsAvailable: 5 } }],
  steps: [],
};

function setup(streamResult: { ok: true; text: string } | { ok: false; error: string }) {
  const prisma = {
    aiConversation: {
      findFirst: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: 'room-new', title: 'O+ Stock Check' }),
      update: vi.fn(),
    },
    aiMessage: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 'msg-1' }),
    },
    organization: { findUniqueOrThrow: vi.fn().mockResolvedValue({ latitude: 22.5, longitude: 88.3 }) },
  };
  const llm = { generateTitle: vi.fn().mockResolvedValue('O+ Stock Check') };
  const run = vi.fn(async (input: AgentRunInput<unknown>, finalize: AgentFinalizer<unknown>) => ({
    ...trace,
    output: await finalize({ systemPrompt: 's', messages: [], language: input.language, fallbackText: 'fb' }, trace),
  }));
  const service = new JyotiOrgAgentService(
    prisma as unknown as PrismaService,
    { resolveForUser: vi.fn().mockResolvedValue(access) } as unknown as OrganizationAccessService,
    new AgentConversationRepository(prisma as unknown as PrismaService),
    { run } as unknown as JyotiAgentRunner,
    { organization: [] } as unknown as JyotiToolsets,
    { replyStream: vi.fn().mockResolvedValue(streamResult) } as unknown as TextReplyService,
    llm as unknown as AiLlmProvider,
  );
  return { service, prisma, llm, run };
}

describe('JyotiOrgAgentService', () => {
  it('titles only new rooms and scopes existing rooms to the organization audience', async () => {
    const { service, prisma, llm } = setup({ ok: true, text: 'ok' });

    const created = await service.openRoom(actor, { message: 'Check O+ stock' });
    expect(created.id).toBe('room-new');
    expect(llm.generateTitle).toHaveBeenCalledTimes(1);

    prisma.aiConversation.findFirst.mockResolvedValue({ id: 'room-1', title: 'Existing' });
    await service.openRoom(actor, { message: 'Follow up', conversationId: 'room-1' });
    expect(llm.generateTitle).toHaveBeenCalledTimes(1);
    expect(prisma.aiConversation.findFirst).toHaveBeenCalledWith({
      where: { id: 'room-1', userId: 'staff-1', audience: AiAudience.ORGANIZATION, organizationId: 'org-1' },
      select: { id: true, title: true },
    });
  });

  it('streams the reply and reports pending actions on done', async () => {
    const { service, run } = setup({ ok: true, text: 'Updated preview' });
    const room = await service.openRoom(actor, { message: 'Set O+ to 5' });
    const events: Array<[string, unknown]> = [];

    await service.streamReply(room, 'Set O+ to 5', (e, d) => events.push([e, d]));

    expect(run.mock.calls[0]![0].context).toMatchObject({ actor, access });
    expect(events.at(-1)).toEqual([
      'done',
      expect.objectContaining({ conversationId: 'room-new', awaitingConfirmation: true }),
    ]);
  });

  it('persists an error reply without carrying previews forward when streaming fails', async () => {
    const { service, prisma } = setup({ ok: false, error: 'upstream down' });
    const room = await service.openRoom(actor, { message: 'Hello' });
    const events: Array<[string, unknown]> = [];

    await service.streamReply(room, 'Hello', (e, d) => events.push([e, d]));

    const saved = prisma.aiMessage.create.mock.calls.at(-1)![0].data;
    expect(saved.content).toBe('Something went wrong. Try again.');
    expect(saved.metadata).toMatchObject({ isError: true, errorDetail: 'upstream down', agent: { pendingActions: [] } });
    expect(events.at(-1)![0]).toBe('error');
  });
});
