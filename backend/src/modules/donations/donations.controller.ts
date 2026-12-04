import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import {
  idParamSchema,
  paginationQuerySchema,
  type PaginationQuery,
} from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { DonationsService } from './donations.service.js';
import {
  createDonationSchema,
  listDonationsQuerySchema,
  logMyDonationSchema,
  updateDonationSchema,
  type CreateDonationDto,
  type ListDonationsQuery,
  type LogMyDonationDto,
  type UpdateDonationDto,
} from './schemas/donations.schemas.js';

@Controller('api/v1/donations')
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  @Get('me')
  listMyDonations(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ) {
    return this.donationsService.listMyDonations(user.id, query);
  }

  @Post('me')
  logMyDonation(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: logMyDonationSchema }) dto: LogMyDonationDto,
  ) {
    return this.donationsService.logMyDonation(user.id, dto);
  }

  @Get('me/summary')
  getMySummary(@CurrentUser() user: AuthenticatedUser) {
    return this.donationsService.getMyMilestonesAndEligibility(user.id);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Post('reminders/send')
  sendReminders(@CurrentUser() actor: AuthenticatedUser) {
    return this.donationsService.sendDonationReminders(actor);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Get()
  listDonations(
    @CurrentUser() actor: AuthenticatedUser,
    @Query({ schema: listDonationsQuerySchema }) query: ListDonationsQuery,
  ) {
    return this.donationsService.listDonations(actor, query);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Post()
  recordDonation(
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: createDonationSchema }) dto: CreateDonationDto,
  ) {
    return this.donationsService.recordDonation(actor, dto);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Patch(':id')
  updateDonation(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateDonationSchema }) dto: UpdateDonationDto,
  ) {
    return this.donationsService.updateDonation(actor, id, dto);
  }
}
