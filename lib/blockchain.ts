import { Alchemy, Network } from 'alchemy-sdk'
import { Connection, Keypair, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js'
import { ethers } from 'ethers'
import type { Chain } from '@/types'

// Alchemy configuration
const alchemyConfig = {
  apiKey: process.env.ALCHEMY_API_KEY || '',
  network: Network.BASE_SEPOLIA, // Change to BASE_MAINNET for production
}

export const alchemy = new Alchemy(alchemyConfig)

// Solana connection
const solanaRpcUrl = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com'
export const solanaConnection = new Connection(solanaRpcUrl, 'confirmed')

// Get EVM provider
export function getEVMProvider(chain: Chain) {
  if (chain === 'base') {
    return new ethers.JsonRpcProvider('https://sepolia.base.org')
  } else if (chain === 'arbitrum') {
    return new ethers.JsonRpcProvider('https://sepolia-rollup.arbitrum.io/rpc')
  }
  throw new Error(`Unsupported EVM chain: ${chain}`)
}

// USDC token addresses (testnet)
const USDC_ADDRESSES: Record<string, Record<string, string>> = {
  base: {
    sepolia: '0x036CbD53842c5426634e7929541eC2318f3dCF7e', // Base Sepolia USDC
  },
  arbitrum: {
    sepolia: '0x75faf114eafb1BDbe2F0316DF893fd58Ce87AA75', // Arbitrum Sepolia USDC
  },
}

// USDC ABI (ERC20)
const ERC20_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
  'function decimals() view returns (uint8)',
]

// Transfer USDC on EVM chain
export async function transferUSDC(
  chain: Chain,
  to: string,
  amountUsd: number,
  privateKey: string
): Promise<string> {
  if (chain === 'solana') {
    throw new Error('Use transferUSDCOnSolana for Solana')
  }

  const provider = getEVMProvider(chain)
  const wallet = new ethers.Wallet(privateKey, provider)
  
  const network = 'sepolia' // Change to 'mainnet' for production
  const usdcAddress = USDC_ADDRESSES[chain]?.[network]
  
  if (!usdcAddress) {
    throw new Error(`USDC address not found for ${chain} ${network}`)
  }

  const usdcContract = new ethers.Contract(usdcAddress, ERC20_ABI, wallet)
  
  // USDC has 6 decimals
  const decimals = 6
  const amount = ethers.parseUnits(amountUsd.toString(), decimals)

  const tx = await usdcContract.transfer(to, amount)
  await tx.wait()

  return tx.hash
}

// Transfer USDC on Solana (simplified - in production use SPL token)
export async function transferUSDCOnSolana(
  to: string,
  amountUsd: number,
  privateKey: string
): Promise<string> {
  // For demo purposes, we'll do a simple SOL transfer
  // In production, you'd use SPL token transfers for USDC
  
  const fromKeypair = Keypair.fromSecretKey(
    Buffer.from(privateKey.replace('0x', ''), 'hex')
  )
  
  const toPublicKey = new PublicKey(to)
  
  // Convert USD to SOL (simplified - use actual USDC SPL token in production)
  // For demo: 1 USD ≈ 0.0001 SOL (adjust based on current rates)
  const solAmount = amountUsd * 0.0001 * LAMPORTS_PER_SOL

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: fromKeypair.publicKey,
      toPubkey: toPublicKey,
      lamports: Math.floor(solAmount),
    })
  )

  const signature = await solanaConnection.sendTransaction(transaction, [fromKeypair])
  await solanaConnection.confirmTransaction(signature, 'confirmed')

  return signature
}

// Get explorer URL for transaction
export function getExplorerUrl(chain: Chain, txHash: string): string {
  const baseUrls: Record<string, string> = {
    base: 'https://sepolia.basescan.org/tx/',
    arbitrum: 'https://sepolia.arbiscan.io/tx/',
    solana: 'https://explorer.solana.com/tx/',
  }

  return `${baseUrls[chain]}${txHash}`
}

// Generate deposit address (for demo, return a placeholder)
// In production, generate unique addresses per customer
export function generateDepositAddress(): string {
  // This would typically generate a new wallet address
  // For demo, return a placeholder
  return '0x' + '0'.repeat(40) // Placeholder - replace with actual address generation
}

