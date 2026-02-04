import { PayoutsTable } from '@/components/PayoutsTable'

export default function PayoutsPage() {
  return (
    <main className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Payouts</h1>
        <p className="text-gray-600">View your payout history</p>
      </div>

      <PayoutsTable />
    </main>
  )
}

