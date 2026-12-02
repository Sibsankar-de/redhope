import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  CurrentUser,
  Public,
  Roles,
} from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import {
  createAbuseReportSchema,
  createFeedbackSchema,
  listAbuseReportsQuerySchema,
  listFeedbackQuerySchema,
  resolveAbuseReportSchema,
  updateFeedbackStatusSchema,
  updateOrganizationTierSchema,
  verifyRequestSchema,
  type CreateAbuseReportDto,
  type CreateFeedbackDto,
  type ListAbuseReportsQuery,
  type ListFeedbackQuery,
  type ResolveAbuseReportDto,
  type UpdateFeedbackStatusDto,
  type UpdateOrganizationTierDto,
  type VerifyRequestDto,
} from './schemas/trust.schemas.js';
import { TrustService } from './trust.service.js';

@Controller('api/v1/trust')
export class TrustController {
  constructor(private readonly trustService: TrustService) {}

  @Post('reports')
  createAbuseReport(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createAbuseReportSchema }) dto: CreateAbuseReportDto,
  ) {
    return this.trustService.createAbuseReport(user.id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('reports')
  listAbuseReports(
    @Query({ schema: listAbuseReportsQuerySchema }) query: ListAbuseReportsQuery,
  ) {
    return this.trustService.listAbuseReports(query);
  }

  @Roles(UserRole.ADMIN)
  @Patch('reports/:id/resolve')
  resolveAbuseReport(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: resolveAbuseReportSchema }) dto: ResolveAbuseReportDto,
  ) {
    return this.trustService.resolveAbuseReport(admin.id, id, dto);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Patch('requests/:id/verify')
  verifyBloodRequest(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: verifyRequestSchema }) dto: VerifyRequestDto,
  ) {
    return this.trustService.verifyBloodRequest(actor, id, dto);
  }

  @Public()
  @Get('freshness/organizations/:id')
  getOrganizationFreshness(
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.trustService.getOrganizationFreshness(id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('freshness/me')
  getMyOrganizationFreshness(@CurrentUser() user: AuthenticatedUser) {
    return this.trustService.getMyOrganizationFreshness(user.id);
  }

  @Post('feedback')
  createFeedback(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createFeedbackSchema }) dto: CreateFeedbackDto,
  ) {
    return this.trustService.createFeedback(user.id, dto);
  }

  @Public()
  @Get('feedback')
  listPublishedFeedback(
    @Query({ schema: listFeedbackQuerySchema }) query: ListFeedbackQuery,
  ) {
    return this.trustService.listPublishedFeedback(query);
  }

  @Roles(UserRole.ADMIN)
  @Patch('feedback/:id/status')
  updateFeedbackStatus(
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateFeedbackStatusSchema }) dto: UpdateFeedbackStatusDto,
  ) {
    return this.trustService.updateFeedbackStatus(id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('organizations/:id/tier')
  updateOrganizationTier(
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateOrganizationTierSchema })
    dto: UpdateOrganizationTierDto,
  ) {
    return this.trustService.updateOrganizationTier(id, dto);
  }
}
