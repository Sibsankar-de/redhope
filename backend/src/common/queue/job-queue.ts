/** A named job type whose payload type is checked at enqueue and process sites. */
export interface JobDefinition<TPayload> {
  readonly name: string;
  /** Type-only marker; never set at runtime. */
  readonly payload?: TPayload;
}

export function defineJob<TPayload>(name: string): JobDefinition<TPayload> {
  return { name };
}

export type JobHandler<TPayload> = (payload: TPayload) => Promise<void>;

/**
 * Background work queue. Enqueueing never blocks the caller on the job's
 * execution. Implementations retry failed jobs a bounded number of times.
 */
export abstract class JobQueue {
  abstract process<TPayload>(job: JobDefinition<TPayload>, handler: JobHandler<TPayload>): void;
  abstract enqueue<TPayload>(job: JobDefinition<TPayload>, payload: TPayload): void;
}
