'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { PayoutStatusResponse } from '@/types'

export function PayoutsTable() {
  const [payouts, setPayouts] = useState<PayoutStatusResponse[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPayouts()
  }, [])

  const fetchPayouts = async () => {
    try {
      setLoading(true)
      // For demo, use a test API key - in production this would come from auth
      const apiKey = localStorage.getItem('api_key') || 'test_api_key_demo'
      
      const response = await fetch('/api/payouts', {
        headers: {
          'X-API-Key': apiKey,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch payouts')
      }

      const data = await response.json()
      setPayouts(data)
    } catch (err: any) {
      console.error('Error fetching payouts:', err)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'succeeded':
        return 'text-green-600'
      case 'failed':
        return 'text-red-600'
      case 'processing':
        return 'text-blue-600'
      default:
        return 'text-gray-600'
    }
  }

  const getExplorerUrl = (chain: string, txHash: string | null) => {
    if (!txHash) return null

    const baseUrls: Record<string, string> = {
      base: 'https://sepolia.basescan.org/tx/',
      arbitrum: 'https://sepolia.arbiscan.io/tx/',
      solana: 'https://explorer.solana.com/tx/',
    }

    return `${baseUrls[chain] || ''}${txHash}`
  }

  if (loading) {
    return <div>Loading payouts...</div>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payout History</CardTitle>
        <CardDescription>View all your payout transactions</CardDescription>
      </CardHeader>
      <CardContent>
        {payouts.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No payouts yet. Create your first payout to see it here.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payout ID</TableHead>
                <TableHead>Contractor</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Chain</TableHead>
                <TableHead>Transaction</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payouts.map((payout) => {
                const explorerUrl = getExplorerUrl(payout.destinationChain, payout.txHash)
                return (
                  <TableRow key={payout.payoutId}>
                    <TableCell className="font-mono text-sm">{payout.payoutId}</TableCell>
                    <TableCell>{payout.contractorId}</TableCell>
                    <TableCell>${parseFloat(payout.amountUsd).toFixed(2)}</TableCell>
                    <TableCell className={getStatusColor(payout.status)}>
                      {payout.status}
                    </TableCell>
                    <TableCell className="capitalize">{payout.destinationChain}</TableCell>
                    <TableCell>
                      {explorerUrl ? (
                        <a
                          href={explorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline text-sm"
                        >
                          View
                        </a>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(payout.createdAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

