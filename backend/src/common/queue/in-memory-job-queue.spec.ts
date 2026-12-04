import { afterEach, describe, expect, it, vi } from 'vitest';
import { InMemoryJobQueue } from './in-memory-job-queue.js';
import { defineJob } from './job-queue.js';

const PING = defineJob<{ id: number }>('ping');

async function flush() {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

describe('InMemoryJobQueue', () => {
  afterEach(() => vi.useRealTimers());

  it('returns from enqueue before the job runs, then processes it', async () => {
    const queue = new InMemoryJobQueue();
    const seen: number[] = [];
    queue.process(PING, async ({ id }) => {
      seen.push(id);
    });

    queue.enqueue(PING, { id: 1 });
    expect(seen).toEqual([]);
    await flush();
    expect(seen).toEqual([1]);
  });

  it('holds jobs until a handler is registered', async () => {
    const queue = new InMemoryJobQueue();
    queue.enqueue(PING, { id: 7 });
    const handler = vi.fn(async () => {});
    await flush();
    queue.process(PING, handler);
    await flush();
    expect(handler).toHaveBeenCalledWith({ id: 7 });
  });

  it('retries with backoff and gives up after the maximum attempts', async () => {
    vi.useFakeTimers();
    const queue = new InMemoryJobQueue({ maxAttempts: 3, retryBaseDelayMs: 10 });
    const handler = vi.fn(async () => {
      throw new Error('db down');
    });
    queue.process(PING, handler);
    queue.enqueue(PING, { id: 1 });

    await vi.runAllTimersAsync();
    expect(handler).toHaveBeenCalledTimes(3);
    expect(queue.size).toBe(0);
  });

  it('limits concurrency', async () => {
    const queue = new InMemoryJobQueue({ concurrency: 2 });
    let active = 0;
    let peak = 0;
    const releases: Array<() => void> = [];
    queue.process(PING, () => {
      active += 1;
      peak = Math.max(peak, active);
      return new Promise<void>((resolve) => releases.push(() => { active -= 1; resolve(); }));
    });
    for (let i = 0; i < 5; i++) queue.enqueue(PING, { id: i });
    await flush();
    expect(peak).toBe(2);
    while (releases.length) {
      releases.shift()!();
      await flush();
    }
    expect(peak).toBe(2);
    expect(queue.size).toBe(0);
  });

  it('rejects a second handler for the same job', () => {
    const queue = new InMemoryJobQueue();
    queue.process(PING, async () => {});
    expect(() => queue.process(PING, async () => {})).toThrow();
  });
});
