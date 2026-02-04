import { WalletsTable } from '@/components/WalletsTable'
import { PayButton } from '@/components/PayButton'

export default function Home() {
  return (
    <main className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">RailUSD</h1>
        <p className="text-gray-600">Plaid for stablecoins - Simple API for cross-chain payments</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <WalletsTable />
        <PayButton />
      </div>
    </main>
  )
}

