import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const TURN_TTL_MS = 5 * 60 * 1000;

export type TurnPoll =
  | { status: 'ready'; twiml: string }
  | { status: 'pending' }
  | { status: 'unknown' };

interface TurnEntry {
  callSid: string;
  result: Promise<string>;
  createdAt: number;
}

/**
 * Lets a call turn outlive one Twilio webhook (which times out after ~15s):
 * the turn runs in the background and later webhooks for the same call
 * collect its TwiML. In-memory: requires calls to stick to one instance.
 */
@Injectable()
export class CallTurnCoordinator {
  private readonly turns = new Map<string, TurnEntry>();

  /** `work` must not reject; it should resolve to apology TwiML on failure. */
  start(callSid: string, work: Promise<string>): string {
    this.evictExpired();
    const turnId = randomBytes(24).toString('hex');
    this.turns.set(turnId, { callSid, result: work, createdAt: Date.now() });
    return turnId;
  }

  async poll(turnId: string, callSid: string, waitMs: number): Promise<TurnPoll> {
    const entry = this.turns.get(turnId);
    // A turn is only ever handed back to the call that started it.
    if (!entry || entry.callSid !== callSid) {
      return { status: 'unknown' };
    }

    const timer = new AbortController();
    const timeout = delay(waitMs, null, { signal: timer.signal }).catch(() => null);
    const twiml = await Promise.race([entry.result, timeout]);
    timer.abort();
    if (twiml === null) {
      return { status: 'pending' };
    }
    this.turns.delete(turnId);
    return { status: 'ready', twiml };
  }

  private evictExpired(): void {
    const cutoff = Date.now() - TURN_TTL_MS;
    for (const [id, entry] of this.turns) {
      if (entry.createdAt < cutoff) this.turns.delete(id);
    }
  }
}
