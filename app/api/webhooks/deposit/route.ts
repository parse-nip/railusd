import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'
import { webhookQueue } from '@/lib/queue'

// This endpoint is called by the deposit monitoring service
// In production, this should be secured with an internal API key
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { walletId, amountUsd, txHash } = body

    if (!walletId || !amountUsd || !txHash) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Missing required fields' } },
        { status: 400 }
      )
    }

    // Get wallet with customer info
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('*, customers(webhook_url, id)')
      .eq('id', walletId)
      .single()

    if (walletError || !wallet) {
      return NextResponse.json(
        { error: { code: 'WALLET_NOT_FOUND', message: 'Wallet not found' } },
        { status: 404 }
      )
    }

    // Update balance
    const currentBalance = parseFloat(wallet.balance_usd)
    const newBalance = currentBalance + parseFloat(amountUsd)

    const { error: updateError } = await supabase
      .from('wallets')
      .update({ balance_usd: newBalance.toString() })
      .eq('id', walletId)

    if (updateError) {
      throw updateError
    }

    // Create ledger entry
    await supabase
      .from('ledger_entries')
      .insert({
        wallet_id: walletId,
        type: 'deposit',
        amount_usd: amountUsd,
        metadata: { tx_hash: txHash },
      })

    // Trigger webhook if customer has webhook URL
    const customer = (wallet as any).customers
    if (customer?.webhook_url) {
      await webhookQueue.add('send-webhook', {
        customerId: customer.id,
        event: 'wallet.balance.updated',
        payload: {
          event: 'wallet.balance.updated',
          walletId,
          balanceUsd: newBalance.toString(),
          changeUsd: amountUsd,
          type: 'deposit',
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in /api/webhooks/deposit:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}

