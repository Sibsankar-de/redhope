import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { AdminService } from './admin.service.js';
import {
  listOrganizationsAdminQuerySchema,
  listUsersAdminQuerySchema,
  updateUserStatusSchema,
  verifyOrganizationSchema,
  type ListOrganizationsAdminQuery,
  type ListUsersAdminQuery,
  type UpdateUserStatusDto,
  type VerifyOrganizationDto,
} from './schemas/admin.schemas.js';

@Roles(UserRole.ADMIN)
@Controller('api/v1/admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('organizations')
  listOrganizations(
    @Query({ schema: listOrganizationsAdminQuerySchema })
    query: ListOrganizationsAdminQuery,
  ) {
    return this.adminService.listOrganizations(query);
  }

  @Patch('organizations/:id/verify')
  verifyOrganization(
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: verifyOrganizationSchema }) dto: VerifyOrganizationDto,
  ) {
    return this.adminService.verifyOrganization(id, dto);
  }

  @Get('users')
  listUsers(
    @Query({ schema: listUsersAdminQuerySchema }) query: ListUsersAdminQuery,
  ) {
    return this.adminService.listUsers(query);
  }

  @Patch('users/:id/status')
  updateUserStatus(
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateUserStatusSchema }) dto: UpdateUserStatusDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.adminService.updateUserStatus(id, dto, admin.id);
  }
}
