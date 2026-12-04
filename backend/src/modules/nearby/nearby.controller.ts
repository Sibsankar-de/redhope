import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '../../common/auth/auth.decorators.js';
import { resolveNearbyOrigin } from './nearby-origin.js';
import { NearbyService } from './nearby.service.js';
import {
  nearbyBloodBanksQuerySchema,
  nearbyCampaignsQuerySchema,
  nearbyCampsQuerySchema,
  type NearbyBloodBanksQuery,
  type NearbyCampaignsQuery,
  type NearbyCampsQuery,
  type NearbyLocationQuery,
} from './schemas/nearby.schemas.js';

function originOf(query: NearbyLocationQuery) {
  return resolveNearbyOrigin({
    latitude: query.lat,
    longitude: query.lng,
    city: query.city,
  });
}

@Public()
@Controller('api/v1/nearby')
export class NearbyController {
  constructor(private readonly nearbyService: NearbyService) {}

  @Get('blood-banks')
  findBloodBanks(
    @Query({ schema: nearbyBloodBanksQuerySchema }) query: NearbyBloodBanksQuery,
  ) {
    return this.nearbyService.findBloodBanks(originOf(query), query);
  }

  @Get('camps')
  findCamps(@Query({ schema: nearbyCampsQuerySchema }) query: NearbyCampsQuery) {
    return this.nearbyService.findCamps(originOf(query), query);
  }

  @Get('campaigns')
  findCampaigns(
    @Query({ schema: nearbyCampaignsQuerySchema }) query: NearbyCampaignsQuery,
  ) {
    return this.nearbyService.findCampaigns(originOf(query), query);
  }
}
