import { Injectable, NotFoundException } from '@nestjs/common';
import {
  AiAudience,
  AiMessageRole,
  AvailabilityStatus,
  BloodRequestStatus,
  CampRegistrationStatus,
  CampStatus,
  Prisma,
  RequestUrgency,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { getDisclaimer } from './domain/jyoti-knowledge.js';
import {
  classifyOrgIntent,
  extractBloodGroup,
  formatBloodGroupLabel,
  type OrgAiIntent,
} from './domain/nlp-extractor.js';
import { AiLlmProvider, type LlmStreamMessage } from './providers/ai-llm.provider.js';
import type {
  ListConversationsQuery,
  OrgChatDto,
  OrgQueryDto,
} from './schemas/ai.schemas.js';

const AGING_STOCK_DAYS = 28;
const CHAT_ERROR_MESSAGE = 'Something went wrong. Try again.';

function isErrorMetadata(metadata: Prisma.JsonValue | null): boolean {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return false;
  }
  return (metadata as Record<string, unknown>)['isError'] === true;
}

@Injectable()
export class JyotiOrgService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
    private readonly llm: AiLlmProvider,
  ) {}

  async getInventoryInsights(actorId: string, language = 'en') {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const agingCutoff = new Date(
      Date.now() - AGING_STOCK_DAYS * 24 * 60 * 60 * 1000,
    );

    const [inventories, recentHistory, openDemand] = await Promise.all([
      this.prisma.bloodInventory.findMany({
        where: { organizationId: organization.id },
        orderBy: { bloodGroup: 'asc' },
      }),
      this.prisma.inventoryHistory.findMany({
        where: {
          organizationId: organization.id,
          createdAt: { gte: thirtyDaysAgo },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.bloodRequest.findMany({
        where: {
          status: {
            in: [
              BloodRequestStatus.OPEN,
              BloodRequestStatus.ACCEPTED,
              BloodRequestStatus.PARTIALLY_FULFILLED,
            ],
          },
          OR: [
            { targetOrganizationId: organization.id },
            { city: { equals: organization.city, mode: 'insensitive' } },
          ],
        },
        select: {
          bloodGroup: true,
          unitsRequired: true,
          unitsFulfilled: true,
        },
      }),
    ]);

    const demandByGroup = new Map<string, number>();
    for (const req of openDemand) {
      const remaining = Math.max(0, req.unitsRequired - req.unitsFulfilled);
      demandByGroup.set(
        req.bloodGroup,
        (demandByGroup.get(req.bloodGroup) ?? 0) + remaining,
      );
    }

    const outflowsByGroup = new Set<string>();
    for (const entry of recentHistory) {
      if (entry.changeDelta < 0) {
        outflowsByGroup.add(entry.bloodGroup);
      }
    }

    const totalUnits = inventories.reduce(
      (sum, item) => sum + item.unitsAvailable,
      0,
    );

    const shortageInsights = inventories
      .filter(
        (item) =>
          item.status === AvailabilityStatus.OUT_OF_STOCK ||
          item.status === AvailabilityStatus.CRITICAL ||
          item.status === AvailabilityStatus.LOW,
      )
      .map((item) => {
        const localDemandUnits = demandByGroup.get(item.bloodGroup) ?? 0;
        return {
          bloodGroup: item.bloodGroup,
          label: formatBloodGroupLabel(item.bloodGroup),
          unitsAvailable: item.unitsAvailable,
          status: item.status,
          localDemandUnits,
          deficitEstimate: Math.max(0, localDemandUnits - item.unitsAvailable),
        };
      });

    const expiryInsights = inventories
      .filter(
        (item) =>
          item.unitsAvailable > 0 &&
          (item.updatedAt <= agingCutoff ||
            !outflowsByGroup.has(item.bloodGroup)),
      )
      .map((item) => {
        const daysSinceUpdate = Math.floor(
          (Date.now() - item.updatedAt.getTime()) / (24 * 60 * 60 * 1000),
        );
        const riskLevel =
          item.updatedAt <= agingCutoff ? 'HIGH' : 'MODERATE';
        return {
          bloodGroup: item.bloodGroup,
          label: formatBloodGroupLabel(item.bloodGroup),
          unitsAvailable: item.unitsAvailable,
          daysSinceUpdate,
          hasRecentOutflow: outflowsByGroup.has(item.bloodGroup),
          riskLevel,
          recommendation:
            riskLevel === 'HIGH'
              ? 'Stock has not been updated in 28+ days. Verify component expiry dates (RBC 35–42 days, platelets 5 days) and prioritize FIFO dispatch.'
              : 'No recent outflow recorded in the last 30 days. Review batch expiry dates to prevent wastage.',
        };
      });

    const deterministicSummary = `${organization.name} holds ${totalUnits} total unit(s) across ${inventories.length} blood groups. ${shortageInsights.length} group(s) are low/critical/out of stock, and ${expiryInsights.length} group(s) have aging or low-turnover stock.`;

    const llmSummary = await this.llm.generateText({
      systemPrompt:
        'You are Jyoti, an AI operations assistant for blood banks. Summarize inventory, shortages, and expiry risks in 2 concise sentences.',
      userPrompt: deterministicSummary,
      language,
    });

    return {
      organization: {
        id: organization.id,
        name: organization.name,
        city: organization.city,
        verificationStatus: organization.verificationStatus,
      },
      availabilitySummary: {
        totalUnits,
        availableGroups: inventories.filter(
          (i) => i.status === AvailabilityStatus.AVAILABLE,
        ).length,
        lowGroups: inventories.filter(
          (i) => i.status === AvailabilityStatus.LOW,
        ).length,
        criticalGroups: inventories.filter(
          (i) => i.status === AvailabilityStatus.CRITICAL,
        ).length,
        outOfStockGroups: inventories.filter(
          (i) => i.status === AvailabilityStatus.OUT_OF_STOCK,
        ).length,
        items: inventories,
      },
      shortageInsights,
      expiryInsights,
      summary: llmSummary ?? deterministicSummary,
      disclaimer: getDisclaimer(language),
    };
  }

  async getOperationalSummary(actorId: string, language = 'en') {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [requests, donations, camps] = await Promise.all([
      this.prisma.bloodRequest.findMany({
        where: {
          OR: [
            { targetOrganizationId: organization.id },
            {
              distributions: {
                some: { organizationId: organization.id },
              },
            },
            {
              responses: {
                some: { organizationId: organization.id },
              },
            },
          ],
        },
        select: {
          id: true,
          status: true,
          urgency: true,
          unitsRequired: true,
          unitsFulfilled: true,
        },
      }),
      this.prisma.donationRecord.findMany({
        where: { organizationId: organization.id },
        select: {
          id: true,
          unitsDonated: true,
          verifiedByOrg: true,
          donationDate: true,
        },
      }),
      this.prisma.donationCamp.findMany({
        where: { organizationId: organization.id },
        include: {
          registrations: {
            select: { status: true },
          },
        },
      }),
    ]);

    const openRequests = requests.filter(
      (r) =>
        r.status === BloodRequestStatus.OPEN ||
        r.status === BloodRequestStatus.ACCEPTED ||
        r.status === BloodRequestStatus.PARTIALLY_FULFILLED,
    );
    const fulfilledRequests = requests.filter(
      (r) => r.status === BloodRequestStatus.FULFILLED,
    );
    const criticalRequests = openRequests.filter(
      (r) => r.urgency === RequestUrgency.CRITICAL,
    );

    const totalDonations = donations.length;
    const totalUnitsDonated = donations.reduce(
      (sum, d) => sum + d.unitsDonated,
      0,
    );
    const recentDonations = donations.filter(
      (d) => d.donationDate >= thirtyDaysAgo,
    ).length;
    const unverifiedDonations = donations.filter((d) => !d.verifiedByOrg).length;

    const upcomingCamps = camps.filter(
      (c) =>
        c.status === CampStatus.UPCOMING || c.status === CampStatus.ONGOING,
    );
    const totalRegistrations = camps.reduce(
      (sum, c) => sum + c.registrations.length,
      0,
    );
    const convertedDonations = camps.reduce(
      (sum, c) =>
        sum +
        c.registrations.filter(
          (r) => r.status === CampRegistrationStatus.DONATED,
        ).length,
      0,
    );

    const workflowAssistance: Array<{
      priority: 'HIGH' | 'MEDIUM' | 'LOW';
      title: string;
      action: string;
    }> = [];

    if (organization.verificationStatus !== VerificationStatus.VERIFIED) {
      workflowAssistance.push({
        priority: 'HIGH',
        title: 'Complete Organization Verification',
        action:
          'Submit your license and contact details in Profile so your inventory appears in public blood searches.',
      });
    }
    if (criticalRequests.length > 0) {
      workflowAssistance.push({
        priority: 'HIGH',
        title: `${criticalRequests.length} Critical Request(s) Pending`,
        action:
          'Review critical blood requests in the Requests desk and coordinate units or donors.',
      });
    }
    if (unverifiedDonations > 0) {
      workflowAssistance.push({
        priority: 'MEDIUM',
        title: `${unverifiedDonations} Donation Record(s) Awaiting Verification`,
        action:
          'Verify completed donations in the Donors ledger to award donor milestones.',
      });
    }
    if (upcomingCamps.length > 0) {
      workflowAssistance.push({
        priority: 'LOW',
        title: `${upcomingCamps.length} Active/Upcoming Camp(s)`,
        action:
          'Send camp reminders and prepare check-in rosters for registered donors.',
      });
    }

    const requestSummary = {
      totalRequests: requests.length,
      openRequests: openRequests.length,
      fulfilledRequests: fulfilledRequests.length,
      criticalOpenRequests: criticalRequests.length,
      fulfilmentRatePercent:
        requests.length > 0
          ? Math.round((fulfilledRequests.length / requests.length) * 100)
          : 0,
    };

    const donationSummary = {
      totalDonations,
      totalUnitsDonated,
      recentDonationsLast30Days: recentDonations,
      unverifiedDonations,
    };

    const campSummary = {
      totalCamps: camps.length,
      activeOrUpcomingCamps: upcomingCamps.length,
      totalRegistrations,
      convertedDonations,
    };

    const deterministicSummary = `${organization.name} has ${openRequests.length} active blood request(s) (${criticalRequests.length} critical), ${totalDonations} recorded donation(s) (${totalUnitsDonated} units), and ${upcomingCamps.length} upcoming/ongoing camp(s).`;

    const llmSummary = await this.llm.generateText({
      systemPrompt:
        'You are Jyoti, an AI assistant for blood bank operations. Summarize these operational metrics in 2 concise sentences.',
      userPrompt: deterministicSummary,
      language,
    });

    return {
      organization: {
        id: organization.id,
        name: organization.name,
        verificationStatus: organization.verificationStatus,
      },
      requestSummary,
      donationSummary,
      campSummary,
      workflowAssistance,
      summary: llmSummary ?? deterministicSummary,
      disclaimer: getDisclaimer(language),
    };
  }

  async queryOrganization(actorId: string, dto: OrgQueryDto) {
    const language = dto.language ?? 'en';
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );

    const conversation = dto.conversationId
      ? await this.prisma.aiConversation.findFirst({
          where: {
            id: dto.conversationId,
            userId: actorId,
            organizationId: organization.id,
          },
        })
      : await this.prisma.aiConversation.create({
          data: {
            userId: actorId,
            organizationId: organization.id,
            audience: AiAudience.ORGANIZATION,
            language,
            title: dto.query.slice(0, 80),
          },
        });

    const resolvedConversation =
      conversation ??
      (await this.prisma.aiConversation.create({
        data: {
          userId: actorId,
          organizationId: organization.id,
          audience: AiAudience.ORGANIZATION,
          language,
          title: dto.query.slice(0, 80),
        },
      }));

    await this.prisma.aiMessage.create({
      data: {
        conversationId: resolvedConversation.id,
        role: AiMessageRole.USER,
        content: dto.query,
        language,
      },
    });

    const intent: OrgAiIntent = classifyOrgIntent(dto.query);
    const requestedGroup = extractBloodGroup(dto.query);

    let answer = '';
    let data: Record<string, unknown> = {};

    if (
      intent === 'ORG_INVENTORY_QUERY' ||
      intent === 'ORG_SHORTAGE_INSIGHTS' ||
      intent === 'ORG_EXPIRY_INSIGHTS'
    ) {
      const insights = await this.getInventoryInsights(actorId, language);
      data = insights as unknown as Record<string, unknown>;

      if (requestedGroup) {
        const item = insights.availabilitySummary.items.find(
          (i) => i.bloodGroup === requestedGroup,
        );
        answer = item
          ? `${formatBloodGroupLabel(requestedGroup)} stock is ${item.unitsAvailable} unit(s) (status: ${item.status}).`
          : `No inventory record found for ${formatBloodGroupLabel(requestedGroup)}.`;
      } else if (intent === 'ORG_EXPIRY_INSIGHTS') {
        answer =
          insights.expiryInsights.length > 0
            ? `${insights.expiryInsights.length} blood group(s) need expiry/freshness review: ${insights.expiryInsights.map((e) => `${e.label} (${e.unitsAvailable} units, ${e.riskLevel} risk)`).join(', ')}.`
            : 'All active blood stock has recent updates and healthy turnover.';
      } else if (intent === 'ORG_SHORTAGE_INSIGHTS') {
        answer =
          insights.shortageInsights.length > 0
            ? `Shortage alert for ${insights.shortageInsights.length} group(s): ${insights.shortageInsights.map((s) => `${s.label} (${s.unitsAvailable} units, ${s.status})`).join(', ')}.`
            : 'No blood groups are currently in shortage.';
      } else {
        answer = insights.summary;
      }
    } else {
      const ops = await this.getOperationalSummary(actorId, language);
      data = ops as unknown as Record<string, unknown>;

      if (intent === 'ORG_REQUEST_SUMMARY') {
        answer = `You have ${ops.requestSummary.openRequests} active request(s) (${ops.requestSummary.criticalOpenRequests} critical) and ${ops.requestSummary.fulfilledRequests} fulfilled (${ops.requestSummary.fulfilmentRatePercent}% fulfilment rate).`;
      } else if (intent === 'ORG_DONATION_SUMMARY') {
        answer = `Total donations recorded: ${ops.donationSummary.totalDonations} (${ops.donationSummary.totalUnitsDonated} units), with ${ops.donationSummary.recentDonationsLast30Days} in the last 30 days and ${ops.donationSummary.unverifiedDonations} awaiting verification.`;
      } else if (intent === 'ORG_CAMP_SUMMARY') {
        answer = `You have ${ops.campSummary.activeOrUpcomingCamps} active/upcoming camp(s) out of ${ops.campSummary.totalCamps} total, with ${ops.campSummary.totalRegistrations} registration(s) and ${ops.campSummary.convertedDonations} converted donation(s).`;
      } else if (intent === 'ORG_WORKFLOW_HELP') {
        answer =
          ops.workflowAssistance.length > 0
            ? `Recommended next steps: ${ops.workflowAssistance.map((w) => `${w.title} — ${w.action}`).join(' | ')}`
            : 'All key organizational workflows are up to date.';
      } else {
        answer = ops.summary;
      }
    }

    const llmAnswer = await this.llm.generateText({
      systemPrompt:
        'You are Jyoti, RedHope organization operations assistant. Refine the factual answer clearly and concisely.',
      userPrompt: `Question: ${dto.query}\nFactual Answer: ${answer}`,
      language,
    });

    const finalAnswer = llmAnswer ?? answer;

    await this.prisma.aiMessage.create({
      data: {
        conversationId: resolvedConversation.id,
        role: AiMessageRole.ASSISTANT,
        content: finalAnswer,
        intent,
        language,
        metadata: data as Prisma.InputJsonValue,
      },
    });

    return {
      conversationId: resolvedConversation.id,
      intent,
      language,
      answer: finalAnswer,
      data,
      disclaimer: getDisclaimer(language),
    };
  }

  async listConversations(actorId: string, query: ListConversationsQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const skip = (query.page - 1) * query.limit;

    const where = {
      userId: actorId,
      organizationId: organization.id,
      audience: AiAudience.ORGANIZATION,
    };

    const [items, total] = await Promise.all([
      this.prisma.aiConversation.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: query.limit,
        select: {
          id: true,
          title: true,
          language: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: { messages: true },
          },
        },
      }),
      this.prisma.aiConversation.count({ where }),
    ]);

    return {
      items: items.map((item) => ({
        id: item.id,
        title: item.title ?? 'Untitled chat',
        language: item.language,
        messageCount: item._count.messages,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getConversation(actorId: string, conversationId: string) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );

    const conversation = await this.prisma.aiConversation.findFirst({
      where: {
        id: conversationId,
        userId: actorId,
        organizationId: organization.id,
        audience: AiAudience.ORGANIZATION,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            role: true,
            content: true,
            intent: true,
            language: true,
            metadata: true,
            createdAt: true,
          },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    return {
      id: conversation.id,
      title: conversation.title ?? 'Untitled chat',
      language: conversation.language,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      messages: conversation.messages.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        intent: msg.intent,
        language: msg.language,
        isError: isErrorMetadata(msg.metadata),
        createdAt: msg.createdAt,
      })),
    };
  }

  async deleteConversation(actorId: string, conversationId: string) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );

    const existing = await this.prisma.aiConversation.findFirst({
      where: {
        id: conversationId,
        userId: actorId,
        organizationId: organization.id,
        audience: AiAudience.ORGANIZATION,
      },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Conversation not found.');
    }

    await this.prisma.aiConversation.delete({ where: { id: existing.id } });
    return { deleted: true };
  }

  async prepareChatRoom(actorId: string, dto: OrgChatDto) {
    const language = dto.language ?? 'en';
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );

    if (dto.conversationId) {
      const existing = await this.prisma.aiConversation.findFirst({
        where: {
          id: dto.conversationId,
          userId: actorId,
          organizationId: organization.id,
          audience: AiAudience.ORGANIZATION,
        },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 12,
            select: { role: true, content: true },
          },
        },
      });

      if (!existing) {
        throw new NotFoundException('Conversation not found.');
      }

      const history: LlmStreamMessage[] = existing.messages
        .reverse()
        .map((m) => ({
          role: m.role === AiMessageRole.USER ? 'user' : 'assistant',
          content: m.content,
        }));

      return {
        conversationId: existing.id,
        title: existing.title ?? 'Untitled chat',
        language,
        organizationName: organization.name,
        history,
      };
    }

    const title = await this.llm.generateTitle(dto.message);
    const created = await this.prisma.aiConversation.create({
      data: {
        userId: actorId,
        organizationId: organization.id,
        audience: AiAudience.ORGANIZATION,
        language,
        title,
      },
    });

    return {
      conversationId: created.id,
      title: created.title ?? title,
      language,
      organizationName: organization.name,
      history: [] as LlmStreamMessage[],
    };
  }

  async streamChatResponse(
    actorId: string,
    room: {
      conversationId: string;
      title: string;
      language: string;
      organizationName: string;
      history: LlmStreamMessage[];
    },
    userMessage: string,
    emit: (event: string, data: unknown) => void,
  ) {
    await this.prisma.aiMessage.create({
      data: {
        conversationId: room.conversationId,
        role: AiMessageRole.USER,
        content: userMessage,
        language: room.language,
      },
    });

    const intent: OrgAiIntent = classifyOrgIntent(userMessage);
    const { factualContext } = await this.buildOperationalMarkdownContext(
      actorId,
      intent,
      room.language,
    );

    const systemPrompt = [
      `You are Jyoti, an operational assistant for ${room.organizationName} on RedHope.`,
      'Always respond in clean, well-structured Markdown (use headings, bullet lists, bold key numbers, and Markdown tables when comparing blood groups or metrics).',
      'Base all numbers and statuses strictly on the live organization records provided below. Never invent unit counts, expiry dates, or request details.',
      '',
      'Live Organization Context:',
      factualContext,
    ].join('\n');

    let fullContent = '';
    let streamError: unknown = null;

    try {
      for await (const chunk of this.llm.streamText({
        systemPrompt,
        messages: [...room.history, { role: 'user', content: userMessage }],
        language: room.language,
        maxTokens: 1024,
      })) {
        fullContent += chunk;
        emit('delta', { text: chunk });
      }
    } catch (error) {
      streamError = error;
    }

    if (streamError !== null || fullContent.trim().length === 0) {
      const errorDetail =
        streamError instanceof Error
          ? streamError.message
          : 'Empty LLM response';

      const savedError = await this.prisma.aiMessage.create({
        data: {
          conversationId: room.conversationId,
          role: AiMessageRole.ASSISTANT,
          content: CHAT_ERROR_MESSAGE,
          intent,
          language: room.language,
          metadata: {
            isError: true,
            errorDetail,
          } as Prisma.InputJsonValue,
        },
      });

      await this.prisma.aiConversation.update({
        where: { id: room.conversationId },
        data: { updatedAt: new Date() },
      });

      emit('error', {
        messageId: savedError.id,
        conversationId: room.conversationId,
        title: room.title,
        isError: true,
        message: CHAT_ERROR_MESSAGE,
      });
      return;
    }

    const savedAssistant = await this.prisma.aiMessage.create({
      data: {
        conversationId: room.conversationId,
        role: AiMessageRole.ASSISTANT,
        content: fullContent,
        intent,
        language: room.language,
        metadata: { isError: false } as Prisma.InputJsonValue,
      },
    });

    await this.prisma.aiConversation.update({
      where: { id: room.conversationId },
      data: { updatedAt: new Date() },
    });

    emit('done', {
      messageId: savedAssistant.id,
      conversationId: room.conversationId,
      title: room.title,
      intent,
      isError: false,
      disclaimer: getDisclaimer(room.language),
    });
  }

  private async buildOperationalMarkdownContext(
    actorId: string,
    intent: OrgAiIntent,
    language: string,
  ): Promise<{ factualContext: string }> {
    if (
      intent === 'ORG_INVENTORY_QUERY' ||
      intent === 'ORG_SHORTAGE_INSIGHTS' ||
      intent === 'ORG_EXPIRY_INSIGHTS'
    ) {
      const insights = await this.getInventoryInsights(actorId, language);
      const inventoryRows = insights.availabilitySummary.items
        .map(
          (i) =>
            `| ${formatBloodGroupLabel(i.bloodGroup)} | ${i.unitsAvailable} | ${i.status} |`,
        )
        .join('\n');

      const shortageLines =
        insights.shortageInsights.length > 0
          ? insights.shortageInsights
              .map(
                (s) =>
                  `- **${s.label}**: ${s.unitsAvailable} units (${s.status}, open demand: ${s.localDemandUnits})`,
              )
              .join('\n')
          : '- None';

      const expiryLines =
        insights.expiryInsights.length > 0
          ? insights.expiryInsights
              .map(
                (e) =>
                  `- **${e.label}**: ${e.unitsAvailable} units (${e.riskLevel} risk, ${e.daysSinceUpdate}d since update)`,
              )
              .join('\n')
          : '- No aging or low-turnover stock flagged.';

      const factualContext = [
        `Total units: ${insights.availabilitySummary.totalUnits}`,
        `Inventory table:\n| Blood Group | Units | Status |\n| --- | --- | --- |\n${inventoryRows}`,
        `Shortages:\n${shortageLines}`,
        `Expiry Watch:\n${expiryLines}`,
      ].join('\n\n');

      return { factualContext };
    }

    const ops = await this.getOperationalSummary(actorId, language);
    const factualContext = [
      `Requests: ${ops.requestSummary.openRequests} open (${ops.requestSummary.criticalOpenRequests} critical), ${ops.requestSummary.fulfilledRequests} fulfilled (${ops.requestSummary.fulfilmentRatePercent}% rate)`,
      `Donations: ${ops.donationSummary.totalDonations} total (${ops.donationSummary.totalUnitsDonated} units), ${ops.donationSummary.recentDonationsLast30Days} in last 30d, ${ops.donationSummary.unverifiedDonations} unverified`,
      `Camps: ${ops.campSummary.activeOrUpcomingCamps} active/upcoming of ${ops.campSummary.totalCamps} total, ${ops.campSummary.totalRegistrations} registrations, ${ops.campSummary.convertedDonations} converted`,
    ].join('\n');

    return { factualContext };
  }
}
