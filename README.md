# RailUSD - Plaid for Stablecoins

**Simple API that abstracts sending stablecoins on any chain, any amount to anywhere.**

RailUSD enables frictionless cross-chain stablecoin transactions. Payroll apps call one function to pay contractors in USDC/USDT. We handle chain routing and bridging so you don't have to.

## 🚀 Quick Start (5 minutes)

### Prerequisites

- Node.js 18+ 
- Supabase account
- Redis instance (for BullMQ)
- Alchemy API key

### 1. Clone and Install

```bash
git clone <your-repo>
cd RailUSD
npm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file:

```bash
# Database
DATABASE_URL=your_supabase_connection_string
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Redis (for BullMQ)
REDIS_URL=redis://localhost:6379

# Alchemy
ALCHEMY_API_KEY=your_alchemy_api_key
ALCHEMY_NETWORK=base-sepolia

# Solana
SOLANA_RPC_URL=https://api.devnet.solana.com

# Private key for transactions (use a dedicated wallet)
PRIVATE_KEY=your_wallet_private_key

# Webhooks (optional)
WEBHOOK_SECRET=your_webhook_secret

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Set Up Database

Run the Supabase migration:

```bash
# Using Supabase CLI
supabase db push

# Or manually run the SQL in supabase/migrations/001_initial_schema.sql
```

### 4. Seed Demo Data

```bash
npm run seed
```

This creates:
- A test customer with API key
- A wallet with deposit address
- A test contractor "lena_123" → Solana address

**Save the API key** that's printed - you'll need it for API requests.

### 5. Start the Application

```bash
# Terminal 1: Next.js app
npm run dev

# Terminal 2: Payout worker
npm run worker

# Terminal 3: Webhook worker (optional)
npm run webhook-worker
```

Visit `http://localhost:3000` to see the dashboard.

## 📖 API Documentation

### Authentication

All API requests require an API key in the `X-API-Key` header:

```bash
curl -H "X-API-Key: your_api_key" ...
```

### Core API - The ONE Function

#### POST /api/pay

Send stablecoins to a contractor.

**Request:**
```bash
curl -X POST http://localhost:3000/api/pay \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your_api_key" \
  -d '{
    "contractorId": "lena_123",
    "amountUsd": 2000,
    "idempotencyKey": "unique-key-123" // optional
  }'
```

**Response:**
```json
{
  "payoutId": "payout_1234567890_abc123",
  "status": "processing",
  "estimatedTime": "5min"
}
```

**Error Responses:**
- `401` - Invalid or missing API key
- `400` - Validation error or insufficient balance
- `404` - Contractor not found
- `500` - Internal server error

### Get Payout Status

#### GET /api/payouts/:payoutId

```bash
curl -H "X-API-Key: your_api_key" \
  http://localhost:3000/api/payouts/payout_1234567890_abc123
```

**Response:**
```json
{
  "payoutId": "payout_1234567890_abc123",
  "status": "succeeded",
  "amountUsd": "2000",
  "contractorId": "lena_123",
  "destinationChain": "solana",
  "destinationAddress": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  "txHash": "0x...",
  "estimatedTime": null,
  "errorMessage": null,
  "createdAt": "2024-01-01T00:00:00Z"
}
```

### Get Wallet Balance

#### GET /api/wallet

```bash
curl -H "X-API-Key: your_api_key" \
  http://localhost:3000/api/wallet
```

**Response:**
```json
{
  "balanceUsd": "10000.00",
  "depositAddress": "0x...",
  "depositChain": "base"
}
```

## 🔗 Webhooks

RailUSD sends webhooks to notify you of payout events. Configure your webhook URL when creating a customer.

### Events

#### payout.succeeded
```json
{
  "event": "payout.succeeded",
  "payoutId": "payout_123",
  "contractorId": "lena_123",
  "amountUsd": "2000",
  "txHash": "0x...",
  "destinationChain": "solana",
  "destinationAddress": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  "explorerUrl": "https://explorer.solana.com/tx/..."
}
```

#### payout.failed
```json
{
  "event": "payout.failed",
  "payoutId": "payout_123",
  "contractorId": "lena_123",
  "amountUsd": "2000",
  "errorMessage": "Transaction failed: insufficient gas"
}
```

#### wallet.balance.updated
```json
{
  "event": "wallet.balance.updated",
  "walletId": "wallet_123",
  "balanceUsd": "10000.00",
  "changeUsd": "5000.00",
  "type": "deposit"
}
```

## 🏗️ Architecture

### Components

1. **API Routes** (`app/api/`) - Next.js API routes for pay, wallet, payouts
2. **Workers** (`workers/`) - BullMQ workers for payout processing and webhooks
3. **Database** - Supabase PostgreSQL with tables for customers, wallets, payouts, ledger
4. **Blockchain** - Alchemy SDK for EVM chains, Solana Web3.js for Solana
5. **Dashboard** - Next.js pages for viewing wallets and payouts

### Flow

```
1. Customer deposits USDC → Base deposit address
2. Deposit detected → Balance credited
3. Customer calls POST /api/pay
4. Payout enqueued → BullMQ worker processes
5. Transaction executed → Status updated
6. Webhook sent → Customer notified
```

### Supported Chains (V1)

- **Base** (EVM) - USDC
- **Arbitrum** (EVM) - USDC  
- **Solana** - USDC

## 🧪 Demo Walkthrough

1. **Start the app:**
   ```bash
   npm run dev
   npm run worker
   ```

2. **Seed data:**
   ```bash
   npm run seed
   # Copy the API key
   ```

3. **Fund wallet:**
   - Send testnet USDC to the deposit address shown in the dashboard
   - Or manually credit balance in database

4. **Make a payout:**
   - Use the "Pay $2000 to Lena" button in the dashboard
   - Or use curl:
   ```bash
   curl -X POST http://localhost:3000/api/pay \
     -H "Content-Type: application/json" \
     -H "X-API-Key: YOUR_API_KEY" \
     -d '{"contractorId": "lena_123", "amountUsd": 2000}'
   ```

5. **Check status:**
   - View payout in dashboard
   - Or check via API: `GET /api/payouts/:payoutId`

6. **View transaction:**
   - Click explorer link to see transaction on Solana explorer

## 🚢 Deployment

### Vercel (API + Dashboard)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Supabase (Database)

1. Create new Supabase project
2. Run migration: `supabase/migrations/001_initial_schema.sql`
3. Get connection string and add to Vercel env vars

### Workers (BullMQ)

Deploy workers separately:

**Option 1: Vercel Background Functions**
- Workers run as serverless functions

**Option 2: Separate Server**
- Deploy to Railway, Render, or similar
- Run `npm run worker` and `npm run webhook-worker`

**Option 3: Upstash Redis + Workers**
- Use Upstash for Redis
- Deploy workers to Upstash Workers

### Redis

- **Local**: `redis://localhost:6379`
- **Production**: Upstash Redis, Redis Cloud, or similar

## 🔒 Security Notes

- **API Keys**: Store securely, rotate regularly
- **Private Keys**: Use dedicated wallet, never commit to git
- **Webhooks**: Verify signatures using `WEBHOOK_SECRET`
- **RLS**: Enable Row Level Security in Supabase for production

## 📝 Development

### Project Structure

```
/
├── app/              # Next.js app router
│   ├── api/         # API routes
│   ├── page.tsx     # Dashboard home
│   └── payouts/     # Payouts page
├── components/      # React components
│   └── ui/         # shadcn/ui components
├── lib/            # Utilities
│   ├── db.ts       # Supabase client
│   ├── queue.ts    # BullMQ setup
│   ├── auth.ts     # API key auth
│   └── blockchain.ts # Chain interactions
├── workers/        # BullMQ workers
├── types/          # TypeScript types
├── supabase/       # Database migrations
└── scripts/        # Seed scripts
```

### Adding a New Chain

1. Update `types/index.ts` - add chain to `Chain` type
2. Update `lib/blockchain.ts` - add RPC URL and token addresses
3. Update `workers/payout-worker.ts` - add transfer logic
4. Update database migration if needed

### Testing

```bash
# Run seed
npm run seed

# Test API
curl -X POST http://localhost:3000/api/pay \
  -H "X-API-Key: YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{"contractorId": "lena_123", "amountUsd": 100}'
```

## 🐛 Troubleshooting

**Workers not processing:**
- Check Redis connection
- Verify `REDIS_URL` is correct
- Check worker logs

**Payouts failing:**
- Verify `PRIVATE_KEY` is set
- Check wallet has sufficient balance for gas
- Verify contractor address is valid

**Webhooks not sending:**
- Check `webhook_url` is set in customers table
- Verify webhook worker is running
- Check webhook endpoint is accessible

## 📄 License

MIT

## 🤝 Contributing

This is a V1 MVP. Contributions welcome!

---

**Built with:** Next.js 15, Supabase, BullMQ, Alchemy, Solana Web3.js

