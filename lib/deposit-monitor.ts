import { alchemy } from './blockchain'
import { supabase } from './db'
import { webhookQueue } from './queue'

// Monitor deposits to customer wallets
// This would typically run as a separate service/cron job
export async function checkDeposits() {
  try {
    // Get all wallets with deposit addresses
    const { data: wallets, error } = await supabase
      .from('wallets')
      .select('*, customers(id, webhook_url)')

    if (error || !wallets) {
      console.error('Error fetching wallets:', error)
      return
    }

    for (const wallet of wallets) {
      try {
        // Check for USDC transfers to deposit address
        // In production, use Alchemy's getAssetTransfers API
        const transfers = await alchemy.core.getAssetTransfers({
          fromBlock: '0x0',
          toAddress: wallet.deposit_address,
          category: ['erc20'],
          withMetadata: false,
          excludeZeroValue: false,
        })

        // Process each transfer
        for (const transfer of transfers.transfers) {
          // Check if we've already processed this transaction
          const { data: existing } = await supabase
            .from('ledger_entries')
            .select('id')
            .eq('metadata->>tx_hash', transfer.hash)
            .single()

          if (existing) {
            continue // Already processed
          }

          // USDC has 6 decimals
          const amountUsd = parseFloat(transfer.value || '0') / 1e6

          if (amountUsd > 0) {
            // Credit wallet
            const currentBalance = parseFloat(wallet.balance_usd)
            const newBalance = currentBalance + amountUsd

            await supabase
              .from('wallets')
              .update({ balance_usd: newBalance.toString() })
              .eq('id', wallet.id)

            // Create ledger entry
            await supabase
              .from('ledger_entries')
              .insert({
                wallet_id: wallet.id,
                type: 'deposit',
                amount_usd: amountUsd.toString(),
                metadata: { tx_hash: transfer.hash, from: transfer.from },
              })

            // Trigger webhook
            const customer = (wallet as any).customers
            if (customer?.webhook_url) {
              await webhookQueue.add('send-webhook', {
                customerId: customer.id,
                event: 'wallet.balance.updated',
                payload: {
                  event: 'wallet.balance.updated',
                  walletId: wallet.id,
                  balanceUsd: newBalance.toString(),
                  changeUsd: amountUsd.toString(),
                  type: 'deposit',
                },
              })
            }

            console.log(`Deposit detected: ${amountUsd} USDC to ${wallet.deposit_address}`)
          }
        }
      } catch (error) {
        console.error(`Error checking deposits for wallet ${wallet.id}:`, error)
      }
    }
  } catch (error) {
    console.error('Error in deposit monitor:', error)
  }
}

// Run deposit check (call this from a cron job or scheduled task)
if (require.main === module) {
  checkDeposits()
    .then(() => {
      console.log('Deposit check completed')
      process.exit(0)
    })
    .catch((error) => {
      console.error('Deposit check failed:', error)
      process.exit(1)
    })
}

