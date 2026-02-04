'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function PayButton() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ payoutId?: string; error?: string } | null>(null)

  const handlePay = async () => {
    try {
      setLoading(true)
      setResult(null)

      // For demo, use a test API key - in production this would come from auth
      const apiKey = localStorage.getItem('api_key') || 'test_api_key_demo'

      const response = await fetch('/api/pay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': apiKey,
        },
        body: JSON.stringify({
          contractorId: 'lena_123',
          amountUsd: 2000,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || 'Payment failed')
      }

      setResult({ payoutId: data.payoutId })
    } catch (error: any) {
      setResult({ error: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Test Payout</CardTitle>
        <CardDescription>Send a test payment to contractor "Lena"</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={handlePay} disabled={loading} className="w-full">
          {loading ? 'Processing...' : 'Pay $2000 to Lena'}
        </Button>

        {result?.payoutId && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm font-medium text-green-800">
              Payout initiated!
            </p>
            <p className="text-xs text-green-600 mt-1">
              Payout ID: {result.payoutId}
            </p>
          </div>
        )}

        {result?.error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm font-medium text-red-800">
              Error: {result.error}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

