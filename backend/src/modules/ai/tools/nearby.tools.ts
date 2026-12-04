import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { bloodGroupSchema } from '../../../common/schemas/common.schemas.js';
import { resolveNearbyOrigin } from '../../nearby/nearby-origin.js';
import type { NearbyService } from '../../nearby/nearby.service.js';
import {
  NEARBY_MAX_RADIUS_KM,
  organizationTypeSchema,
} from '../../nearby/schemas/nearby.schemas.js';
import type { AgentTool, LocatedAgentContext } from '../agent/agent.types.js';
import { defineTool } from '../agent/define-tool.js';

const MAX_AGENT_RESULTS = 10;

const locationArgs = {
  city: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional()
    .describe(
      "City to search in, only when the user names one. Omit to use the user's current location.",
    ),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  radiusKm: z
    .number()
    .positive()
    .max(NEARBY_MAX_RADIUS_KM)
    .default(25)
    .describe('Search radius in km around coordinates (ignored for city searches).'),
  limit: z.number().int().min(1).max(MAX_AGENT_RESULTS).default(5),
};

function where(args: { city?: string; latitude?: number }): string {
  return args.city ? `in ${args.city}` : 'near you';
}

function bloodLabel(group: string): string {
  return group.replace('_POS', '+').replace('_NEG', '-');
}

function originFor(
  args: { city?: string; latitude?: number; longitude?: number },
  ctx: LocatedAgentContext,
) {
  if ((args.latitude === undefined) !== (args.longitude === undefined)) {
    throw new BadRequestException('latitude and longitude must be given together.');
  }
  return resolveNearbyOrigin(args, ctx.location);
}

export function createNearbyTools<TCtx extends LocatedAgentContext>(
  nearby: NearbyService,
): AgentTool<TCtx>[] {
  return [
    defineTool({
      name: 'find_nearby_blood_banks',
      description:
        'Find verified blood banks/hospitals near a location, optionally only those with live stock of a blood group. Returns contact details, distance and current stock.',
      effect: 'read',
      actionLabel: (args) =>
        `Finding ${args.bloodGroup ? `${bloodLabel(args.bloodGroup)} ` : ''}blood banks ${where(args)}`,
      intent: 'BLOOD_SEARCH',
      navigationTarget: 'search',
      parameters: z.strictObject({
        ...locationArgs,
        bloodGroup: bloodGroupSchema
          .optional()
          .describe('Only include organizations with this blood group in stock.'),
        minUnits: z.number().int().min(1).max(100).default(1),
        type: organizationTypeSchema.optional(),
      }),
      execute: async (args, ctx: TCtx) => {
        const result = await nearby.findBloodBanks(originFor(args, ctx), args);
        return {
          origin: result.origin,
          count: result.items.length,
          bloodBanks: result.items.map((org) => ({
            id: org.id,
            name: org.name,
            type: org.type,
            phone: org.phone,
            address: org.address,
            city: org.city,
            operatingHours: org.operatingHours,
            distanceKm: org.distanceKm,
            stock: org.availability.map((s) => ({
              bloodGroup: s.bloodGroup,
              units: s.unitsAvailable,
              status: s.status,
              updatedAt: s.updatedAt,
            })),
          })),
        };
      },
    }),
    defineTool({
      name: 'find_nearby_donation_camps',
      description:
        'Find upcoming or ongoing blood donation camps near a location, with dates, venue and remaining spots.',
      effect: 'read',
      actionLabel: (args) => `Finding donation camps ${where(args)}`,
      intent: 'CAMP_DISCOVERY',
      navigationTarget: 'community',
      parameters: z.strictObject({
        ...locationArgs,
        withinDays: z
          .number()
          .int()
          .min(1)
          .max(365)
          .optional()
          .describe('Only camps starting within this many days.'),
      }),
      execute: async (args, ctx: TCtx) => {
        const result = await nearby.findCamps(originFor(args, ctx), args);
        return {
          origin: result.origin,
          count: result.items.length,
          camps: result.items.map((camp) => ({
            id: camp.id,
            title: camp.title,
            venue: camp.venueName,
            address: camp.address,
            city: camp.city,
            startTime: camp.startTime,
            endTime: camp.endTime,
            status: camp.status,
            spotsRemaining: camp.spotsRemaining,
            organizer: camp.organization.name,
            distanceKm: camp.distanceKm,
          })),
        };
      },
    }),
    defineTool({
      name: 'find_nearby_campaigns',
      description:
        'Find active community blood donation campaigns near a location (located by the organizing organization or campaign city).',
      effect: 'read',
      actionLabel: (args) => `Finding blood donation campaigns ${where(args)}`,
      intent: 'CAMP_DISCOVERY',
      navigationTarget: 'community',
      parameters: z.strictObject({
        ...locationArgs,
        bloodGroup: bloodGroupSchema
          .optional()
          .describe('Prefer campaigns targeting this blood group (general campaigns are included).'),
      }),
      execute: async (args, ctx: TCtx) => {
        const result = await nearby.findCampaigns(originFor(args, ctx), args);
        return {
          origin: result.origin,
          count: result.items.length,
          campaigns: result.items.map((c) => ({
            id: c.id,
            title: c.title,
            summary: c.description.slice(0, 200),
            targetBloodGroup: c.targetBloodGroup,
            goalUnits: c.goalUnits,
            collectedUnits: c.collectedUnits,
            city: c.city ?? c.organization.city,
            startDate: c.startDate,
            endDate: c.endDate,
            participants: c.participantsCount,
            organizer: c.organization.name,
            distanceKm: c.distanceKm,
          })),
        };
      },
    }),
  ];
}
