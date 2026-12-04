import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { PushGateway } from './push/push-gateway.js';
import { RealtimePushGateway } from './push/realtime-push.gateway.js';

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    RealtimePushGateway,
    { provide: PushGateway, useExisting: RealtimePushGateway },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
