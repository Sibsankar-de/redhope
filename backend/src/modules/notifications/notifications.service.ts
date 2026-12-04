import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PushGateway } from './push/push-gateway.js';
import type {
  ListNotificationsQuery,
  UpdateNotificationPreferencesDto,
} from './schemas/notifications.schemas.js';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: string;
}

const PREFERENCE_FIELD_BY_TYPE: Partial<
  Record<
    NotificationType,
    | 'requestAlerts'
    | 'requestUpdates'
    | 'campReminders'
    | 'donationReminders'
  >
> = {
  [NotificationType.DONOR_REQUEST_ALERT]: 'requestAlerts',
  [NotificationType.REQUEST_UPDATE]: 'requestUpdates',
  [NotificationType.REQUEST_MESSAGE]: 'requestUpdates',
  [NotificationType.CAMP_REMINDER]: 'campReminders',
  [NotificationType.DONATION_REMINDER]: 'donationReminders',
};

const DEFAULT_PREFERENCES = {
  requestAlerts: true,
  requestUpdates: true,
  campReminders: true,
  donationReminders: true,
  campaignUpdates: true,
  quietHoursStart: null as number | null,
  quietHoursEnd: null as number | null,
};

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushGateway,
  ) {}

  /** Stores the notification (unless the user opted out) and pushes it to their devices. */
  async notifyUser(input: CreateNotificationInput) {
    const preferenceKey = PREFERENCE_FIELD_BY_TYPE[input.type];
    if (preferenceKey && this.prisma.notificationPreference) {
      const pref = await this.prisma.notificationPreference.findUnique({
        where: { userId: input.userId },
      });
      if (pref && !pref[preferenceKey]) {
        return null;
      }
    }

    const notification = await this.prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        message: input.message,
        referenceId: input.referenceId,
      },
    });

    this.push.publish(notification.userId, {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      referenceId: notification.referenceId,
      createdAt: notification.createdAt,
    });
    return notification;
  }

  async getPreferences(userId: string) {
    const pref = await this.prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!pref) {
      return { userId, ...DEFAULT_PREFERENCES };
    }

    return pref;
  }

  async updatePreferences(
    userId: string,
    dto: UpdateNotificationPreferencesDto,
  ) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      create: {
        userId,
        ...DEFAULT_PREFERENCES,
        ...dto,
      },
      update: dto,
    });
  }

  async listForUser(userId: string, query: ListNotificationsQuery) {
    const where = {
      userId,
      ...(query.unreadOnly ? { isRead: false } : {}),
    };

    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      items,
      total,
      unreadCount,
      page: query.page,
      limit: query.limit,
    };
  }

  async markAsRead(userId: string, notificationId: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!existing) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    return { updatedCount: result.count };
  }
}
