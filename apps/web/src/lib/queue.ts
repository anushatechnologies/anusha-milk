import { Queue } from "bullmq";

export const QUEUE_NAMES = {
  REPORTS: "dairyflow-reports",
  NOTIFICATIONS: "dairyflow-notifications",
  AI_TASKS: "dairyflow-ai-tasks",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

const queues = new Map<QueueName, Queue>();

function getQueue(name: QueueName): Queue | null {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;

  if (!queues.has(name)) {
    const parsed = new URL(redisUrl);
    queues.set(
      name,
      new Queue(name, {
        connection: {
          host: parsed.hostname,
          port: Number(parsed.port || 6379),
          password: parsed.password || undefined,
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: "exponential", delay: 2000 },
          removeOnComplete: 100,
          removeOnFail: 200,
        },
      })
    );
  }

  return queues.get(name) ?? null;
}

export async function enqueueJob<T extends Record<string, unknown>>(
  queueName: QueueName,
  jobName: string,
  payload: T
): Promise<{ queued: boolean; jobId?: string }> {
  const queue = getQueue(queueName);
  if (!queue) {
    return { queued: false };
  }

  try {
    const job = await queue.add(jobName, payload);
    return { queued: true, jobId: job.id };
  } catch (err) {
    console.warn(`[BullMQ] Failed to enqueue ${jobName} on ${queueName}:`, err);
    return { queued: false };
  }
}
