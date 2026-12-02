import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { UserRole } from '../../generated/prisma/client.js';
import { AnalyticsService } from './analytics.service.js';
import {
  analyticsWindowQuerySchema,
  createInventoryLotSchema,
  expiringInventoryQuerySchema,
  listInventoryLotsQuerySchema,
  type AnalyticsWindowQuery,
  type CreateInventoryLotDto,
  type ExpiringInventoryQuery,
  type ListInventoryLotsQuery,
} from './schemas/analytics.schemas.js';

@Controller('api/v1/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Roles(UserRole.ORGANIZATION)
  @Get('organization/overview')
  getOrganizationOverview(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: analyticsWindowQuerySchema }) query: AnalyticsWindowQuery,
  ) {
    return this.analyticsService.getOrganizationOverview(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('organization/inventory-trends')
  getInventoryTrends(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: analyticsWindowQuerySchema }) query: AnalyticsWindowQuery,
  ) {
    return this.analyticsService.getInventoryTrends(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Post('organization/inventory-lots')
  createInventoryLot(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createInventoryLotSchema }) dto: CreateInventoryLotDto,
  ) {
    return this.analyticsService.createInventoryLot(user.id, dto);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('organization/inventory-lots')
  listInventoryLots(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listInventoryLotsQuerySchema })
    query: ListInventoryLotsQuery,
  ) {
    return this.analyticsService.listInventoryLots(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('organization/expiring-inventory')
  getExpiringInventory(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: expiringInventoryQuerySchema })
    query: ExpiringInventoryQuery,
  ) {
    return this.analyticsService.getExpiringInventory(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('organization/donations')
  getDonationStatistics(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: analyticsWindowQuerySchema }) query: AnalyticsWindowQuery,
  ) {
    return this.analyticsService.getDonationStatistics(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('organization/requests')
  getRequestFulfilmentAnalytics(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: analyticsWindowQuerySchema }) query: AnalyticsWindowQuery,
  ) {
    return this.analyticsService.getRequestFulfilmentAnalytics(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('organization/camps')
  getCampAnalytics(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: analyticsWindowQuerySchema }) query: AnalyticsWindowQuery,
  ) {
    return this.analyticsService.getCampAnalytics(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('organization/community')
  getCommunityActivityReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: analyticsWindowQuerySchema }) query: AnalyticsWindowQuery,
  ) {
    return this.analyticsService.getCommunityActivityReport(user.id, query);
  }

  @Roles(UserRole.ADMIN)
  @Get('ecosystem')
  getEcosystemOverview() {
    return this.analyticsService.getEcosystemOverview();
  }
}
