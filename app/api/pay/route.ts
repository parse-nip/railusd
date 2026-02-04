import { NextRequest, NextResponse } from 'next/server'
import { authenticateApiKey, getApiKeyFromRequest } from '@/lib/auth'
import { supabase } from '@/lib/db'
import { payoutQueue } from '@/lib/queue'
import { v4 as uuidv4 } from 'uuid'
import { z } from 'zod'
import type { PayRequest, PayResponse } from '@/types'

const payRequestSchema = z.object({
  contractorId: z.string().min(1),
  amountUsd: z.number().positive(),
  idempotencyKey: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    // Authenticate
    const apiKey = getApiKeyFromRequest(request)
    if (!apiKey) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Missing API key' } },
        { status: 401 }
      )
    }

    const customer = await authenticateApiKey(apiKey)
    if (!customer) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Invalid API key' } },
        { status: 401 }
      )
    }

    // Parse and validate request
    const body = await request.json()
    const validationResult = payRequestSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: validationResult.error.errors[0].message } },
        { status: 400 }
      )
    }

    const { contractorId, amountUsd, idempotencyKey } = validationResult.data

    // Check idempotency
    if (idempotencyKey) {
      const { data: existingPayout } = await supabase
        .from('payouts')
        .select('payout_id, status')
        .eq('customer_id', customer.id)
        .eq('idempotency_key', idempotencyKey)
        .single()

      if (existingPayout) {
        return NextResponse.json({
          payoutId: existingPayout.payout_id,
          status: existingPayout.status === 'succeeded' ? 'succeeded' : 'processing',
          estimatedTime: '5min',
        } as PayResponse)
      }
    }

    // Get customer wallet
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('*')
      .eq('customer_id', customer.id)
      .single()

    if (walletError || !wallet) {
      return NextResponse.json(
        { error: { code: 'WALLET_NOT_FOUND', message: 'Wallet not found' } },
        { status: 404 }
      )
    }

    // Check balance
    const balance = parseFloat(wallet.balance_usd)
    if (balance < amountUsd) {
      return NextResponse.json(
        { error: { code: 'INSUFFICIENT_BALANCE', message: `Insufficient balance. Available: $${balance}` } },
        { status: 400 }
      )
    }

    // Get contractor info
    const { data: contractor, error: contractorError } = await supabase
      .from('contractors')
      .select('*')
      .eq('customer_id', customer.id)
      .eq('contractor_id', contractorId)
      .single()

    if (contractorError || !contractor) {
      return NextResponse.json(
        { error: { code: 'CONTRACTOR_NOT_FOUND', message: `Contractor ${contractorId} not found` } },
        { status: 404 }
      )
    }

    // Generate payout ID
    const payoutId = `payout_${Date.now()}_${uuidv4().split('-')[0]}`

    // Create payout record
    const { data: payout, error: payoutError } = await supabase
      .from('payouts')
      .insert({
        payout_id: payoutId,
        customer_id: customer.id,
        contractor_id: contractorId,
        amount_usd: amountUsd.toString(),
        status: 'pending',
        source_chain: wallet.deposit_chain,
        destination_chain: contractor.chain,
        destination_address: contractor.address,
        idempotency_key: idempotencyKey || null,
        estimated_time: '5min',
      })
      .select()
      .single()

    if (payoutError || !payout) {
      console.error('Error creating payout:', payoutError)
      return NextResponse.json(
        { error: { code: 'INTERNAL_ERROR', message: 'Failed to create payout' } },
        { status: 500 }
      )
    }

    // Deduct balance
    const newBalance = balance - amountUsd
    await supabase
      .from('wallets')
      .update({ balance_usd: newBalance.toString() })
      .eq('id', wallet.id)

    // Create ledger entry
    await supabase
      .from('ledger_entries')
      .insert({
        wallet_id: wallet.id,
        payout_id: payout.id,
        type: 'payout',
        amount_usd: (-amountUsd).toString(),
        metadata: { payout_id: payoutId, contractor_id: contractorId },
      })

    // Enqueue payout job
    await payoutQueue.add('process-payout', {
      payoutId,
      customerId: customer.id,
      contractorId,
      amountUsd,
      destinationChain: contractor.chain,
      destinationAddress: contractor.address,
    })

    // Update status to processing
    await supabase
      .from('payouts')
      .update({ status: 'processing' })
      .eq('id', payout.id)

    return NextResponse.json({
      payoutId,
      status: 'processing' as const,
      estimatedTime: '5min',
    } as PayResponse)
  } catch (error) {
    console.error('Error in /api/pay:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}

