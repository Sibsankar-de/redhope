import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { JwtAuthGuard } from './common/auth/jwt-auth.guard.js';
import { RolesGuard } from './common/auth/roles.guard.js';
import { QueueModule } from './common/queue/queue.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AiModule } from './modules/ai/ai.module.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CampaignsModule } from './modules/campaigns/campaigns.module.js';
import { CampsModule } from './modules/camps/camps.module.js';
import { CommunityModule } from './modules/community/community.module.js';
import { DonationsModule } from './modules/donations/donations.module.js';
import { DonorsModule } from './modules/donors/donors.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { NearbyModule } from './modules/nearby/nearby.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { OrganizationsModule } from './modules/organizations/organizations.module.js';
import { PartnershipsModule } from './modules/partnerships/partnerships.module.js';
import { RequestsModule } from './modules/requests/requests.module.js';
import { TelephonyModule } from './modules/telephony/telephony.module.js';
import { TrustModule } from './modules/trust/trust.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    PrismaModule,
    QueueModule,
    AuthModule,
    UsersModule,
    OrganizationsModule,
    InventoryModule,
    DonorsModule,
    DonationsModule,
    CampsModule,
    CampaignsModule,
    RequestsModule,
    NotificationsModule,
    NearbyModule,
    AdminModule,
    AiModule,
    TelephonyModule,
    AnalyticsModule,
    PartnershipsModule,
    CommunityModule,
    TrustModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
