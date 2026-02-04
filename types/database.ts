// This file will be generated from Supabase, but for now we define the types manually
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      customers: {
        Row: {
          id: string
          name: string
          api_key: string
          webhook_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          api_key: string
          webhook_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          api_key?: string
          webhook_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      wallets: {
        Row: {
          id: string
          customer_id: string
          balance_usd: string
          deposit_address: string
          deposit_chain: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          balance_usd?: string
          deposit_address: string
          deposit_chain?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          customer_id?: string
          balance_usd?: string
          deposit_address?: string
          deposit_chain?: string
          created_at?: string
          updated_at?: string
        }
      }
      payouts: {
        Row: {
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
        Insert: {
          id?: string
          payout_id: string
          customer_id: string
          contractor_id: string
          amount_usd: string
          status: 'pending' | 'processing' | 'succeeded' | 'failed'
          source_chain?: string | null
          destination_chain: string
          destination_address?: string | null
          tx_hash?: string | null
          estimated_time?: string | null
          error_message?: string | null
          idempotency_key?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          payout_id?: string
          customer_id?: string
          contractor_id?: string
          amount_usd?: string
          status?: 'pending' | 'processing' | 'succeeded' | 'failed'
          source_chain?: string | null
          destination_chain?: string
          destination_address?: string | null
          tx_hash?: string | null
          estimated_time?: string | null
          error_message?: string | null
          idempotency_key?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      ledger_entries: {
        Row: {
          id: string
          wallet_id: string
          payout_id: string | null
          type: 'deposit' | 'payout' | 'refund'
          amount_usd: string
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          wallet_id: string
          payout_id?: string | null
          type: 'deposit' | 'payout' | 'refund'
          amount_usd: string
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          wallet_id?: string
          payout_id?: string | null
          type?: 'deposit' | 'payout' | 'refund'
          amount_usd?: string
          metadata?: Json | null
          created_at?: string
        }
      }
      contractors: {
        Row: {
          id: string
          customer_id: string
          contractor_id: string
          address: string
          chain: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          contractor_id: string
          address: string
          chain: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          customer_id?: string
          contractor_id?: string
          address?: string
          chain?: string
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}

