import { Global, Module } from '@nestjs/common';
import { InMemoryJobQueue } from './in-memory-job-queue.js';
import { JobQueue } from './job-queue.js';

@Global()
@Module({
  providers: [{ provide: JobQueue, useFactory: () => new InMemoryJobQueue() }],
  exports: [JobQueue],
})
export class QueueModule {}
