import { supabase } from './db'
import type { Customer } from '@/types'

export async function authenticateApiKey(apiKey: string): Promise<Customer | null> {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('api_key', apiKey)
    .single()

  if (error || !data) {
    return null
  }

  return data as Customer
}

export function getApiKeyFromRequest(request: Request): string | null {
  const apiKey = request.headers.get('X-API-Key') || request.headers.get('Authorization')?.replace('Bearer ', '')
  return apiKey || null
}

