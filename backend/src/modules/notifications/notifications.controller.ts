import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Sse,
  type MessageEvent,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { CurrentUser } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { NotificationsService } from './notifications.service.js';
import { RealtimePushGateway } from './push/realtime-push.gateway.js';
import {
  listNotificationsQuerySchema,
  updateNotificationPreferencesSchema,
  type ListNotificationsQuery,
  type UpdateNotificationPreferencesDto,
} from './schemas/notifications.schemas.js';

@Controller('api/v1/notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly realtimePush: RealtimePushGateway,
  ) {}

  /** Live in-app push: one `notification` event per new notification for the signed-in user. */
  @Sse('stream')
  stream(@CurrentUser() user: AuthenticatedUser): Observable<MessageEvent> {
    return this.realtimePush.stream(user.id);
  }

  @Get('preferences')
  getPreferences(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.getPreferences(user.id);
  }

  @Patch('preferences')
  updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: updateNotificationPreferencesSchema })
    dto: UpdateNotificationPreferencesDto,
  ) {
    return this.notificationsService.updatePreferences(user.id, dto);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listNotificationsQuerySchema })
    query: ListNotificationsQuery,
  ) {
    return this.notificationsService.listForUser(user.id, query);
  }

  @Patch('read-all')
  markAllAsRead(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.markAllAsRead(user.id);
  }

  @Patch(':id/read')
  markAsRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.notificationsService.markAsRead(user.id, id);
  }
}
