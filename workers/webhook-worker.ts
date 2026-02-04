import { Worker } from 'bullmq'
import { redisConnection } from '@/lib/queue'
import { supabase } from '@/lib/db'
import type { WebhookJobData } from '@/types'

const webhookSecret = process.env.WEBHOOK_SECRET || ''

const worker = new Worker<WebhookJobData>(
  'webhook-queue',
  async (job) => {
    const { customerId, event, payload } = job.data

    // Get customer webhook URL
    const { data: customer } = await supabase
      .from('customers')
      .select('webhook_url')
      .eq('id', customerId)
      .single()

    if (!customer?.webhook_url) {
      console.log(`No webhook URL for customer ${customerId}, skipping`)
      return { skipped: true }
    }

    try {
      // Sign payload if secret is configured
      const body = JSON.stringify(payload)
      let headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }

      if (webhookSecret) {
        const crypto = await import('crypto')
        const signature = crypto
          .createHmac('sha256', webhookSecret)
          .update(body)
          .digest('hex')
        headers['X-RailUSD-Signature'] = signature
      }

      // Send webhook
      const response = await fetch(customer.webhook_url, {
        method: 'POST',
        headers,
        body,
      })

      if (!response.ok) {
        throw new Error(`Webhook failed with status ${response.status}`)
      }

      console.log(`Webhook sent successfully for ${event} to customer ${customerId}`)
      return { success: true }
    } catch (error: any) {
      console.error(`Error sending webhook for ${event}:`, error.message)
      throw error
    }
  },
  {
    connection: redisConnection,
    concurrency: 10,
  }
)

console.log('Webhook worker started')

worker.on('completed', (job) => {
  console.log(`Webhook job ${job.id} completed`)
})

worker.on('failed', (job, err) => {
  console.error(`Webhook job ${job?.id} failed:`, err)
})

// Keep process alive
process.on('SIGTERM', async () => {
  await worker.close()
  process.exit(0)
})

