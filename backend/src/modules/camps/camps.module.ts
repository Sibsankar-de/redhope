import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { CampsController } from './camps.controller.js';
import { CampsService } from './camps.service.js';

@Module({
  imports: [NotificationsModule],
  controllers: [CampsController],
  providers: [CampsService],
  exports: [CampsService],
})
export class CampsModule {}
