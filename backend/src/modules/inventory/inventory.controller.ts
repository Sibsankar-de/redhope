import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { CurrentUser, Public, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { bloodGroupSchema } from '../../common/schemas/common.schemas.js';
import { BloodGroup, UserRole } from '../../generated/prisma/client.js';
import { InventoryService } from './inventory.service.js';
import {
  listInventoryHistoryQuerySchema,
  searchBloodQuerySchema,
  updateInventorySchema,
  type ListInventoryHistoryQuery,
  type SearchBloodQuery,
  type UpdateInventoryDto,
} from './schemas/inventory.schemas.js';

@Controller('api/v1')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Roles(UserRole.ORGANIZATION)
  @Get('organizations/me/inventory')
  getMyInventory(@CurrentUser() user: AuthenticatedUser) {
    return this.inventoryService.getMyInventory(user.id);
  }

  @Roles(UserRole.ORGANIZATION)
  @Get('organizations/me/inventory/history')
  getMyInventoryHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listInventoryHistoryQuerySchema })
    query: ListInventoryHistoryQuery,
  ) {
    return this.inventoryService.getMyInventoryHistory(user.id, query);
  }

  @Roles(UserRole.ORGANIZATION)
  @Put('organizations/me/inventory/:bloodGroup')
  updateBloodGroupInventory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bloodGroup', { schema: bloodGroupSchema }) bloodGroup: BloodGroup,
    @Body({ schema: updateInventorySchema }) dto: UpdateInventoryDto,
  ) {
    return this.inventoryService.updateBloodGroupInventory(
      user.id,
      bloodGroup,
      dto,
    );
  }

  @Public()
  @Get('blood/search')
  searchBlood(
    @Query({ schema: searchBloodQuerySchema }) query: SearchBloodQuery,
  ) {
    return this.inventoryService.searchBlood(query);
  }
}
