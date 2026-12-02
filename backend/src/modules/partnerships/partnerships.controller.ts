import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, Public, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { PartnershipsService } from './partnerships.service.js';
import {
  createCollaborationSchema,
  createExternalSourceSchema,
  listCollaborationsQuerySchema,
  listExternalSourcesQuerySchema,
  listPartnershipsQuerySchema,
  proposePartnershipSchema,
  respondCollaborationSchema,
  respondPartnershipSchema,
  syncExternalSourceSchema,
  type CreateCollaborationDto,
  type CreateExternalSourceDto,
  type ListCollaborationsQuery,
  type ListExternalSourcesQuery,
  type ListPartnershipsQuery,
  type ProposePartnershipDto,
  type RespondCollaborationDto,
  type RespondPartnershipDto,
  type SyncExternalSourceDto,
} from './schemas/partnerships.schemas.js';

@Controller('api/v1/partnerships')
export class PartnershipsController {
  constructor(private readonly partnershipsService: PartnershipsService) {}

  @Roles(UserRole.ORGANIZATION)
  @Post()
  proposePartnership(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: proposePartnershipSchema }) dto: ProposePartnershipDto,
  ) {
    return this.partnershipsService.proposePartnership(user.id, dto);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('me')
  listMyPartnerships(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listPartnershipsQuerySchema }) query: ListPartnershipsQuery,
  ) {
    return this.partnershipsService.listMyPartnerships(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Patch(':id/respond')
  respondToPartnership(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: respondPartnershipSchema }) dto: RespondPartnershipDto,
  ) {
    return this.partnershipsService.respondToPartnership(user.id, id, dto);
  }

  @Roles(UserRole.ORGANIZATION)
  @Post('collaborations')
  createCollaboration(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createCollaborationSchema }) dto: CreateCollaborationDto,
  ) {
    return this.partnershipsService.createCollaboration(user.id, dto);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('collaborations/me')
  listMyCollaborations(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listCollaborationsQuerySchema })
    query: ListCollaborationsQuery,
  ) {
    return this.partnershipsService.listMyCollaborations(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Patch('collaborations/:id/respond')
  respondToCollaboration(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: respondCollaborationSchema }) dto: RespondCollaborationDto,
  ) {
    return this.partnershipsService.respondToCollaboration(user.id, id, dto);
  }
}

@Controller('api/v1/ecosystem')
export class EcosystemController {
  constructor(private readonly partnershipsService: PartnershipsService) {}

  @Public()
  @Get('sources')
  listExternalSources(
    @Query({ schema: listExternalSourcesQuerySchema })
    query: ListExternalSourcesQuery,
  ) {
    return this.partnershipsService.listExternalSources(query);
  }

  @Roles(UserRole.ADMIN)
  @Post('sources')
  createExternalSource(
    @CurrentUser() admin: AuthenticatedUser,
    @Body({ schema: createExternalSourceSchema }) dto: CreateExternalSourceDto,
  ) {
    return this.partnershipsService.createExternalSource(admin.id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Post('sources/:id/sync')
  syncExternalSource(
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: syncExternalSourceSchema }) dto: SyncExternalSourceDto,
  ) {
    return this.partnershipsService.syncExternalSource(id, dto);
  }
}
