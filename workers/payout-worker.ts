import { Worker } from 'bullmq'
import { redisConnection } from '@/lib/queue'
import { supabase } from '@/lib/db'
import { webhookQueue } from '@/lib/queue'
import { transferUSDC, transferUSDCOnSolana, getExplorerUrl } from '@/lib/blockchain'
import type { PayoutJobData } from '@/types'

const privateKey = process.env.PRIVATE_KEY || ''

if (!privateKey) {
  console.warn('WARNING: PRIVATE_KEY not set. Payouts will fail.')
}

const worker = new Worker<PayoutJobData>(
  'payout-queue',
  async (job) => {
    const { payoutId, customerId, contractorId, amountUsd, destinationChain, destinationAddress } = job.data

    console.log(`Processing payout ${payoutId} to ${destinationAddress} on ${destinationChain}`)

    try {
      // Update status to processing
      await supabase
        .from('payouts')
        .update({ status: 'processing' })
        .eq('payout_id', payoutId)

      let txHash: string

      // Execute transaction based on destination chain
      if (destinationChain === 'solana') {
        txHash = await transferUSDCOnSolana(destinationAddress, amountUsd, privateKey)
      } else {
        // For EVM chains (Base, Arbitrum)
        // In production, you'd determine source chain and handle bridging if needed
        // For demo, assume we're sending from Base
        txHash = await transferUSDC('base', destinationAddress, amountUsd, privateKey)
      }

      // Update payout with success
      const explorerUrl = getExplorerUrl(destinationChain as any, txHash)
      
      await supabase
        .from('payouts')
        .update({
          status: 'succeeded',
          tx_hash: txHash,
          estimated_time: null,
        })
        .eq('payout_id', payoutId)

      // Get customer for webhook
      const { data: customer } = await supabase
        .from('customers')
        .select('webhook_url')
        .eq('id', customerId)
        .single()

      // Trigger success webhook
      if (customer?.webhook_url) {
        await webhookQueue.add('send-webhook', {
          customerId,
          event: 'payout.succeeded',
          payload: {
            event: 'payout.succeeded',
            payoutId,
            contractorId,
            amountUsd: amountUsd.toString(),
            txHash,
            destinationChain,
            destinationAddress,
            explorerUrl,
          },
        })
      }

      console.log(`Payout ${payoutId} succeeded: ${txHash}`)
      return { success: true, txHash }
    } catch (error: any) {
      console.error(`Error processing payout ${payoutId}:`, error)

      // Update payout with failure
      await supabase
        .from('payouts')
        .update({
          status: 'failed',
          error_message: error.message || 'Unknown error',
        })
        .eq('payout_id', payoutId)

      // Get customer for webhook
      const { data: customer } = await supabase
        .from('customers')
        .select('webhook_url')
        .eq('id', customerId)
        .single()

      // Trigger failure webhook
      if (customer?.webhook_url) {
        await webhookQueue.add('send-webhook', {
          customerId,
          event: 'payout.failed',
          payload: {
            event: 'payout.failed',
            payoutId,
            contractorId,
            amountUsd: amountUsd.toString(),
            errorMessage: error.message || 'Unknown error',
          },
        })
      }

      // Refund balance
      const { data: payout } = await supabase
        .from('payouts')
        .select('id, customer_id')
        .eq('payout_id', payoutId)
        .single()

      if (payout) {
        // Get customer wallet
        const { data: wallet } = await supabase
          .from('wallets')
          .select('id, balance_usd')
          .eq('customer_id', payout.customer_id)
          .single()

        if (wallet) {
          const currentBalance = parseFloat(wallet.balance_usd)
          const newBalance = currentBalance + amountUsd

          await supabase
            .from('wallets')
            .update({ balance_usd: newBalance.toString() })
            .eq('id', wallet.id)

          // Create refund ledger entry
          await supabase
            .from('ledger_entries')
            .insert({
              wallet_id: wallet.id,
              payout_id: payout.id,
              type: 'refund',
              amount_usd: amountUsd.toString(),
              metadata: { reason: 'payout_failed', error: error.message },
            })
        }
      }

      throw error
    }
  },
  {
    connection: redisConnection,
    concurrency: 5,
  }
)

console.log('Payout worker started')

worker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`)
})

worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err)
})

// Keep process alive
process.on('SIGTERM', async () => {
  await worker.close()
  process.exit(0)
})

