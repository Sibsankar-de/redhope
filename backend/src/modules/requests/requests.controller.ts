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
import { RequestsCoordinationService } from './requests-coordination.service.js';
import { RequestRoutingService } from './request-routing.service.js';
import { RequestsService } from './requests.service.js';
import {
  createRequestMessageSchema,
  createRequestSchema,
  createRequestUpdateSchema,
  distributeRequestSchema,
  donorRespondSchema,
  listMyRequestsQuerySchema,
  listRequestsQuerySchema,
  listRoutedRequestsQuerySchema,
  respondToRequestSchema,
  updateFulfilmentSchema,
  type CreateRequestDto,
  type CreateRequestMessageDto,
  type CreateRequestUpdateDto,
  type DistributeRequestDto,
  type DonorRespondDto,
  type ListMyRequestsQuery,
  type ListRequestsQuery,
  type ListRoutedRequestsQuery,
  type RespondToRequestDto,
  type UpdateFulfilmentDto,
} from './schemas/requests.schemas.js';

@Controller('api/v1/requests')
export class RequestsController {
  constructor(
    private readonly requestsService: RequestsService,
    private readonly coordinationService: RequestsCoordinationService,
    private readonly routingService: RequestRoutingService,
  ) {}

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

  @Get('nearby')
  discoverNearbyRequests(
    @Query({ schema: listRequestsQuerySchema }) query: ListRequestsQuery,
  ) {
    return this.requestsService.discoverNearbyRequests(query);
  }

  @Get('donor/matched')
  listDonorMatchedRequests(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ) {
    return this.coordinationService.listDonorMatchedRequests(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('routed')
  listRoutedRequests(
    @CurrentUser() actor: AuthenticatedUser,
    @Query({ schema: listRoutedRequestsQuerySchema }) query: ListRoutedRequestsQuery,
  ) {
    return this.routingService.listRoutedRequests(actor, query);
  }

  @Public()
  @Get('share/:shareCode')
  getShareableRequest(
    @Param('shareCode', { schema: idParamSchema }) shareCode: string,
  ) {
    return this.coordinationService.getShareableRequest(shareCode);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Get()
  listRequests(
    @CurrentUser() actor: AuthenticatedUser,
    @Query({ schema: listRequestsQuerySchema }) query: ListRequestsQuery,
  ) {
    return this.requestsService.listRequests(query, actor);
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

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Post(':id/distribute')
  distributeRequest(
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: distributeRequestSchema }) dto: DistributeRequestDto,
  ) {
    return this.coordinationService.distributeRequest(id, dto);
  }

  @Roles(UserRole.ORGANIZATION, UserRole.ADMIN)
  @Get(':id/matching-donors')
  findMatchingDonors(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.coordinationService.findMatchingDonors(actor, id);
  }

  @Get(':id/donor-responses')
  listDonorResponses(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.routingService.listDonorResponses(actor, id);
  }

  @Post(':id/donor-respond')
  donorRespond(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: donorRespondSchema }) dto: DonorRespondDto,
  ) {
    return this.coordinationService.donorRespondToRequest(user.id, id, dto);
  }

  @Get(':id/updates')
  listUpdates(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.coordinationService.listUpdates(actor, id);
  }

  @Post(':id/updates')
  addUpdate(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: createRequestUpdateSchema }) dto: CreateRequestUpdateDto,
  ) {
    return this.coordinationService.addUpdate(actor, id, dto);
  }

  @Get(':id/messages')
  listMessages(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.coordinationService.listMessages(actor, id);
  }

  @Post(':id/messages')
  sendMessage(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: createRequestMessageSchema }) dto: CreateRequestMessageDto,
  ) {
    return this.coordinationService.sendMessage(actor, id, dto);
  }

  @Patch(':id/fulfilment')
  updateFulfilment(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
    @Body({ schema: updateFulfilmentSchema }) dto: UpdateFulfilmentDto,
  ) {
    return this.coordinationService.updateFulfilment(actor, id, dto);
  }
}
