import { NextRequest, NextResponse } from 'next/server'
import { authenticateApiKey, getApiKeyFromRequest } from '@/lib/auth'
import { supabase } from '@/lib/db'
import type { PayoutStatusResponse } from '@/types'

export async function GET(request: NextRequest) {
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

    // Get payouts for customer
    const { data: payouts, error } = await supabase
      .from('payouts')
      .select('*')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) {
      throw error
    }

    const response: PayoutStatusResponse[] = (payouts || []).map((payout) => ({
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
    }))

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error in /api/payouts:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}

