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
import { CampaignsService } from './campaigns.service.js';
import {
  createCampaignSchema,
  listCampaignsQuerySchema,
  updateCampaignSchema,
  type CreateCampaignDto,
  type ListCampaignsQuery,
  type UpdateCampaignDto,
} from './schemas/campaigns.schemas.js';

@Controller('api/v1/campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Public()
  @Get()
  listCampaigns(
    @Query({ schema: listCampaignsQuerySchema }) query: ListCampaignsQuery,
  ) {
    return this.campaignsService.listCampaigns(query);
  }

  @Public()
  @Get(':id')
  getCampaignById(@Param('id', { schema: idParamSchema }) id: string) {
    return this.campaignsService.getCampaignById(id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Post()
  createCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createCampaignSchema }) dto: CreateCampaignDto,
  ) {
    return this.campaignsService.createCampaign(user.id, dto);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Patch(':id')
  updateCampaign(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateCampaignSchema }) dto: UpdateCampaignDto,
  ) {
    return this.campaignsService.updateCampaign(actor, id, dto);
  }

  @Post(':id/join')
  joinCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.campaignsService.joinCampaign(user.id, id);
  }
}
