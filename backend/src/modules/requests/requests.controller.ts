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
import { RequestsService } from './requests.service.js';
import {
  createRequestSchema,
  listMyRequestsQuerySchema,
  listRequestsQuerySchema,
  respondToRequestSchema,
  type CreateRequestDto,
  type ListMyRequestsQuery,
  type ListRequestsQuery,
  type RespondToRequestDto,
} from './schemas/requests.schemas.js';

@Controller('api/v1/requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  createRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createRequestSchema }) dto: CreateRequestDto,
  ) {
    return this.requestsService.createRequest(user.id, dto);
  }

  @Get('me')
  listMyRequests(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listMyRequestsQuerySchema }) query: ListMyRequestsQuery,
  ) {
    return this.requestsService.listMyRequests(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Get()
  listRequests(
    @Query({ schema: listRequestsQuerySchema }) query: ListRequestsQuery,
  ) {
    return this.requestsService.listRequests(query);
  }

  @Get(':id')
  getRequestById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.requestsService.getRequestById(user, id);
  }

  @Patch(':id/cancel')
  cancelMyRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.requestsService.cancelMyRequest(user.id, id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Post(':id/respond')
  respondToRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: respondToRequestSchema }) dto: RespondToRequestDto,
  ) {
    return this.requestsService.respondToRequest(user.id, id, dto);
  }
}
