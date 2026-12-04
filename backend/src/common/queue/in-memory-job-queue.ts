import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { JobQueue, type JobDefinition, type JobHandler } from './job-queue.js';

export interface InMemoryJobQueueOptions {
  concurrency: number;
  maxAttempts: number;
  /** Delay before retry n (1-based) is `retryBaseDelayMs * 4^(n-1)`. */
  retryBaseDelayMs: number;
}

const DEFAULT_OPTIONS: InMemoryJobQueueOptions = {
  concurrency: 4,
  maxAttempts: 3,
  retryBaseDelayMs: 1_000,
};

interface QueuedJob {
  name: string;
  payload: unknown;
  attempt: number;
}

/**
 * Process-local queue. Jobs are lost if the process stops, so producers must
 * be able to recover unfinished work on startup.
 */
@Injectable()
export class InMemoryJobQueue extends JobQueue implements OnApplicationShutdown {
  private readonly logger = new Logger(InMemoryJobQueue.name);
  private readonly handlers = new Map<string, JobHandler<unknown>>();
  private readonly pending: QueuedJob[] = [];
  private readonly retryTimers = new Set<NodeJS.Timeout>();
  private running = 0;
  private stopped = false;
  private readonly options: InMemoryJobQueueOptions;

  constructor(options: Partial<InMemoryJobQueueOptions> = {}) {
    super();
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  process<TPayload>(job: JobDefinition<TPayload>, handler: JobHandler<TPayload>): void {
    if (this.handlers.has(job.name)) {
      throw new Error(`A handler is already registered for job "${job.name}"`);
    }
    this.handlers.set(job.name, handler as JobHandler<unknown>);
    this.drain();
  }

  enqueue<TPayload>(job: JobDefinition<TPayload>, payload: TPayload): void {
    if (this.stopped) {
      this.logger.warn(`Dropped job "${job.name}": queue is shutting down`);
      return;
    }
    this.pending.push({ name: job.name, payload, attempt: 1 });
    queueMicrotask(() => this.drain());
  }

  /** Number of jobs waiting or running; for diagnostics and tests. */
  get size(): number {
    return this.pending.length + this.running + this.retryTimers.size;
  }

  onApplicationShutdown(): void {
    this.stopped = true;
    for (const timer of this.retryTimers) clearTimeout(timer);
    this.retryTimers.clear();
    if (this.pending.length > 0) {
      this.logger.warn(`${this.pending.length} queued job(s) discarded on shutdown`);
    }
  }

  private drain(): void {
    while (!this.stopped && this.running < this.options.concurrency) {
      const index = this.pending.findIndex((job) => this.handlers.has(job.name));
      if (index === -1) return;
      const [job] = this.pending.splice(index, 1);
      void this.run(job!);
    }
  }

  private async run(job: QueuedJob): Promise<void> {
    this.running += 1;
    try {
      await this.handlers.get(job.name)!(job.payload);
    } catch (error) {
      this.handleFailure(job, error);
    } finally {
      this.running -= 1;
      this.drain();
    }
  }

  private handleFailure(job: QueuedJob, error: unknown): void {
    const reason = error instanceof Error ? error.message : String(error);
    if (job.attempt >= this.options.maxAttempts || this.stopped) {
      this.logger.error(
        `Job "${job.name}" failed permanently after ${job.attempt} attempt(s): ${reason}`,
        error instanceof Error ? error.stack : undefined,
      );
      return;
    }

    const delayMs = this.options.retryBaseDelayMs * 4 ** (job.attempt - 1);
    this.logger.warn(`Job "${job.name}" attempt ${job.attempt} failed (${reason}); retrying in ${delayMs}ms`);
    const timer = setTimeout(() => {
      this.retryTimers.delete(timer);
      this.pending.push({ ...job, attempt: job.attempt + 1 });
      this.drain();
    }, delayMs);
    this.retryTimers.add(timer);
  }
}
