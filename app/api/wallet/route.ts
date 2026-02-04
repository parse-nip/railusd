import { NextRequest, NextResponse } from 'next/server'
import { authenticateApiKey, getApiKeyFromRequest } from '@/lib/auth'
import { supabase } from '@/lib/db'
import type { WalletResponse } from '@/types'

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

    // Get wallet
    const { data: wallet, error } = await supabase
      .from('wallets')
      .select('*')
      .eq('customer_id', customer.id)
      .single()

    if (error || !wallet) {
      return NextResponse.json(
        { error: { code: 'WALLET_NOT_FOUND', message: 'Wallet not found' } },
        { status: 404 }
      )
    }

    const response: WalletResponse = {
      balanceUsd: wallet.balance_usd,
      depositAddress: wallet.deposit_address,
      depositChain: wallet.deposit_chain,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error in /api/wallet:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}

