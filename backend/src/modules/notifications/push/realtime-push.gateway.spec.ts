import { describe, expect, it, vi } from 'vitest';
import { NotificationType } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications.service.js';
import { RealtimePushGateway } from './realtime-push.gateway.js';

const message = {
  id: 'n1',
  type: NotificationType.DONOR_REQUEST_ALERT,
  title: 'O+ blood needed nearby',
  message: '2 units',
  referenceId: 'req-1',
  createdAt: new Date(),
};

describe('RealtimePushGateway', () => {
  it('delivers only to the target user and cleans up on disconnect', () => {
    const gateway = new RealtimePushGateway();
    const mine = vi.fn();
    const theirs = vi.fn();
    const subscription = gateway.stream('u1').subscribe(mine);
    gateway.stream('u2').subscribe(theirs);

    gateway.publish('u1', message);
    expect(mine).toHaveBeenCalledWith({ type: 'notification', id: 'n1', data: message });
    expect(theirs).not.toHaveBeenCalled();

    subscription.unsubscribe();
    expect(gateway.connectionCount('u1')).toBe(0);
    gateway.publish('u1', message);
    expect(mine).toHaveBeenCalledTimes(1);
  });
});

describe('NotificationsService push', () => {
  it('pushes a stored notification and skips opted-out users', async () => {
    const created = { ...message, userId: 'u1', isRead: false };
    const prisma = {
      notificationPreference: { findUnique: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ requestAlerts: false }) },
      notification: { create: vi.fn().mockResolvedValue(created) },
    };
    const publish = vi.fn();
    const service = new NotificationsService(prisma as unknown as PrismaService, { publish });
    const input = { userId: 'u1', type: NotificationType.DONOR_REQUEST_ALERT, title: 't', message: 'm', referenceId: 'req-1' };

    await service.notifyUser(input);
    expect(publish).toHaveBeenCalledWith('u1', expect.objectContaining({ id: 'n1', referenceId: 'req-1' }));

    await expect(service.notifyUser(input)).resolves.toBeNull();
    expect(publish).toHaveBeenCalledTimes(1);
  });
});
