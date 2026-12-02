import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { UserRole } from '../../generated/prisma/client.js';
import { JyotiOrgService } from './jyoti-org.service.js';
import {
  languageSchema,
  orgQuerySchema,
  type OrgQueryDto,
} from './schemas/ai.schemas.js';

@Roles(UserRole.ORGANIZATION)
@Controller('api/v1/ai/organization')
export class AiOrgController {
  constructor(private readonly jyotiOrgService: JyotiOrgService) {}

  @Post('query')
  queryOrganization(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: orgQuerySchema }) dto: OrgQueryDto,
  ) {
    return this.jyotiOrgService.queryOrganization(user.id, dto);
  }

  @Get('insights/inventory')
  getInventoryInsights(
    @CurrentUser() user: AuthenticatedUser,
    @Query('language', { schema: languageSchema.optional() })
    language?: string,
  ) {
    return this.jyotiOrgService.getInventoryInsights(user.id, language);
  }

  @Get('insights/summary')
  getOperationalSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query('language', { schema: languageSchema.optional() })
    language?: string,
  ) {
    return this.jyotiOrgService.getOperationalSummary(user.id, language);
  }
}
