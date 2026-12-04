import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { NotificationType } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsService', () => {
  it('lists notifications with unreadCount', async () => {
    const prisma = {
      notification: {
        findMany: vi.fn().mockResolvedValue([{ id: 'n1', isRead: false }]),
        count: vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(1),
      },
    } as unknown as PrismaService;

    const service = new NotificationsService(prisma, { publish: vi.fn() });
    const result = await service.listForUser('u1', { page: 1, limit: 20 });

    expect(result.items).toHaveLength(1);
    expect(result.unreadCount).toBe(1);
  });

  it('throws NotFoundException when marking another users notification', async () => {
    const prisma = {
      notification: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new NotificationsService(prisma, { publish: vi.fn() });
    await expect(service.markAsRead('u1', 'n-missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('skips creating notification when user preference opts out', async () => {
    const create = vi.fn();
    const prisma = {
      notificationPreference: {
        findUnique: vi.fn().mockResolvedValue({
          userId: 'u1',
          requestAlerts: false,
        }),
      },
      notification: { create },
    } as unknown as PrismaService;

    const service = new NotificationsService(prisma, { publish: vi.fn() });
    const result = await service.notifyUser({
      userId: 'u1',
      type: NotificationType.DONOR_REQUEST_ALERT,
      title: 'Urgent request',
      message: 'Need O+ blood',
    });

    expect(result).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it('returns default preferences when none are saved yet', async () => {
    const prisma = {
      notificationPreference: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new NotificationsService(prisma, { publish: vi.fn() });
    const prefs = await service.getPreferences('u1');

    expect(prefs.requestAlerts).toBe(true);
    expect(prefs.campReminders).toBe(true);
    expect(prefs.donationReminders).toBe(true);
  });
});
