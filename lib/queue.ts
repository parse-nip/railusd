import { Queue, Worker } from 'bullmq'
import Redis from 'ioredis'
import type { PayoutJobData, WebhookJobData } from '@/types'

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379'
const connection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
})

// Payout queue
export const payoutQueue = new Queue<PayoutJobData>('payout-queue', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
})

// Webhook queue
export const webhookQueue = new Queue<WebhookJobData>('webhook-queue', {
  connection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  },
})

export { connection as redisConnection }

