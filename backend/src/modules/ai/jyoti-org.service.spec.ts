import { describe, expect, it, vi } from 'vitest';
import {
  AvailabilityStatus,
  BloodGroup,
  BloodRequestStatus,
  CampRegistrationStatus,
  CampStatus,
  RequestUrgency,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { JyotiOrgService } from './jyoti-org.service.js';
import type { AiLlmProvider } from './providers/ai-llm.provider.js';

describe('JyotiOrgService', () => {
  const createMocks = () => {
    const mocks = {
      inventoryFindMany: vi.fn(),
      historyFindMany: vi.fn(),
      requestFindMany: vi.fn(),
      donationFindMany: vi.fn(),
      campFindMany: vi.fn(),
      convFindFirst: vi.fn(),
      convFindMany: vi.fn(),
      convCount: vi.fn(),
      convCreate: vi.fn(),
      convUpdate: vi.fn(),
      convDelete: vi.fn(),
      msgCreate: vi.fn(),
      generateTitle: vi.fn().mockResolvedValue('O+ Stock Check'),
    };

    const prisma = {
      bloodInventory: { findMany: mocks.inventoryFindMany },
      inventoryHistory: { findMany: mocks.historyFindMany },
      bloodRequest: { findMany: mocks.requestFindMany },
      donationRecord: { findMany: mocks.donationFindMany },
      donationCamp: { findMany: mocks.campFindMany },
      aiConversation: {
        findFirst: mocks.convFindFirst,
        findMany: mocks.convFindMany,
        count: mocks.convCount,
        create: mocks.convCreate,
        update: mocks.convUpdate,
        delete: mocks.convDelete,
      },
      aiMessage: { create: mocks.msgCreate },
    } as unknown as PrismaService;

    const orgAccess = {
      resolveForUser: vi.fn().mockResolvedValue({
        organization: {
          id: 'org-1',
          name: 'Hope Blood Bank',
          city: 'Kolkata',
          state: 'WB',
          verificationStatus: VerificationStatus.VERIFIED,
          ownerId: 'owner-1',
        },
        staffRole: 'OWNER',
        permissions: ['VIEW_REPORTS'],
      }),
    } as unknown as OrganizationAccessService;

    const llm = {
      isConfigured: vi.fn().mockReturnValue(false),
      generateText: vi.fn().mockResolvedValue(null),
      generateTitle: mocks.generateTitle,
      streamText: vi.fn().mockImplementation(async function* () {}),
    } as unknown as AiLlmProvider;

    const service = new JyotiOrgService(prisma, orgAccess, llm);
    return { service, mocks };
  };

  it('computes shortage and expiry insights from inventory, history, and demand', async () => {
    const { service, mocks } = createMocks();
    const oldDate = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000);
    const recentDate = new Date();

    mocks.inventoryFindMany.mockResolvedValue([
      {
        id: 'inv-1',
        bloodGroup: BloodGroup.O_NEG,
        unitsAvailable: 1,
        status: AvailabilityStatus.CRITICAL,
        updatedAt: recentDate,
      },
      {
        id: 'inv-2',
        bloodGroup: BloodGroup.AB_POS,
        unitsAvailable: 12,
        status: AvailabilityStatus.AVAILABLE,
        updatedAt: oldDate,
      },
    ]);
    mocks.historyFindMany.mockResolvedValue([]);
    mocks.requestFindMany.mockResolvedValue([
      {
        bloodGroup: BloodGroup.O_NEG,
        unitsRequired: 4,
        unitsFulfilled: 0,
      },
    ]);

    const insights = await service.getInventoryInsights('owner-1');

    expect(insights.availabilitySummary.totalUnits).toBe(13);
    expect(insights.shortageInsights).toHaveLength(1);
    expect(insights.shortageInsights[0]?.bloodGroup).toBe(BloodGroup.O_NEG);
    expect(insights.shortageInsights[0]?.deficitEstimate).toBe(3);

    expect(
      insights.expiryInsights.some(
        (e) => e.bloodGroup === BloodGroup.AB_POS && e.riskLevel === 'HIGH',
      ),
    ).toBe(true);
  });

  it('builds operational summary across requests, donations, and camps', async () => {
    const { service, mocks } = createMocks();

    mocks.requestFindMany.mockResolvedValue([
      {
        id: 'r1',
        status: BloodRequestStatus.OPEN,
        urgency: RequestUrgency.CRITICAL,
        unitsRequired: 3,
        unitsFulfilled: 0,
      },
      {
        id: 'r2',
        status: BloodRequestStatus.FULFILLED,
        urgency: RequestUrgency.HIGH,
        unitsRequired: 2,
        unitsFulfilled: 2,
      },
    ]);

    mocks.donationFindMany.mockResolvedValue([
      {
        id: 'd1',
        unitsDonated: 1,
        verifiedByOrg: false,
        donationDate: new Date(),
      },
    ]);

    mocks.campFindMany.mockResolvedValue([
      {
        id: 'c1',
        status: CampStatus.UPCOMING,
        registrations: [{ status: CampRegistrationStatus.DONATED }],
      },
    ]);

    const summary = await service.getOperationalSummary('owner-1');

    expect(summary.requestSummary.openRequests).toBe(1);
    expect(summary.requestSummary.criticalOpenRequests).toBe(1);
    expect(summary.requestSummary.fulfilmentRatePercent).toBe(50);
    expect(summary.donationSummary.unverifiedDonations).toBe(1);
    expect(summary.campSummary.convertedDonations).toBe(1);
    expect(summary.workflowAssistance.length).toBeGreaterThan(0);
  });

  it('answers natural-language organization queries and persists conversation', async () => {
    const { service, mocks } = createMocks();
    mocks.convCreate.mockResolvedValue({ id: 'org-conv-1' });
    mocks.msgCreate.mockResolvedValue({ id: 'org-msg-1' });
    mocks.inventoryFindMany.mockResolvedValue([
      {
        id: 'inv-1',
        bloodGroup: BloodGroup.O_POS,
        unitsAvailable: 20,
        status: AvailabilityStatus.AVAILABLE,
        updatedAt: new Date(),
      },
    ]);
    mocks.historyFindMany.mockResolvedValue([]);
    mocks.requestFindMany.mockResolvedValue([]);

    const res = await service.queryOrganization('owner-1', {
      query: 'How much O+ stock do we have?',
      language: 'en',
    });

    expect(res.conversationId).toBe('org-conv-1');
    expect(res.intent).toBe('ORG_INVENTORY_QUERY');
    expect(res.answer).toContain('20 unit(s)');
  });

  it('generates an LLM title only for new chat rooms and skips it for existing rooms', async () => {
    const { service, mocks } = createMocks();
    mocks.convCreate.mockResolvedValue({
      id: 'room-new',
      title: 'O+ Stock Check',
    });

    const newRoom = await service.prepareChatRoom('owner-1', {
      message: 'Check O+ stock',
    });

    expect(mocks.generateTitle).toHaveBeenCalledTimes(1);
    expect(newRoom.conversationId).toBe('room-new');
    expect(newRoom.title).toBe('O+ Stock Check');

    mocks.convFindFirst.mockResolvedValue({
      id: 'room-existing',
      title: 'Existing Room',
      messages: [{ role: 'USER', content: 'Previous question' }],
    });

    const existingRoom = await service.prepareChatRoom('owner-1', {
      conversationId: 'room-existing',
      message: 'Follow up question',
    });

    expect(mocks.generateTitle).toHaveBeenCalledTimes(1);
    expect(existingRoom.conversationId).toBe('room-existing');
    expect(existingRoom.history).toEqual([
      { role: 'user', content: 'Previous question' },
    ]);
  });

  it('lists organization chat rooms', async () => {
    const { service, mocks } = createMocks();
    const now = new Date();
    mocks.convFindMany.mockResolvedValue([
      {
        id: 'room-1',
        title: 'Shortage Alert',
        language: 'en',
        createdAt: now,
        updatedAt: now,
        _count: { messages: 4 },
      },
    ]);
    mocks.convCount.mockResolvedValue(1);

    const res = await service.listConversations('owner-1', {
      page: 1,
      limit: 20,
    });

    expect(res.items).toHaveLength(1);
    expect(res.items[0]).toMatchObject({
      id: 'room-1',
      title: 'Shortage Alert',
      messageCount: 4,
    });
  });

  it('persists error reply and emits error event when LLM stream fails', async () => {
    const { service, mocks } = createMocks();
    mocks.requestFindMany.mockResolvedValue([]);
    mocks.donationFindMany.mockResolvedValue([]);
    mocks.campFindMany.mockResolvedValue([]);
    mocks.msgCreate
      .mockResolvedValueOnce({ id: 'user-msg-1' })
      .mockResolvedValueOnce({ id: 'err-msg-1' });
    mocks.convUpdate.mockResolvedValue({ id: 'room-1' });

    const emitted: Array<{ event: string; data: unknown }> = [];
    await service.streamChatResponse(
      'owner-1',
      {
        conversationId: 'room-1',
        title: 'Test Room',
        language: 'en',
        organizationName: 'Hope Blood Bank',
        history: [],
      },
      'Hello',
      (event, data) => emitted.push({ event, data }),
    );

    expect(mocks.msgCreate).toHaveBeenLastCalledWith({
      data: expect.objectContaining({
        conversationId: 'room-1',
        content: 'Something went wrong. Try again.',
        metadata: expect.objectContaining({ isError: true }),
      }),
    });
    expect(emitted).toEqual([
      {
        event: 'error',
        data: {
          messageId: 'err-msg-1',
          conversationId: 'room-1',
          title: 'Test Room',
          isError: true,
          message: 'Something went wrong. Try again.',
        },
      },
    ]);
  });
});
