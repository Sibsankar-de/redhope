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
import {
  idParamSchema,
  paginationQuerySchema,
  type PaginationQuery,
} from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { CampsService } from './camps.service.js';
import {
  createCampSchema,
  listCampRegistrationsQuerySchema,
  listCampsQuerySchema,
  registerCampSchema,
  updateCampRegistrationSchema,
  updateCampSchema,
  type CreateCampDto,
  type ListCampRegistrationsQuery,
  type ListCampsQuery,
  type RegisterCampDto,
  type UpdateCampDto,
  type UpdateCampRegistrationDto,
} from './schemas/camps.schemas.js';

@Controller('api/v1/camps')
export class CampsController {
  constructor(private readonly campsService: CampsService) {}

  @Public()
  @Get()
  discoverCamps(@Query({ schema: listCampsQuerySchema }) query: ListCampsQuery) {
    return this.campsService.discoverCamps(query);
  }

  @Get('me/registrations')
  listMyRegistrations(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ) {
    return this.campsService.listMyRegistrations(user.id, query);
  }

  @Public()
  @Get(':id')
  getCampById(@Param('id', { schema: idParamSchema }) id: string) {
    return this.campsService.getCampById(id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Post()
  createCamp(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createCampSchema }) dto: CreateCampDto,
  ) {
    return this.campsService.createCamp(user.id, dto);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Patch(':id')
  updateCamp(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateCampSchema }) dto: UpdateCampDto,
  ) {
    return this.campsService.updateCamp(actor, id, dto);
  }

  @Post(':id/register')
  registerForCamp(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: registerCampSchema }) dto: RegisterCampDto,
  ) {
    return this.campsService.registerForCamp(user.id, id, dto);
  }

  @Patch(':id/register/cancel')
  cancelMyRegistration(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.campsService.cancelMyRegistration(user.id, id);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Get(':id/registrations')
  listCampRegistrations(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Query({ schema: listCampRegistrationsQuerySchema })
    query: ListCampRegistrationsQuery,
  ) {
    return this.campsService.listCampRegistrations(actor, id, query);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Patch(':id/registrations/:registrationId')
  updateRegistrationStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Param('registrationId', { schema: idParamSchema }) registrationId: string,
    @Body({ schema: updateCampRegistrationSchema })
    dto: UpdateCampRegistrationDto,
  ) {
    return this.campsService.updateRegistrationStatus(
      actor,
      id,
      registrationId,
      dto,
    );
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Post(':id/reminders')
  sendCampReminders(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.campsService.sendCampReminders(actor, id);
  }
}
