import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  getAccount,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import { PROGRAM_IDS, TX_DEFAULTS } from '../constants';

/**
 * Get or create an Associated Token Account
 */
export async function getOrCreateATA(
  connection: Connection,
  payer: PublicKey,
  mint: PublicKey,
  owner: PublicKey
): Promise<{ address: PublicKey; instruction?: TransactionInstruction }> {
  const ata = await getAssociatedTokenAddress(mint, owner);

  try {
    await getAccount(connection, ata);
    return { address: ata };
  } catch {
    // Account doesn't exist, create instruction
    const instruction = createAssociatedTokenAccountInstruction(
      payer,
      ata,
      owner,
      mint
    );
    return { address: ata, instruction };
  }
}

/**
 * Get SOL balance for a public key
 */
export async function getSolBalance(
  connection: Connection,
  pubkey: PublicKey
): Promise<number> {
  const balance = await connection.getBalance(pubkey);
  return balance / LAMPORTS_PER_SOL;
}

/**
 * Get token balance for an ATA
 */
export async function getTokenBalance(
  connection: Connection,
  ata: PublicKey
): Promise<{ amount: string; uiAmount: number; decimals: number }> {
  try {
    const account = await getAccount(connection, ata);
    const tokenAmount = await connection.getTokenAccountBalance(ata);
    
    return {
      amount: account.amount.toString(),
      uiAmount: tokenAmount.value.uiAmount || 0,
      decimals: tokenAmount.value.decimals,
    };
  } catch {
    return { amount: '0', uiAmount: 0, decimals: 0 };
  }
}

/**
 * Validate a Solana public key
 */
export function isValidPublicKey(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

/**
 * Convert lamports to SOL
 */
export function lamportsToSol(lamports: number | bigint): number {
  return Number(lamports) / LAMPORTS_PER_SOL;
}

/**
 * Convert SOL to lamports
 */
export function solToLamports(sol: number): number {
  return Math.floor(sol * LAMPORTS_PER_SOL);
}

/**
 * Convert token amount to UI amount
 */
export function toUiAmount(amount: string | number | bigint, decimals: number): number {
  return Number(amount) / Math.pow(10, decimals);
}

/**
 * Convert UI amount to token amount
 */
export function fromUiAmount(uiAmount: number, decimals: number): bigint {
  return BigInt(Math.floor(uiAmount * Math.pow(10, decimals)));
}

/**
 * Shorten a public key for display
 */
export function shortenAddress(address: string, chars = 4): string {
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

/**
 * Wait for transaction confirmation
 */
export async function confirmTransaction(
  connection: Connection,
  signature: string,
  timeout = TX_DEFAULTS.CONFIRMATION_TIMEOUT
): Promise<boolean> {
  const start = Date.now();
  
  while (Date.now() - start < timeout) {
    const status = await connection.getSignatureStatus(signature);
    
    if (status.value?.confirmationStatus === 'confirmed' || 
        status.value?.confirmationStatus === 'finalized') {
      return true;
    }
    
    if (status.value?.err) {
      throw new Error(`Transaction failed: ${JSON.stringify(status.value.err)}`);
    }
    
    await sleep(1000);
  }
  
  throw new Error('Transaction confirmation timeout');
}

/**
 * Sleep utility
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Get recent blockhash
 */
export async function getRecentBlockhash(connection: Connection): Promise<string> {
  const { blockhash } = await connection.getLatestBlockhash();
  return blockhash;
}

/**
 * Estimate transaction fee
 */
export async function estimateTransactionFee(
  connection: Connection,
  transaction: Transaction
): Promise<number> {
  const { blockhash } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  
  const fee = await transaction.getEstimatedFee(connection);
  return fee || 5000; // Default to 5000 lamports if estimation fails
}
