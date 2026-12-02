import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import {
  AiAudience,
  AiMessageRole,
  BloodRequestStatus,
  CampStatus,
  Prisma,
  RequestUrgency,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RequestsService } from '../requests/requests.service.js';
import {
  getDisclaimer,
  getLocalizedGreeting,
  matchFaq,
  matchNavigation,
} from './domain/jyoti-knowledge.js';
import {
  classifyUserIntent,
  extractBloodGroup,
  extractCity,
  extractRequestFields,
  formatBloodGroupLabel,
  type UserAiIntent,
} from './domain/nlp-extractor.js';
import { AiLlmProvider } from './providers/ai-llm.provider.js';
import type {
  CampRecommendationsQuery,
  ChatDto,
  ConversationalCreateRequestDto,
  ExtractRequestDto,
  FaqQueryDto,
  ListConversationsQuery,
  NaturalSearchDto,
} from './schemas/ai.schemas.js';

const DONATION_COOLDOWN_DAYS = 90;

@Injectable()
export class JyotiUserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: AiLlmProvider,
    private readonly requestsService: RequestsService,
  ) {}

  async answerFaq(dto: FaqQueryDto) {
    const language = dto.language ?? 'en';
    const faq = matchFaq(dto.question);
    const nav = matchNavigation(dto.question);

    const baseAnswer = faq
      ? faq.answer
      : nav
        ? `${nav.label}: ${nav.description}`
        : `${getLocalizedGreeting(language)} You can ask me about blood donation eligibility, preparing for donation, searching blood availability, finding nearby blood banks or camps, or creating an emergency request.`;

    const llmReply = await this.llm.generateText({
      systemPrompt:
        'You are Jyoti, RedHope blood donation assistant. Answer concisely and kindly using the provided reference facts. Never give medical diagnoses.',
      userPrompt: `Question: ${dto.question}\nReference: ${baseAnswer}`,
      language,
    });

    return {
      question: dto.question,
      language,
      answer: llmReply ?? baseAnswer,
      matchedTopic: faq?.id ?? null,
      navigationTarget: faq?.navigationTarget ?? nav?.target ?? null,
      disclaimer: getDisclaimer(language),
    };
  }

  async naturalLanguageSearch(dto: NaturalSearchDto, userId?: string) {
    const language = dto.language ?? 'en';
    const extractedBloodGroup = extractBloodGroup(dto.query);
    let resolvedCity = dto.city ?? extractCity(dto.query);

    if (!resolvedCity && userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { city: true },
      });
      resolvedCity = user?.city ?? undefined;
    }

    const searchBlood =
      dto.target === 'ALL' ||
      dto.target === 'BLOOD' ||
      extractedBloodGroup !== undefined;
    const searchOrgs = dto.target === 'ALL' || dto.target === 'ORGANIZATION';
    const searchCamps = dto.target === 'ALL' || dto.target === 'CAMP';

    const hasCoords = dto.lat !== undefined && dto.lng !== undefined;

    const [bloodRows, orgRows, campRows] = await Promise.all([
      searchBlood
        ? this.prisma.bloodInventory.findMany({
            where: {
              unitsAvailable: { gt: 0 },
              ...(extractedBloodGroup
                ? { bloodGroup: extractedBloodGroup }
                : {}),
              organization: {
                verificationStatus: VerificationStatus.VERIFIED,
                ...(resolvedCity
                  ? { city: { contains: resolvedCity, mode: 'insensitive' } }
                  : {}),
              },
            },
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                  phone: true,
                  address: true,
                  city: true,
                  state: true,
                  latitude: true,
                  longitude: true,
                },
              },
            },
            take: dto.limit,
            orderBy: { unitsAvailable: 'desc' },
          })
        : Promise.resolve([]),
      searchOrgs
        ? this.prisma.organization.findMany({
            where: {
              verificationStatus: VerificationStatus.VERIFIED,
              ...(resolvedCity
                ? { city: { contains: resolvedCity, mode: 'insensitive' } }
                : {}),
            },
            select: {
              id: true,
              name: true,
              type: true,
              phone: true,
              address: true,
              city: true,
              state: true,
              latitude: true,
              longitude: true,
              operatingHours: true,
            },
            take: dto.limit,
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
      searchCamps
        ? this.prisma.donationCamp.findMany({
            where: {
              status: { in: [CampStatus.UPCOMING, CampStatus.ONGOING] },
              endTime: { gte: new Date() },
              ...(resolvedCity
                ? { city: { contains: resolvedCity, mode: 'insensitive' } }
                : {}),
            },
            include: {
              organization: {
                select: { id: true, name: true },
              },
            },
            take: dto.limit,
            orderBy: { startTime: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    const bloodAvailability = bloodRows
      .map((item) => {
        const distanceKm =
          hasCoords &&
          item.organization.latitude !== null &&
          item.organization.longitude !== null
            ? Number(
                calculateDistanceKm(
                  dto.lat!,
                  dto.lng!,
                  item.organization.latitude,
                  item.organization.longitude,
                ).toFixed(2),
              )
            : null;
        return {
          inventoryId: item.id,
          bloodGroup: item.bloodGroup,
          unitsAvailable: item.unitsAvailable,
          status: item.status,
          organization: item.organization,
          distanceKm,
        };
      })
      .filter(
        (item) => item.distanceKm === null || item.distanceKm <= dto.radiusKm,
      );

    const organizations = orgRows
      .map((org) => {
        const distanceKm =
          hasCoords && org.latitude !== null && org.longitude !== null
            ? Number(
                calculateDistanceKm(
                  dto.lat!,
                  dto.lng!,
                  org.latitude,
                  org.longitude,
                ).toFixed(2),
              )
            : null;
        return { ...org, distanceKm };
      })
      .filter(
        (org) => org.distanceKm === null || org.distanceKm <= dto.radiusKm,
      );

    const camps = campRows
      .map((camp) => {
        const distanceKm =
          hasCoords && camp.latitude !== null && camp.longitude !== null
            ? Number(
                calculateDistanceKm(
                  dto.lat!,
                  dto.lng!,
                  camp.latitude,
                  camp.longitude,
                ).toFixed(2),
              )
            : null;
        return {
          id: camp.id,
          title: camp.title,
          venueName: camp.venueName,
          city: camp.city,
          state: camp.state,
          startTime: camp.startTime,
          endTime: camp.endTime,
          status: camp.status,
          organization: camp.organization,
          distanceKm,
        };
      })
      .filter(
        (camp) => camp.distanceKm === null || camp.distanceKm <= dto.radiusKm,
      );

    const bloodLabel = extractedBloodGroup
      ? formatBloodGroupLabel(extractedBloodGroup)
      : 'matching';
    const citySuffix = resolvedCity ? ` in ${resolvedCity}` : '';
    const deterministicSummary = `Found ${bloodAvailability.length} ${bloodLabel} blood stock match(es), ${organizations.length} verified organization(s), and ${camps.length} upcoming camp(s)${citySuffix}.`;

    const llmSummary = await this.llm.generateText({
      systemPrompt:
        'You are Jyoti, RedHope assistant. Summarize these live search results in 1-2 helpful sentences.',
      userPrompt: `Query: "${dto.query}". Results: ${deterministicSummary}`,
      language,
    });

    return {
      query: dto.query,
      language,
      extracted: {
        bloodGroup: extractedBloodGroup ?? null,
        city: resolvedCity ?? null,
        target: dto.target,
      },
      summary: llmSummary ?? deterministicSummary,
      results: {
        bloodAvailability,
        organizations,
        camps,
      },
    };
  }

  async extractRequestDetails(userId: string, dto: ExtractRequestDto) {
    const language = dto.language ?? 'en';
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        phone: true,
        city: true,
        state: true,
        address: true,
        latitude: true,
        longitude: true,
      },
    });

    const extracted = extractRequestFields(dto.text);
    const draft = {
      patientName: extracted.patientName ?? null,
      bloodGroup: extracted.bloodGroup ?? null,
      unitsRequired: extracted.unitsRequired ?? 1,
      urgency: extracted.urgency ?? RequestUrgency.HIGH,
      hospitalName: extracted.hospitalName ?? null,
      address: extracted.address ?? extracted.hospitalName ?? user?.address ?? null,
      city: extracted.city ?? user?.city ?? null,
      state: extracted.state ?? user?.state ?? null,
      latitude: user?.latitude ?? null,
      longitude: user?.longitude ?? null,
      contactPhone: extracted.contactPhone ?? user?.phone ?? null,
      notes: dto.text,
    };

    const missingFields: string[] = [];
    if (!draft.patientName) missingFields.push('patientName');
    if (!draft.bloodGroup) missingFields.push('bloodGroup');
    if (!draft.address) missingFields.push('address');
    if (!draft.city) missingFields.push('city');
    if (!draft.state) missingFields.push('state');
    if (!draft.contactPhone) missingFields.push('contactPhone');

    const readyToSubmit = missingFields.length === 0;
    const followUpPrompt = readyToSubmit
      ? `Ready to submit ${draft.urgency} request for ${draft.unitsRequired} unit(s) of ${formatBloodGroupLabel(draft.bloodGroup!)} for ${draft.patientName} in ${draft.city}.`
      : `Please provide the missing details to complete your request: ${missingFields.join(', ')}.`;

    return {
      language,
      draft,
      missingFields,
      readyToSubmit,
      followUpPrompt,
    };
  }

  async createRequestFromText(
    userId: string,
    dto: ConversationalCreateRequestDto,
  ) {
    const extraction = await this.extractRequestDetails(userId, {
      text: dto.text,
      language: dto.language,
    });

    const overrides = dto.overrides ?? {};
    const merged = {
      patientName: overrides.patientName ?? extraction.draft.patientName,
      bloodGroup: overrides.bloodGroup ?? extraction.draft.bloodGroup,
      unitsRequired: overrides.unitsRequired ?? extraction.draft.unitsRequired,
      urgency: overrides.urgency ?? extraction.draft.urgency,
      hospitalName: overrides.hospitalName ?? extraction.draft.hospitalName,
      address: overrides.address ?? extraction.draft.address,
      city: overrides.city ?? extraction.draft.city,
      state: overrides.state ?? extraction.draft.state,
      latitude: overrides.latitude ?? extraction.draft.latitude,
      longitude: overrides.longitude ?? extraction.draft.longitude,
      contactPhone: overrides.contactPhone ?? extraction.draft.contactPhone,
      notes: overrides.notes ?? extraction.draft.notes,
      targetOrganizationId: overrides.targetOrganizationId,
    };

    const missingFields: string[] = [];
    if (!merged.patientName) missingFields.push('patientName');
    if (!merged.bloodGroup) missingFields.push('bloodGroup');
    if (!merged.address) missingFields.push('address');
    if (!merged.city) missingFields.push('city');
    if (!merged.state) missingFields.push('state');
    if (!merged.contactPhone) missingFields.push('contactPhone');

    if (missingFields.length > 0 || !dto.confirm) {
      return {
        created: false,
        needsClarification: missingFields.length > 0,
        draft: merged,
        missingFields,
        followUpPrompt:
          missingFields.length > 0
            ? `I still need: ${missingFields.join(', ')} before creating this blood request.`
            : 'Please confirm to submit this blood request.',
      };
    }

    const created = await this.requestsService.createRequest(userId, {
      patientName: merged.patientName!,
      bloodGroup: merged.bloodGroup!,
      unitsRequired: merged.unitsRequired,
      urgency: merged.urgency,
      hospitalName: merged.hospitalName ?? undefined,
      address: merged.address!,
      city: merged.city!,
      state: merged.state!,
      latitude: merged.latitude ?? undefined,
      longitude: merged.longitude ?? undefined,
      contactPhone: merged.contactPhone!,
      notes: merged.notes ?? undefined,
      targetOrganizationId: merged.targetOrganizationId,
    });

    return {
      created: true,
      needsClarification: false,
      draft: merged,
      missingFields: [],
      request: created,
    };
  }

  async getRecommendedCamps(userId: string, query: CampRecommendationsQuery) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        city: true,
        latitude: true,
        longitude: true,
        donorProfile: {
          select: {
            bloodGroup: true,
            lastDonationDate: true,
            isAvailable: true,
            city: true,
          },
        },
      },
    });

    const targetCity = query.city ?? user?.donorProfile?.city ?? user?.city;
    const lat = query.lat ?? user?.latitude ?? undefined;
    const lng = query.lng ?? user?.longitude ?? undefined;
    const hasCoords = lat !== undefined && lng !== undefined;

    const eligibility = computeEligibility(user?.donorProfile?.lastDonationDate);

    const camps = await this.prisma.donationCamp.findMany({
      where: {
        status: { in: [CampStatus.UPCOMING, CampStatus.ONGOING] },
        endTime: { gte: new Date() },
      },
      include: {
        organization: {
          select: { id: true, name: true, city: true },
        },
        _count: {
          select: { registrations: true },
        },
      },
      orderBy: { startTime: 'asc' },
      take: 50,
    });

    const scored = camps
      .map((camp) => {
        const distanceKm =
          hasCoords && camp.latitude !== null && camp.longitude !== null
            ? Number(
                calculateDistanceKm(
                  lat!,
                  lng!,
                  camp.latitude,
                  camp.longitude,
                ).toFixed(2),
              )
            : null;
        const cityMatch =
          targetCity !== undefined &&
          targetCity !== null &&
          camp.city.toLowerCase() === targetCity.toLowerCase();

        const spotsRemaining =
          camp.capacity !== null
            ? Math.max(0, camp.capacity - camp._count.registrations)
            : null;

        let score = 0;
        if (cityMatch) score += 50;
        if (distanceKm !== null) {
          score += Math.max(0, 40 - distanceKm);
        }
        if (spotsRemaining === null || spotsRemaining > 0) {
          score += 10;
        }

        const reason = cityMatch
          ? `Matches your city (${camp.city})`
          : distanceKm !== null
            ? `${distanceKm} km away`
            : 'Upcoming community donation camp';

        return {
          id: camp.id,
          title: camp.title,
          venueName: camp.venueName,
          address: camp.address,
          city: camp.city,
          state: camp.state,
          startTime: camp.startTime,
          endTime: camp.endTime,
          status: camp.status,
          capacity: camp.capacity,
          registrationsCount: camp._count.registrations,
          spotsRemaining,
          distanceKm,
          organization: camp.organization,
          recommendationReason: reason,
          score,
        };
      })
      .filter(
        (camp) =>
          (camp.distanceKm === null || camp.distanceKm <= query.radiusKm) &&
          (camp.spotsRemaining === null || camp.spotsRemaining > 0),
      )
      .sort((a, b) => b.score - a.score)
      .slice(0, query.limit)
      .map(({ score: _score, ...rest }) => rest);

    return {
      ...eligibility,
      recommendations: scored,
    };
  }

  async getUserGuidance(userId: string, language = 'en') {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        city: true,
        donorProfile: {
          select: {
            id: true,
            bloodGroup: true,
            isAvailable: true,
            lastDonationDate: true,
          },
        },
        _count: {
          select: {
            notifications: { where: { isRead: false } },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const [activeRequestsCount, upcomingCampsCount] = await Promise.all([
      this.prisma.bloodRequest.count({
        where: {
          requesterId: userId,
          status: {
            in: [
              BloodRequestStatus.OPEN,
              BloodRequestStatus.ACCEPTED,
              BloodRequestStatus.PARTIALLY_FULFILLED,
            ],
          },
        },
      }),
      this.prisma.donationCamp.count({
        where: {
          status: { in: [CampStatus.UPCOMING, CampStatus.ONGOING] },
          endTime: { gte: new Date() },
          ...(user.city
            ? { city: { contains: user.city, mode: 'insensitive' } }
            : {}),
        },
      }),
    ]);

    const eligibility = computeEligibility(user.donorProfile?.lastDonationDate);
    const tips: string[] = [];
    const quickActions: Array<{ label: string; target: string }> = [];

    if (!user.donorProfile) {
      tips.push(
        'Register as a donor to receive relevant emergency alerts and track your donation milestones.',
      );
      quickActions.push({ label: 'Register as Donor', target: 'donor_hub' });
    } else if (eligibility.isEligibleToDonate && user.donorProfile.isAvailable) {
      tips.push(
        `You are eligible to donate (${formatBloodGroupLabel(user.donorProfile.bloodGroup)}).`,
      );
      quickActions.push({ label: 'Find Donation Camps', target: 'community' });
    } else if (!eligibility.isEligibleToDonate) {
      tips.push(
        `Your next whole-blood donation eligibility is in ${eligibility.daysUntilEligible} day(s).`,
      );
    }

    if (activeRequestsCount > 0) {
      tips.push(
        `You have ${activeRequestsCount} active blood request(s). Check responses and progress updates.`,
      );
      quickActions.push({ label: 'Track Active Requests', target: 'requests' });
    } else {
      quickActions.push({ label: 'Search Blood', target: 'search' });
    }

    if (upcomingCampsCount > 0) {
      tips.push(
        `${upcomingCampsCount} upcoming donation camp(s) are available${user.city ? ` near ${user.city}` : ''}.`,
      );
    }

    if (user._count.notifications > 0) {
      tips.push(`You have ${user._count.notifications} unread notification(s).`);
      quickActions.push({ label: 'View Notifications', target: 'notifications' });
    }

    return {
      language,
      greeting: getLocalizedGreeting(language),
      unreadNotifications: user._count.notifications,
      activeRequestsCount,
      upcomingCampsCount,
      donorEligibility: eligibility,
      tips,
      quickActions,
      disclaimer: getDisclaimer(language),
    };
  }

  async chat(userId: string, dto: ChatDto) {
    const language = dto.language ?? 'en';
    const conversation = await this.resolveOrCreateConversation(
      userId,
      dto.conversationId,
      language,
      dto.message,
    );

    await this.prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        role: AiMessageRole.USER,
        content: dto.message,
        language,
      },
    });

    const intent: UserAiIntent = classifyUserIntent(dto.message);
    let reply = '';
    let navigationTarget: string | null = null;
    let data: Record<string, unknown> | null = null;
    let suggestions: string[] = [];

    if (intent === 'BLOOD_SEARCH' || intent === 'ORG_DISCOVERY') {
      const searchRes = await this.naturalLanguageSearch(
        {
          query: dto.message,
          target: intent === 'ORG_DISCOVERY' ? 'ORGANIZATION' : 'BLOOD',
          language,
          city: dto.city,
          lat: dto.latitude,
          lng: dto.longitude,
          radiusKm: 25,
          limit: 5,
        },
        userId,
      );
      reply = searchRes.summary;
      navigationTarget = 'search';
      data = searchRes as unknown as Record<string, unknown>;
      suggestions = [
        'Create an emergency request',
        'Show upcoming donation camps',
      ];
    } else if (intent === 'CAMP_DISCOVERY') {
      const campRes = await this.getRecommendedCamps(userId, {
        city: dto.city,
        lat: dto.latitude,
        lng: dto.longitude,
        radiusKm: 50,
        limit: 5,
        language,
      });
      reply =
        campRes.recommendations.length > 0
          ? `I found ${campRes.recommendations.length} recommended donation camp(s) for you. Top match: "${campRes.recommendations[0].title}" in ${campRes.recommendations[0].city}.`
          : 'No upcoming donation camps matched your area right now. You can browse all camps in the Community tab.';
      navigationTarget = 'community';
      data = campRes as unknown as Record<string, unknown>;
      suggestions = ['Check my donor eligibility', 'Search for blood'];
    } else if (intent === 'CREATE_REQUEST') {
      const extracted = await this.extractRequestDetails(userId, {
        text: dto.message,
        language,
      });
      reply = extracted.followUpPrompt;
      navigationTarget = 'create_request';
      data = extracted as unknown as Record<string, unknown>;
      suggestions = extracted.readyToSubmit
        ? ['Confirm and submit request']
        : ['Provide patient name, blood group, hospital, and phone'];
    } else if (intent === 'NAVIGATION') {
      const nav = matchNavigation(dto.message);
      reply = nav
        ? `${nav.label}: ${nav.description}`
        : 'You can explore Search for blood availability, Create Request for emergencies, Community for camps, and Donor Hub for your donor profile.';
      navigationTarget = nav?.target ?? null;
      suggestions = ['Find O+ blood', 'How often can I donate?'];
    } else if (intent === 'GUIDANCE') {
      const guidance = await this.getUserGuidance(userId, language);
      reply =
        guidance.tips.length > 0
          ? guidance.tips.join(' ')
          : guidance.greeting;
      data = guidance as unknown as Record<string, unknown>;
      suggestions = ['Find nearby camps', 'Check blood donation FAQ'];
    } else {
      const faq = await this.answerFaq({ question: dto.message, language });
      reply = faq.answer;
      navigationTarget = faq.navigationTarget;
      suggestions = [
        'Find blood availability near me',
        'Who is eligible to donate?',
        'Create an emergency blood request',
      ];
    }

    const assistantMsg = await this.prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        role: AiMessageRole.ASSISTANT,
        content: reply,
        intent,
        language,
        metadata: (data ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });

    await this.prisma.aiConversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date(), language },
    });

    return {
      conversationId: conversation.id,
      messageId: assistantMsg.id,
      reply,
      intent,
      language,
      navigationTarget,
      suggestions,
      data,
      disclaimer: getDisclaimer(language),
    };
  }

  async listConversations(userId: string, query: ListConversationsQuery) {
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      this.prisma.aiConversation.findMany({
        where: { userId, audience: AiAudience.USER },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: query.limit,
        include: {
          _count: { select: { messages: true } },
        },
      }),
      this.prisma.aiConversation.count({
        where: { userId, audience: AiAudience.USER },
      }),
    ]);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async getConversation(userId: string, conversationId: string) {
    const conversation = await this.prisma.aiConversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!conversation) {
      throw new NotFoundException('AI conversation not found');
    }
    if (conversation.userId !== userId) {
      throw new ForbiddenException('You do not have access to this conversation');
    }
    return conversation;
  }

  async deleteConversation(userId: string, conversationId: string) {
    const conversation = await this.prisma.aiConversation.findUnique({
      where: { id: conversationId },
      select: { id: true, userId: true },
    });

    if (!conversation) {
      throw new NotFoundException('AI conversation not found');
    }
    if (conversation.userId !== userId) {
      throw new ForbiddenException('You do not have access to this conversation');
    }

    await this.prisma.aiConversation.delete({ where: { id: conversationId } });
    return { deleted: true, id: conversationId };
  }

  private async resolveOrCreateConversation(
    userId: string,
    conversationId: string | undefined,
    language: string,
    firstMessage: string,
  ) {
    if (conversationId) {
      const existing = await this.prisma.aiConversation.findUnique({
        where: { id: conversationId },
      });
      if (!existing) {
        throw new NotFoundException('AI conversation not found');
      }
      if (existing.userId !== userId) {
        throw new ForbiddenException(
          'You do not have access to this conversation',
        );
      }
      return existing;
    }

    return this.prisma.aiConversation.create({
      data: {
        userId,
        audience: AiAudience.USER,
        language,
        title: firstMessage.slice(0, 80),
      },
    });
  }
}

function computeEligibility(lastDonationDate: Date | null | undefined) {
  if (!lastDonationDate) {
    return {
      isEligibleToDonate: true,
      daysUntilEligible: 0,
      nextEligibleDate: null,
    };
  }

  const nextEligible = new Date(
    lastDonationDate.getTime() + DONATION_COOLDOWN_DAYS * 24 * 60 * 60 * 1000,
  );
  const msRemaining = nextEligible.getTime() - Date.now();
  const daysUntilEligible =
    msRemaining > 0 ? Math.ceil(msRemaining / (24 * 60 * 60 * 1000)) : 0;

  return {
    isEligibleToDonate: daysUntilEligible === 0,
    daysUntilEligible,
    nextEligibleDate: nextEligible,
  };
}
