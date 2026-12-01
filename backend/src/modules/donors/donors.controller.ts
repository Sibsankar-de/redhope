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
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { DonorsService } from './donors.service.js';
import {
  createManagedDonorSchema,
  listDonorsQuerySchema,
  registerSelfDonorSchema,
  updateManagedDonorSchema,
  updateSelfDonorSchema,
  type CreateManagedDonorDto,
  type ListDonorsQuery,
  type RegisterSelfDonorDto,
  type UpdateManagedDonorDto,
  type UpdateSelfDonorDto,
} from './schemas/donors.schemas.js';

@Controller('api/v1/donors')
export class DonorsController {
  constructor(private readonly donorsService: DonorsService) {}

  @Post('register')
  registerSelf(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: registerSelfDonorSchema }) dto: RegisterSelfDonorDto,
  ) {
    return this.donorsService.registerSelf(user.id, dto);
  }

  @Get('me')
  getSelf(@CurrentUser() user: AuthenticatedUser) {
    return this.donorsService.getSelf(user.id);
  }

  @Patch('me')
  updateSelf(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: updateSelfDonorSchema }) dto: UpdateSelfDonorDto,
  ) {
    return this.donorsService.updateSelf(user.id, dto);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Get()
  listDonors(
    @CurrentUser() actor: AuthenticatedUser,
    @Query({ schema: listDonorsQuerySchema }) query: ListDonorsQuery,
  ) {
    return this.donorsService.listDonors(actor, query);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Post()
  createManagedDonor(
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: createManagedDonorSchema }) dto: CreateManagedDonorDto,
  ) {
    return this.donorsService.createManagedDonor(actor, dto);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Patch(':id')
  updateManagedDonor(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateManagedDonorSchema }) dto: UpdateManagedDonorDto,
  ) {
    return this.donorsService.updateManagedDonor(actor, id, dto);
  }
}
