import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, Public, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { OrganizationsService } from './organizations.service.js';
import {
  discoverOrganizationsQuerySchema,
  operationalReportQuerySchema,
  submitVerificationSchema,
  updateOrganizationSchema,
  type DiscoverOrganizationsQuery,
  type OperationalReportQuery,
  type SubmitVerificationDto,
  type UpdateOrganizationDto,
} from './schemas/organizations.schemas.js';

@Controller('api/v1/organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Roles(UserRole.ORGANIZATION)
  @Get('me')
  getMyOrganization(@CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.getMyOrganization(user.id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Patch('me')
  updateMyOrganization(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: updateOrganizationSchema }) dto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.updateMyOrganization(user.id, dto);
  }

  @Roles(UserRole.ORGANIZATION)
  @Post('me/verification')
  submitVerification(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: submitVerificationSchema }) dto: SubmitVerificationDto,
  ) {
    return this.organizationsService.submitVerification(user.id, dto);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('me/dashboard')
  getMyDashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.getMyDashboard(user.id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('me/reports')
  getOperationalReport(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: operationalReportQuerySchema })
    query: OperationalReportQuery,
  ) {
    return this.organizationsService.getOperationalReport(user.id, query);
  }

  @Public()
  @Get()
  discoverVerified(
    @Query({ schema: discoverOrganizationsQuerySchema })
    query: DiscoverOrganizationsQuery,
  ) {
    return this.organizationsService.discoverVerified(query);
  }

  @Public()
  @Get(':id')
  getPublicById(@Param('id', { schema: idParamSchema }) id: string) {
    return this.organizationsService.getPublicOrganizationById(id);
  }
}
