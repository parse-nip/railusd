// Database types
export interface Customer {
  id: string
  name: string
  api_key: string
  webhook_url: string | null
  created_at: string
  updated_at: string
}

export interface Wallet {
  id: string
  customer_id: string
  balance_usd: string
  deposit_address: string
  deposit_chain: string
  created_at: string
  updated_at: string
}

export interface Payout {
  id: string
  payout_id: string
  customer_id: string
  contractor_id: string
  amount_usd: string
  status: 'pending' | 'processing' | 'succeeded' | 'failed'
  source_chain: string | null
  destination_chain: string
  destination_address: string | null
  tx_hash: string | null
  estimated_time: string | null
  error_message: string | null
  idempotency_key: string | null
  created_at: string
  updated_at: string
}

export interface LedgerEntry {
  id: string
  wallet_id: string
  payout_id: string | null
  type: 'deposit' | 'payout' | 'refund'
  amount_usd: string
  metadata: Record<string, any> | null
  created_at: string
}

export interface Contractor {
  id: string
  customer_id: string
  contractor_id: string
  address: string
  chain: string
  created_at: string
  updated_at: string
}

// API Request/Response types
export interface PayRequest {
  contractorId: string
  amountUsd: number
  idempotencyKey?: string
}

export interface PayResponse {
  payoutId: string
  status: 'processing'
  estimatedTime: string
}

export interface PayoutStatusResponse {
  payoutId: string
  status: 'pending' | 'processing' | 'succeeded' | 'failed'
  amountUsd: string
  contractorId: string
  destinationChain: string
  destinationAddress: string | null
  txHash: string | null
  estimatedTime: string | null
  errorMessage: string | null
  createdAt: string
}

export interface WalletResponse {
  balanceUsd: string
  depositAddress: string
  depositChain: string
}

// Queue job types
export interface PayoutJobData {
  payoutId: string
  customerId: string
  contractorId: string
  amountUsd: number
  destinationChain: string
  destinationAddress: string
}

export interface WebhookJobData {
  customerId: string
  event: 'payout.succeeded' | 'payout.failed' | 'wallet.balance.updated'
  payload: Record<string, any>
}

// Webhook payload types
export interface PayoutSucceededPayload {
  event: 'payout.succeeded'
  payoutId: string
  contractorId: string
  amountUsd: string
  txHash: string
  destinationChain: string
  destinationAddress: string
}

export interface PayoutFailedPayload {
  event: 'payout.failed'
  payoutId: string
  contractorId: string
  amountUsd: string
  errorMessage: string
}

export interface WalletBalanceUpdatedPayload {
  event: 'wallet.balance.updated'
  walletId: string
  balanceUsd: string
  changeUsd: string
  type: 'deposit' | 'payout' | 'refund'
}

// Chain configuration
export type Chain = 'base' | 'arbitrum' | 'solana'
export type Asset = 'USDC' | 'USDT'

export interface ChainConfig {
  name: Chain
  rpcUrl: string
  explorerUrl: string
  testnet: boolean
}

