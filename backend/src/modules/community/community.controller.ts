import {
  Body,
  Controller,
  Delete,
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
import { CommunityService } from './community.service.js';
import {
  applyVolunteerSchema,
  outreachQuerySchema,
  recognizedDonorsQuerySchema,
  updateVolunteerStatusSchema,
  verifyDonorSchema,
  type ApplyVolunteerDto,
  type OutreachQuery,
  type RecognizedDonorsQuery,
  type UpdateVolunteerStatusDto,
  type VerifyDonorDto,
} from './schemas/community.schemas.js';

@Controller('api/v1/community')
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Public()
  @Get('accessibility/languages')
  getSupportedLanguages() {
    return this.communityService.getSupportedLanguages();
  }

  @Public()
  @Get('outreach')
  discoverRuralOutreach(
    @Query({ schema: outreachQuerySchema }) query: OutreachQuery,
  ) {
    return this.communityService.discoverRuralOutreach(query);
  }

  @Get('campaigns/personalized')
  getPersonalizedCampaigns(@CurrentUser() user: AuthenticatedUser) {
    return this.communityService.getPersonalizedCampaigns(user.id);
  }

  @Post('volunteers/apply')
  applyVolunteer(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: applyVolunteerSchema }) dto: ApplyVolunteerDto,
  ) {
    return this.communityService.applyVolunteer(user.id, dto);
  }

  @Get('volunteers/me')
  listMyVolunteerParticipations(@CurrentUser() user: AuthenticatedUser) {
    return this.communityService.listMyVolunteerParticipations(user.id);
  }

  @Delete('volunteers/:id')
  withdrawVolunteer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.communityService.withdrawVolunteer(user.id, id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('volunteers/organization')
  listOrganizationVolunteers(@CurrentUser() user: AuthenticatedUser) {
    return this.communityService.listOrganizationVolunteers(user.id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Patch('volunteers/:id/status')
  updateVolunteerStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateVolunteerStatusSchema }) dto: UpdateVolunteerStatusDto,
  ) {
    return this.communityService.updateVolunteerStatus(user.id, id, dto);
  }

  @Public()
  @Get('donors/recognized')
  listRecognizedDonors(
    @Query({ schema: recognizedDonorsQuerySchema })
    query: RecognizedDonorsQuery,
  ) {
    return this.communityService.listRecognizedDonors(query);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Patch('donors/:id/verify')
  verifyDonor(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: verifyDonorSchema }) dto: VerifyDonorDto,
  ) {
    return this.communityService.verifyDonor(actor, id, dto);
  }
}
