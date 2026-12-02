import { describe, expect, it, vi } from 'vitest';
import {
  AvailabilityStatus,
  BloodGroup,
  CampStatus,
  RequestUrgency,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { RequestsService } from '../requests/requests.service.js';
import { JyotiUserService } from './jyoti-user.service.js';
import type { AiLlmProvider } from './providers/ai-llm.provider.js';

describe('JyotiUserService', () => {
  const createMocks = () => {
    const mocks = {
      userFindUnique: vi.fn(),
      inventoryFindMany: vi.fn(),
      orgFindMany: vi.fn(),
      campFindMany: vi.fn(),
      campCount: vi.fn(),
      requestCount: vi.fn(),
      convFindUnique: vi.fn(),
      convCreate: vi.fn(),
      convUpdate: vi.fn(),
      convFindMany: vi.fn(),
      convCount: vi.fn(),
      convDelete: vi.fn(),
      msgCreate: vi.fn(),
      createRequest: vi.fn(),
    };

    const prisma = {
      user: { findUnique: mocks.userFindUnique },
      bloodInventory: { findMany: mocks.inventoryFindMany },
      organization: { findMany: mocks.orgFindMany },
      donationCamp: { findMany: mocks.campFindMany, count: mocks.campCount },
      bloodRequest: { count: mocks.requestCount },
      aiConversation: {
        findUnique: mocks.convFindUnique,
        create: mocks.convCreate,
        update: mocks.convUpdate,
        findMany: mocks.convFindMany,
        count: mocks.convCount,
        delete: mocks.convDelete,
      },
      aiMessage: { create: mocks.msgCreate },
    } as unknown as PrismaService;

    const llm = {
      isConfigured: vi.fn().mockReturnValue(false),
      generateText: vi.fn().mockResolvedValue(null),
    } as unknown as AiLlmProvider;

    const requestsService = {
      createRequest: mocks.createRequest,
    } as unknown as RequestsService;

    const service = new JyotiUserService(prisma, llm, requestsService);
    return { service, mocks };
  };

  it('answers blood donation FAQ with localized disclaimer', async () => {
    const { service } = createMocks();
    const res = await service.answerFaq({
      question: 'Who is eligible to donate blood?',
      language: 'hi',
    });

    expect(res.matchedTopic).toBe('eligibility');
    expect(res.language).toBe('hi');
    expect(res.navigationTarget).toBe('donor_hub');
    expect(res.disclaimer).toContain('ज्योति');
  });

  it('performs natural-language blood search and computes distance', async () => {
    const { service, mocks } = createMocks();
    mocks.inventoryFindMany.mockResolvedValue([
      {
        id: 'inv-1',
        bloodGroup: BloodGroup.O_POS,
        unitsAvailable: 8,
        status: AvailabilityStatus.LOW,
        organization: {
          id: 'org-1',
          name: 'City Blood Bank',
          type: 'BLOOD_BANK',
          phone: '1234567890',
          address: 'Main Rd',
          city: 'Kolkata',
          state: 'WB',
          latitude: 22.5726,
          longitude: 88.3639,
        },
      },
    ]);
    mocks.orgFindMany.mockResolvedValue([]);
    mocks.campFindMany.mockResolvedValue([]);

    const res = await service.naturalLanguageSearch({
      query: 'Need O+ blood in Kolkata',
      target: 'BLOOD',
      lat: 22.57,
      lng: 88.36,
      radiusKm: 25,
      limit: 10,
    });

    expect(res.extracted.bloodGroup).toBe(BloodGroup.O_POS);
    expect(res.extracted.city).toBe('Kolkata');
    expect(res.results.bloodAvailability).toHaveLength(1);
    expect(res.results.bloodAvailability[0]?.distanceKm).toBeLessThan(1);
  });

  it('requests clarification when required fields are missing and creates request when complete', async () => {
    const { service, mocks } = createMocks();
    mocks.userFindUnique.mockResolvedValue({
      phone: '+919999999999',
      city: 'Pune',
      state: 'MH',
      address: 'MG Road',
      latitude: null,
      longitude: null,
    });

    const incomplete = await service.createRequestFromText('user-1', {
      text: 'Need urgent blood',
      confirm: true,
    });
    expect(incomplete.created).toBe(false);
    expect(incomplete.needsClarification).toBe(true);
    expect(incomplete.missingFields).toContain('bloodGroup');
    expect(incomplete.missingFields).toContain('patientName');

    mocks.createRequest.mockResolvedValue({
      id: 'req-1',
      bloodGroup: BloodGroup.A_POS,
    });

    const complete = await service.createRequestFromText('user-1', {
      text: 'Emergency for Anita Sharma, need 2 units of A+ blood in Pune',
      confirm: true,
    });

    expect(complete.created).toBe(true);
    expect(mocks.createRequest).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        patientName: 'Anita Sharma',
        bloodGroup: BloodGroup.A_POS,
        unitsRequired: 2,
        urgency: RequestUrgency.CRITICAL,
        city: 'Pune',
      }),
    );
  });

  it('recommends camps ranked by city match and donor eligibility', async () => {
    const { service, mocks } = createMocks();
    mocks.userFindUnique.mockResolvedValue({
      city: 'Kolkata',
      latitude: null,
      longitude: null,
      donorProfile: {
        bloodGroup: BloodGroup.O_POS,
        lastDonationDate: null,
        isAvailable: true,
        city: 'Kolkata',
      },
    });

    mocks.campFindMany.mockResolvedValue([
      {
        id: 'camp-other',
        title: 'Delhi Drive',
        venueName: 'Hall A',
        address: 'Addr 1',
        city: 'Delhi',
        state: 'DL',
        latitude: null,
        longitude: null,
        startTime: new Date(),
        endTime: new Date(Date.now() + 86400000),
        status: CampStatus.UPCOMING,
        capacity: 50,
        organization: { id: 'org-2', name: 'Delhi Org', city: 'Delhi' },
        _count: { registrations: 5 },
      },
      {
        id: 'camp-kol',
        title: 'Kolkata Mega Camp',
        venueName: 'Hall B',
        address: 'Addr 2',
        city: 'Kolkata',
        state: 'WB',
        latitude: null,
        longitude: null,
        startTime: new Date(),
        endTime: new Date(Date.now() + 86400000),
        status: CampStatus.UPCOMING,
        capacity: 50,
        organization: { id: 'org-1', name: 'Kol Org', city: 'Kolkata' },
        _count: { registrations: 10 },
      },
    ]);

    const res = await service.getRecommendedCamps('user-1', {
      radiusKm: 50,
      limit: 5,
    });

    expect(res.isEligibleToDonate).toBe(true);
    expect(res.recommendations[0]?.id).toBe('camp-kol');
    expect(res.recommendations[0]?.recommendationReason).toContain('Kolkata');
  });

  it('persists multi-turn chat messages in AiConversation', async () => {
    const { service, mocks } = createMocks();
    mocks.convCreate.mockResolvedValue({
      id: 'conv-1',
      userId: 'user-1',
    });
    mocks.msgCreate.mockResolvedValue({ id: 'msg-2' });
    mocks.convUpdate.mockResolvedValue({ id: 'conv-1' });

    const res = await service.chat('user-1', {
      message: 'How often can I donate blood?',
      language: 'en',
    });

    expect(res.conversationId).toBe('conv-1');
    expect(res.intent).toBe('FAQ');
    expect(res.reply).toContain('90 days');
    expect(mocks.msgCreate).toHaveBeenCalledTimes(2);
  });
});
