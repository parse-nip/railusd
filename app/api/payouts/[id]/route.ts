import { NextRequest, NextResponse } from 'next/server'
import { authenticateApiKey, getApiKeyFromRequest } from '@/lib/auth'
import { supabase } from '@/lib/db'
import type { PayoutStatusResponse } from '@/types'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const payoutId = params.id

    // Get payout
    const { data: payout, error } = await supabase
      .from('payouts')
      .select('*')
      .eq('payout_id', payoutId)
      .eq('customer_id', customer.id)
      .single()

    if (error || !payout) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Payout not found' } },
        { status: 404 }
      )
    }

    const response: PayoutStatusResponse = {
      payoutId: payout.payout_id,
      status: payout.status,
      amountUsd: payout.amount_usd,
      contractorId: payout.contractor_id,
      destinationChain: payout.destination_chain,
      destinationAddress: payout.destination_address,
      txHash: payout.tx_hash,
      estimatedTime: payout.estimated_time,
      errorMessage: payout.error_message,
      createdAt: payout.created_at,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error in /api/payouts/[id]:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}

