import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

const AUDIO_TTL_MS = 15 * 60 * 1000;

export interface StoredAudio {
  data: Buffer;
  mimeType: string;
}

/**
 * Holds generated reply audio until Twilio fetches it for `<Play>`.
 * Tokens are 256-bit random values; entries expire after AUDIO_TTL_MS.
 * In-memory: requires calls to stick to one instance (see architecture.md).
 */
@Injectable()
export class CallAudioStore {
  private readonly entries = new Map<string, StoredAudio & { expiresAt: number }>();

  put(audioBase64: string, mimeType: string): string {
    this.evictExpired();
    const token = randomBytes(32).toString('hex');
    this.entries.set(token, {
      data: Buffer.from(audioBase64, 'base64'),
      mimeType,
      expiresAt: Date.now() + AUDIO_TTL_MS,
    });
    return token;
  }

  get(token: string): StoredAudio | null {
    const entry = this.entries.get(token);
    if (!entry || entry.expiresAt <= Date.now()) {
      this.entries.delete(token);
      return null;
    }
    return { data: entry.data, mimeType: entry.mimeType };
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [token, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(token);
    }
  }
}
