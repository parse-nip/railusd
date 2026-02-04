import { supabase } from '../lib/db'
import { v4 as uuidv4 } from 'uuid'
import { ethers } from 'ethers'

// Generate a random API key
function generateApiKey(): string {
  return `rail_${Buffer.from(uuidv4()).toString('base64').slice(0, 32)}`
}

// Generate a deposit address (for demo)
function generateDepositAddress(): string {
  const wallet = ethers.Wallet.createRandom()
  return wallet.address
}

async function seed() {
  console.log('Seeding database...')

  try {
    // Create test customer
    const apiKey = generateApiKey()
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .insert({
        name: 'Demo Customer',
        api_key: apiKey,
        webhook_url: null, // Set this to your webhook URL for testing
      })
      .select()
      .single()

    if (customerError) {
      // Customer might already exist
      console.log('Customer might already exist, continuing...')
      const { data: existingCustomer } = await supabase
        .from('customers')
        .select('*')
        .eq('name', 'Demo Customer')
        .single()

      if (!existingCustomer) {
        throw customerError
      }

      console.log('Using existing customer:', existingCustomer.id)
      const customerId = existingCustomer.id

      // Create wallet if it doesn't exist
      const { data: existingWallet } = await supabase
        .from('wallets')
        .select('*')
        .eq('customer_id', customerId)
        .single()

      if (!existingWallet) {
        const depositAddress = generateDepositAddress()
        const { data: wallet } = await supabase
          .from('wallets')
          .insert({
            customer_id: customerId,
            balance_usd: '0',
            deposit_address: depositAddress,
            deposit_chain: 'base',
          })
          .select()
          .single()

        console.log('Created wallet:', wallet?.id)
        console.log('Deposit address:', depositAddress)
      }

      // Create test contractor "Lena"
      const { data: existingContractor } = await supabase
        .from('contractors')
        .select('*')
        .eq('customer_id', customerId)
        .eq('contractor_id', 'lena_123')
        .single()

      if (!existingContractor) {
        // Solana testnet address for demo
        const solanaAddress = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM'
        
        const { data: contractor } = await supabase
          .from('contractors')
          .insert({
            customer_id: customerId,
            contractor_id: 'lena_123',
            address: solanaAddress,
            chain: 'solana',
          })
          .select()
          .single()

        console.log('Created contractor:', contractor?.id)
        console.log('Lena address:', solanaAddress)
      }

      console.log('\n✅ Seed completed!')
      console.log('\nAPI Key:', apiKey)
      console.log('Save this API key to use in your requests')
      return
    }

    if (!customer) {
      throw new Error('Failed to create customer')
    }

    console.log('Created customer:', customer.id)

    // Create wallet
    const depositAddress = generateDepositAddress()
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .insert({
        customer_id: customer.id,
        balance_usd: '0',
        deposit_address: depositAddress,
        deposit_chain: 'base',
      })
      .select()
      .single()

    if (walletError || !wallet) {
      throw walletError
    }

    console.log('Created wallet:', wallet.id)
    console.log('Deposit address:', depositAddress)

    // Create test contractor "Lena"
    // Solana testnet address for demo
    const solanaAddress = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM'
    
    const { data: contractor, error: contractorError } = await supabase
      .from('contractors')
      .insert({
        customer_id: customer.id,
        contractor_id: 'lena_123',
        address: solanaAddress,
        chain: 'solana',
      })
      .select()
      .single()

    if (contractorError || !contractor) {
      throw contractorError
    }

    console.log('Created contractor:', contractor.id)
    console.log('Lena address:', solanaAddress)

    console.log('\n✅ Seed completed!')
    console.log('\nAPI Key:', apiKey)
    console.log('Save this API key to use in your requests')
  } catch (error) {
    console.error('Error seeding database:', error)
    process.exit(1)
  }
}

seed()

