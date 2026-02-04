'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import type { WalletResponse } from '@/types'

export function WalletsTable() {
  const [wallet, setWallet] = useState<WalletResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchWallet()
  }, [])

  const fetchWallet = async () => {
    try {
      setLoading(true)
      // For demo, use a test API key - in production this would come from auth
      const apiKey = localStorage.getItem('api_key') || 'test_api_key_demo'
      
      const response = await fetch('/api/wallet', {
        headers: {
          'X-API-Key': apiKey,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch wallet')
      }

      const data = await response.json()
      setWallet(data)
      setError(null)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  if (loading) {
    return <div>Loading wallet...</div>
  }

  if (error) {
    return <div className="text-red-500">Error: {error}</div>
  }

  if (!wallet) {
    return <div>No wallet found</div>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Wallet</CardTitle>
        <CardDescription>Deposit USDC to your address to fund payouts</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            <TableRow>
              <TableHead className="w-[200px]">Balance</TableHead>
              <TableCell className="font-mono">${parseFloat(wallet.balanceUsd).toFixed(2)}</TableCell>
            </TableRow>
            <TableRow>
              <TableHead>Deposit Address</TableHead>
              <TableCell>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm">{wallet.depositAddress}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(wallet.depositAddress)}
                  >
                    Copy
                  </Button>
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableHead>Chain</TableHead>
              <TableCell className="capitalize">{wallet.depositChain}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

