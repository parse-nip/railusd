---
name: RailUSD V1 Codebase
overview: Build complete V1 codebase for RailUSD - "Plaid for stablecoins" with Next.js 15, Supabase, BullMQ, supporting Base/Arbitrum/Solana chains, USDC/USDT assets, with one simple payout API, webhooks, and demo dashboard.
todos:
  - id: setup-project
    content: Initialize Next.js 15 project with TypeScript, install dependencies (Supabase client, BullMQ, Alchemy SDK, Across.to SDK, shadcn/ui)
    status: completed
  - id: database-schema
    content: Create Supabase migrations for all tables (customers, wallets, payouts, ledger_entries, contractors) with indexes and foreign keys
    status: completed
    dependencies:
      - setup-project
  - id: core-types
    content: Define TypeScript types for API requests/responses, database models, and queue jobs
    status: completed
    dependencies:
      - setup-project
  - id: auth-middleware
    content: Implement API key authentication middleware for API routes
    status: completed
    dependencies:
      - database-schema
  - id: pay-endpoint
    content: Build POST /api/pay endpoint with validation, balance checks, idempotency, and BullMQ enqueueing
    status: completed
    dependencies:
      - auth-middleware
      - core-types
  - id: payout-worker
    content: "Create BullMQ worker for payout processing: resolve contractor address, handle chain routing/bridging, execute transactions, update status"
    status: completed
    dependencies:
      - pay-endpoint
  - id: webhook-system
    content: Implement webhook delivery system with BullMQ queue, retry logic, and event types (payout.succeeded, payout.failed, wallet.balance.updated)
    status: completed
    dependencies:
      - payout-worker
  - id: deposit-flow
    content: Build deposit monitoring service to detect Base USDC deposits, credit balances, and trigger webhooks
    status: completed
    dependencies:
      - database-schema
  - id: dashboard-ui
    content: "Create Next.js dashboard pages with shadcn/ui components: wallets table, pay button, payouts table with explorer links"
    status: completed
    dependencies:
      - pay-endpoint
  - id: api-routes
    content: "Implement remaining API routes: GET /api/payouts/:id, GET /api/wallet, POST /api/webhooks/deposit"
    status: completed
    dependencies:
      - pay-endpoint
  - id: demo-setup
    content: Add seed scripts for test customer, test contractor (Lena), and testnet configuration
    status: completed
    dependencies:
      - dashboard-ui
  - id: documentation
    content: Write comprehensive README with setup instructions, API docs with curl examples, deployment guide, and demo walkthrough
    status: completed
    dependencies:
      - demo-setup
---

# RailUSD V1 Codebase Plan

## Architecture Overview

RailUSD provides a simple API to send stablecoins across chains. The system handles chain routing, bridging, and wallet management so customers only need to call one function.

**Core Flow:**

1. Customer deposits USDC/USDT to generated deposit address
2. Balance credited to internal USD ledger
3. Customer calls `railUsd.pay()` with contractor ID and amount
4. System routes payout (handles bridging if needed)
5. Webhooks notify customer of completion

## Tech Stack Setup

- **Framework**: Next.js 15 (App Router) with TypeScript
- **Database**: PostgreSQL via Supabase
- **Queue**: BullMQ with Redis
- **Blockchain**: Alchemy SDK for chain data, Across.to SDK for bridging
- **Deployment**: Vercel (API routes) + Supabase (database)
- **UI**: shadcn/ui components

## Database Schema (Supabase)

### Tables

1. **customers** - API customers

   - `id` (uuid, primary key)
   - `name` (text)
   - `api_key` (text, unique, indexed)
   - `webhook_url` (text, nullable)
   - `created_at`, `updated_at`

2. **wallets** - Customer USD wallets (internal ledger)

   - `id` (uuid, primary key)
   - `customer_id` (uuid, foreign key → customers)
   - `balance_usd` (numeric, default 0)
   - `deposit_address` (text) - Base USDC address for deposits
   - `deposit_chain` (text, default 'base')
   - `created_at`, `updated_at`

3. **payouts** - Payout transactions

   - `id` (uuid, primary key)
   - `payout_id` (text, unique, indexed) - customer-facing ID
   - `customer_id` (uuid, foreign key → customers)
   - `contractor_id` (text) - e.g., "lena_123"
   - `amount_usd` (numeric)
   - `status` (text: 'pending', 'processing', 'succeeded', 'failed')
   - `source_chain` (text)
   - `destination_chain` (text)
   - `destination_address` (text, nullable) - resolved from contractor_id
   - `tx_hash` (text, nullable)
   - `estimated_time` (text, nullable)
   - `error_message` (text, nullable)
   - `created_at`, `updated_at`

4. **ledger_entries** - Internal ledger for audit trail

   - `id` (uuid, primary key)
   - `wallet_id` (uuid, foreign key → wallets)
   - `payout_id` (uuid, nullable, foreign key → payouts)
   - `type` (text: 'deposit', 'payout', 'refund')
   - `amount_usd` (numeric)
   - `metadata` (jsonb)
   - `created_at`

5. **contractors** - Contractor address mapping (for demo)

   - `id` (uuid, primary key)
   - `customer_id` (uuid, foreign key → customers)
   - `contractor_id` (text) - e.g., "lena_123"
   - `address` (text) - destination wallet address
   - `chain` (text) - preferred chain
   - `created_at`, `updated_at`

### Indexes

- `customers.api_key` (unique)
- `payouts.payout_id` (unique)
- `payouts.customer_id`, `payouts.status` (composite for queries)
- `wallets.customer_id` (for lookups)

## API Routes

### POST /api/pay

**The core "ONE FUNCTION"**

Request:

```typescript
{
  contractorId: string;
  amountUsd: number;
  idempotencyKey?: string; // optional
}
```

Response:

```typescript
{
  payoutId: string;
  status: "processing";
  estimatedTime: string; // e.g., "5min"
}
```

**Implementation:**

- Authenticate via `X-API-Key` header
- Validate customer has sufficient balance
- Create payout record with status 'pending'
- Enqueue to BullMQ
- Return immediately with payoutId
- Handle idempotency (check existing payout by idempotencyKey)

### GET /api/payouts/:payoutId

Get payout status

### GET /api/wallet

Get customer wallet balance and deposit address

### POST /api/webhooks/deposit (internal)

Webhook handler for deposit detection (called by monitoring service)

## BullMQ Worker

**Queue**: `payout-queue`

**Worker Process** (`workers/payout-worker.ts`):

1. Receive payout job
2. Resolve contractor address from `contractor_id`
3. Determine routing:

   - If same chain: direct transfer
   - If different chain: use Across.to SDK for bridging

4. Execute transaction:

   - Base USDC → Solana USDC (for demo)
   - Use Alchemy for chain interactions

5. Update payout status
6. Trigger webhook to customer
7. Update ledger

**Job Data:**

```typescript
{
  payoutId: string;
  customerId: string;
  contractorId: string;
  amountUsd: number;
  destinationChain: string;
  destinationAddress: string;
}
```

## Webhook System

**Events:**

- `payout.succeeded` - Payout completed
- `payout.failed` - Payout failed
- `wallet.balance.updated` - Balance changed

**Implementation:**

- Store webhook URLs in `customers` table
- Queue webhook jobs in BullMQ (`webhook-queue`)
- Retry logic (exponential backoff)
- Sign payloads with HMAC (optional for V1)

## Dashboard (Next.js App)

**Pages:**

- `/` - Wallets table + "Pay test contractor" button
- `/payouts` - Payout history

**Components:**

- `WalletsTable` - List wallets with balance, deposit address
- `PayButton` - Trigger test payout to "Lena"
- `PayoutsTable` - Show payout history with status, explorer links

**Features:**

- Display Base USDC deposit address
- Show USD balance
- "Pay test contractor" button → calls `/api/pay` with test contractor
- Link to Solana explorer for completed payouts

## Deposit Flow

**Monitoring Service** (`lib/deposit-monitor.ts`):

- Poll Alchemy for deposits to customer deposit addresses
- On detection:

  1. Verify deposit amount
  2. Credit wallet balance
  3. Create ledger entry
  4. Trigger `wallet.balance.updated` webhook

**Deposit Address Generation:**

- Generate Base USDC address per customer wallet
- Store in `wallets.deposit_address`
- Use Alchemy to generate addresses (or EOA addresses)

## Configuration

**Environment Variables:**

- `DATABASE_URL` - Supabase connection string
- `REDIS_URL` - Redis for BullMQ
- `ALCHEMY_API_KEY` - Alchemy API key
- `ACROSS_API_KEY` - Across.to API key (if needed)
- `WEBHOOK_SECRET` - For signing webhooks
- `NEXT_PUBLIC_APP_URL` - For webhook callbacks

## File Structure

```
/
├── app/
│   ├── api/
│   │   ├── pay/
│   │   │   └── route.ts          # POST /api/pay
│   │   ├── payouts/
│   │   │   └── [id]/
│   │   │       └── route.ts      # GET /api/payouts/:id
│   │   ├── wallet/
│   │   │   └── route.ts          # GET /api/wallet
│   │   └── webhooks/
│   │       └── deposit/
│   │           └── route.ts      # POST /api/webhooks/deposit
│   ├── page.tsx                  # Dashboard home
│   └── payouts/
│       └── page.tsx              # Payouts page
├── lib/
│   ├── db.ts                     # Supabase client
│   ├── queue.ts                  # BullMQ setup
│   ├── auth.ts                   # API key authentication
│   ├── deposit-monitor.ts        # Deposit detection
│   └── webhooks.ts               # Webhook delivery
├── workers/
│   ├── payout-worker.ts          # BullMQ payout processor
│   └── webhook-worker.ts         # BullMQ webhook sender
├── components/
│   ├── ui/                       # shadcn components
│   ├── WalletsTable.tsx
│   ├── PayButton.tsx
│   └── PayoutsTable.tsx
├── types/
│   └── index.ts                  # TypeScript types
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── package.json
├── next.config.js
├── tsconfig.json
└── README.md                      # Setup + curl examples
```

## Implementation Details

### Error Handling

- Validate all inputs
- Return structured errors: `{ error: { code, message } }`
- Log errors for debugging
- Handle blockchain transaction failures gracefully

### Idempotency

- Use `idempotencyKey` from request (or generate from request hash)
- Check existing payout before creating new one
- Return existing payout if found

### Types

- Full TypeScript coverage
- Shared types between API and workers
- Database types from Supabase

### Demo Setup

- Seed test customer with API key
- Seed test contractor "lena_123" → Solana address
- Testnet configuration for Base and Solana
- Explorer links for testnet transactions

## Deployment Checklist

1. Supabase: Run migrations
2. Vercel: Deploy Next.js app
3. Redis: Set up for BullMQ (Vercel Redis or Upstash)
4. Workers: Deploy BullMQ workers (separate process or Vercel background functions)
5. Environment: Set all env vars
6. Test: Run demo payout flow

## README Contents

- Project overview
- Quick start (5min deploy)
- API documentation with curl examples