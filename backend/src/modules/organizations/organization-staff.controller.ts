import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { OrganizationStaffService } from './organization-staff.service.js';
import {
  addStaffSchema,
  updateStaffSchema,
  type AddStaffDto,
  type UpdateStaffDto,
} from './schemas/staff.schemas.js';

@Roles(UserRole.ORGANIZATION)
@Controller('api/v1/organizations/me/staff')
export class OrganizationStaffController {
  constructor(private readonly staffService: OrganizationStaffService) {}

  @Get('roles')
  listRoles() {
    return this.staffService.listRolesAndPermissions();
  }

  @Get()
  listStaff(@CurrentUser() user: AuthenticatedUser) {
    return this.staffService.listStaff(user.id);
  }

  @Post()
  addStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: addStaffSchema }) dto: AddStaffDto,
  ) {
    return this.staffService.addStaff(user.id, dto);
  }

  @Patch(':staffId')
  updateStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Param('staffId', { schema: idParamSchema }) staffId: string,
    @Body({ schema: updateStaffSchema }) dto: UpdateStaffDto,
  ) {
    return this.staffService.updateStaff(user.id, staffId, dto);
  }

  @Delete(':staffId')
  removeStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Param('staffId', { schema: idParamSchema }) staffId: string,
  ) {
    return this.staffService.removeStaff(user.id, staffId);
  }
}
