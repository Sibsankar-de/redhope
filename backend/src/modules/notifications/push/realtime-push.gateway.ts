import { Injectable, type MessageEvent } from '@nestjs/common';
import { interval, map, merge, Observable } from 'rxjs';
import { PushGateway, type PushMessage } from './push-gateway.js';

const HEARTBEAT_INTERVAL_MS = 25_000;

type Listener = (message: PushMessage) => void;

/**
 * Pushes notifications to clients holding an open stream for the user.
 * Delivery is best effort and process-local: offline users still get the
 * stored notification from the notifications list.
 */
@Injectable()
export class RealtimePushGateway extends PushGateway {
  private readonly listeners = new Map<string, Set<Listener>>();

  publish(userId: string, message: PushMessage): void {
    for (const listener of this.listeners.get(userId) ?? []) {
      listener(message);
    }
  }

  /** Server-sent events for one user: `notification` events plus periodic heartbeats. */
  stream(userId: string): Observable<MessageEvent> {
    const notifications = new Observable<MessageEvent>((subscriber) => {
      const listener: Listener = (message) =>
        subscriber.next({ type: 'notification', id: message.id, data: message });
      this.addListener(userId, listener);
      return () => this.removeListener(userId, listener);
    });
    const heartbeats = interval(HEARTBEAT_INTERVAL_MS).pipe(
      map((): MessageEvent => ({ type: 'heartbeat', data: {} })),
    );
    return merge(notifications, heartbeats);
  }

  connectionCount(userId: string): number {
    return this.listeners.get(userId)?.size ?? 0;
  }

  private addListener(userId: string, listener: Listener): void {
    const set = this.listeners.get(userId) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(userId, set);
  }

  private removeListener(userId: string, listener: Listener): void {
    const set = this.listeners.get(userId);
    if (!set) return;
    set.delete(listener);
    if (set.size === 0) this.listeners.delete(userId);
  }
}
