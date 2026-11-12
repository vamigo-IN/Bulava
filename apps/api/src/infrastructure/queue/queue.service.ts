import { Global, Inject, Injectable, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import { connectionFromUrl, createQueue, QueueEvents, QueueName, type Job, type JobPayloads, type JobsOptions, type Queue, type TypedQueue } from '@bulava/queue';
import { APP_CONFIG, type AppConfig } from '../../config/env';

export type AdminJobState = 'waiting' | 'active' | 'delayed' | 'failed' | 'completed';

const ADMIN_JOB_STATES: AdminJobState[] = ['waiting', 'active', 'delayed', 'failed', 'completed'];

function safeFailureReason(reason: string | undefined): string | null {
  if (!reason) return null;
  return reason
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted email]')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, '[redacted phone]')
    .replace(/\b(token|password|secret|authorization|api[_-]?key)\b\s*[:=]\s*\S+/gi, '$1=[redacted]')
    .slice(0, 1000);
}

/**
 * Producer side of BullMQ. The API only enqueues; workers (apps/worker,
 * apps/media-worker, apps/video-worker) consume. Admin views omit job payloads.
 */
@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private readonly queues = new Map<QueueName, TypedQueue<QueueName>>();
  private readonly connection;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.connection = connectionFromUrl(config.REDIS_URL);
  }

  private queue<N extends QueueName>(name: N): TypedQueue<N> {
    let q = this.queues.get(name);
    if (!q) {
      q = createQueue(name, this.connection) as unknown as TypedQueue<QueueName>;
      this.queues.set(name, q);
    }
    return q as unknown as TypedQueue<N>;
  }

  async add<N extends QueueName>(name: N, payload: JobPayloads[N], options: JobsOptions = {}): Promise<string | undefined> {
    // BullMQ types job names generically; payloads are typed by JobPayloads above.
    const queue = this.queue(name) as unknown as Queue<JobPayloads[N]>;
    const job = await queue.add(name as never, payload as never, options);
    return job.id;
  }

  /** Best effort: analytics must never break a user request. */
  async addQuietly<N extends QueueName>(name: N, payload: JobPayloads[N], options: JobsOptions = {}): Promise<void> {
    try {
      await this.add(name, payload, options);
    } catch (error) {
      this.logger.warn({ err: error, queue: name }, 'Failed to enqueue job');
    }
  }

  /**
   * Enqueue one attempt and wait for a worker to finish it, returning the
   * worker's result or throwing its error. For admin connection tests only.
   */
  async runAndWait<N extends QueueName>(name: N, payload: JobPayloads[N], timeoutMs: number): Promise<unknown> {
    const events = new QueueEvents(name, { connection: this.connection, prefix: 'bulava' });
    try {
      await events.waitUntilReady();
      const queue = this.queue(name) as unknown as Queue<JobPayloads[N]>;
      const job = await queue.add(name as never, payload as never, { attempts: 1, removeOnComplete: true, removeOnFail: 50 });
      return await job.waitUntilFinished(events, timeoutMs);
    } finally {
      await events.close().catch(() => undefined);
    }
  }

  /** A job's state and its worker's result, to report progress; never its data. Null once it is gone. */
  async jobState<N extends QueueName>(name: N, jobId: string): Promise<{ state: string; result: unknown } | null> {
    const job = await this.queue(name).getJob(jobId);
    if (!job) return null;
    return { state: await job.getState(), result: job.returnvalue };
  }

  async listAdminJobs(input: { queue?: QueueName; state?: AdminJobState; limit?: number } = {}) {
    const queues = input.queue ? [input.queue] : Object.values(QueueName);
    const states = input.state ? [input.state] : ADMIN_JOB_STATES;
    const perQueueLimit = input.queue ? (input.limit ?? 100) : Math.max(20, Math.ceil((input.limit ?? 100) / queues.length));
    const rows = await Promise.all(
      queues.map(async (queueName) => {
        const queue = this.queue(queueName);
        const byState = await Promise.all(
          states.map(async (state) => {
            const jobs = await queue.getJobs([state], 0, perQueueLimit - 1, false);
            return jobs.map((job) => ({
              id: job.id ?? '',
              queue: queueName,
              name: job.name,
              state,
              createdAt: new Date(job.timestamp).toISOString(),
              processedAt: job.processedOn ? new Date(job.processedOn).toISOString() : null,
              finishedAt: job.finishedOn ? new Date(job.finishedOn).toISOString() : null,
              attemptsMade: job.attemptsMade,
              maxAttempts: job.opts.attempts ?? 1,
              error: state === 'failed' ? safeFailureReason(job.failedReason) : null,
              sortTimestamp: job.timestamp,
            }));
          }),
        );
        return byState.flat();
      }),
    );
    return rows
      .flat()
      .sort((a, b) => b.sortTimestamp - a.sortTimestamp)
      .slice(0, input.limit ?? 100)
      .map(({ sortTimestamp: _sortTimestamp, ...job }) => job);
  }

  async getAdminJob<N extends QueueName>(name: N, jobId: string): Promise<Job<JobPayloads[N]> | null> {
    return (await this.queue(name).getJob(jobId)) ?? null;
  }

  async removeQueuedJob<N extends QueueName>(job: Job<JobPayloads[N]>): Promise<void> {
    const state = await job.getState();
    if (state !== 'waiting' && state !== 'delayed') throw new Error(`Cannot cancel a job in state ${state}`);
    await job.remove();
  }

  async counts(): Promise<Record<string, Record<string, number>>> {
    const out: Record<string, Record<string, number>> = {};
    for (const name of Object.values(QueueName)) {
      out[name] = await this.queue(name).getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed');
    }
    return out;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([...this.queues.values()].map((q) => q.close().catch(() => undefined)));
  }
}

@Global()
@Module({ providers: [QueueService], exports: [QueueService] })
export class QueueModule {}
