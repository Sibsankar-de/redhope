import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { RequestDispatchService } from './dispatch/request-dispatch.service.js';
import { RequestMatchingService } from './dispatch/request-matching.service.js';
import { RequestRoutingService } from './request-routing.service.js';
import { RequestsCoordinationService } from './requests-coordination.service.js';
import { RequestsController } from './requests.controller.js';
import { RequestsService } from './requests.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [RequestsController],
  providers: [
    RequestsService,
    RequestsCoordinationService,
    RequestMatchingService,
    RequestDispatchService,
    RequestRoutingService,
  ],
  exports: [RequestsService],
})
export class RequestsModule {}
