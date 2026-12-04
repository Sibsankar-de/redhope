import type { NotificationType } from '../../../generated/prisma/client.js';

/** What a client receives for each new notification. */
export interface PushMessage {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceId: string | null;
  createdAt: Date;
}

/**
 * Delivers stored notifications to a user's devices. The in-app realtime
 * gateway is the current implementation; an FCM-backed one can replace it.
 */
export abstract class PushGateway {
  abstract publish(userId: string, message: PushMessage): void;
}
