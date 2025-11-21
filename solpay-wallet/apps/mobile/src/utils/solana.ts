import 'react-native-get-random-values';
import { Buffer } from 'buffer';
global.Buffer = Buffer;

import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
  clusterApiUrl,
} from '@solana/web3.js';
import bs58 from 'bs58';
import { SolanaPayRequest, TokenAccount } from '../types';

// RPC endpoints
const ENDPOINTS = {
  'mainnet-beta': 'https://api.mainnet-beta.solana.com',
  devnet: 'https://api.devnet.solana.com',
  testnet: 'https://api.testnet.solana.com',
};

export function getConnection(network: 'mainnet-beta' | 'devnet' | 'testnet'): Connection {
  return new Connection(ENDPOINTS[network], 'confirmed');
}

// Wallet generation
export function generateWallet(): { publicKey: string; privateKey: string } {
  const keypair = Keypair.generate();
  return {
    publicKey: keypair.publicKey.toBase58(),
    privateKey: bs58.encode(keypair.secretKey),
  };
}

// Import wallet from private key
export function importWallet(privateKey: string): { publicKey: string; privateKey: string } {
  const secretKey = bs58.decode(privateKey);
  const keypair = Keypair.fromSecretKey(secretKey);
  return {
    publicKey: keypair.publicKey.toBase58(),
    privateKey,
  };
}

// Get SOL balance
export async function getBalance(
  connection: Connection,
  publicKey: string
): Promise<number> {
  const balance = await connection.getBalance(new PublicKey(publicKey));
  return balance / LAMPORTS_PER_SOL;
}

// Get token accounts
export async function getTokenAccounts(
  connection: Connection,
  publicKey: string
): Promise<TokenAccount[]> {
  const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
    new PublicKey(publicKey),
    { programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') }
  );

  return tokenAccounts.value.map((account) => {
    const data = account.account.data.parsed.info;
    return {
      mint: data.mint,
      balance: data.tokenAmount.uiAmount || 0,
      decimals: data.tokenAmount.decimals,
      symbol: '',
      name: '',
    };
  });
}

// Send SOL
export async function sendSol(
  connection: Connection,
  fromPrivateKey: string,
  toAddress: string,
  amount: number
): Promise<string> {
  const fromKeypair = Keypair.fromSecretKey(bs58.decode(fromPrivateKey));
  const toPublicKey = new PublicKey(toAddress);
  const lamports = Math.floor(amount * LAMPORTS_PER_SOL);

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: fromKeypair.publicKey,
      toPubkey: toPublicKey,
      lamports,
    })
  );

  const signature = await sendAndConfirmTransaction(connection, transaction, [
    fromKeypair,
  ]);

  return signature;
}

// Get recent transactions
export async function getRecentTransactions(
  connection: Connection,
  publicKey: string,
  limit: number = 20
) {
  const signatures = await connection.getSignaturesForAddress(
    new PublicKey(publicKey),
    { limit }
  );

  return signatures.map((sig) => ({
    signature: sig.signature,
    slot: sig.slot,
    timestamp: sig.blockTime ? sig.blockTime * 1000 : Date.now(),
    status: sig.err ? 'failed' : 'confirmed',
    memo: sig.memo,
  }));
}

// Parse Solana Pay URL
export function parseSolanaPayUrl(url: string): SolanaPayRequest | null {
  try {
    // Handle both solana: and https://solana.com/pay formats
    let cleanUrl = url;
    if (url.startsWith('https://')) {
      const urlObj = new URL(url);
      cleanUrl = urlObj.searchParams.get('url') || url;
    }

    if (!cleanUrl.startsWith('solana:')) {
      return null;
    }

    const [recipientPart, queryString] = cleanUrl.slice(7).split('?');
    const recipient = recipientPart;

    const request: SolanaPayRequest = { recipient };

    if (queryString) {
      const params = new URLSearchParams(queryString);
      
      if (params.has('amount')) {
        request.amount = parseFloat(params.get('amount')!);
      }
      if (params.has('spl-token')) {
        request.splToken = params.get('spl-token')!;
      }
      if (params.has('reference')) {
        request.reference = params.getAll('reference');
      }
      if (params.has('label')) {
        request.label = params.get('label')!;
      }
      if (params.has('message')) {
        request.message = params.get('message')!;
      }
      if (params.has('memo')) {
        request.memo = params.get('memo')!;
      }
    }

    return request;
  } catch (error) {
    console.error('Failed to parse Solana Pay URL:', error);
    return null;
  }
}

// Generate Solana Pay URL
export function generateSolanaPayUrl(request: SolanaPayRequest): string {
  let url = `solana:${request.recipient}`;
  const params = new URLSearchParams();

  if (request.amount) {
    params.append('amount', request.amount.toString());
  }
  if (request.splToken) {
    params.append('spl-token', request.splToken);
  }
  if (request.reference) {
    request.reference.forEach((ref) => params.append('reference', ref));
  }
  if (request.label) {
    params.append('label', request.label);
  }
  if (request.message) {
    params.append('message', request.message);
  }
  if (request.memo) {
    params.append('memo', request.memo);
  }

  const paramString = params.toString();
  if (paramString) {
    url += `?${paramString}`;
  }

  return url;
}

// Validate Solana address
export function isValidSolanaAddress(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

// Shorten address
export function shortenAddress(address: string, chars: number = 4): string {
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

// Format SOL amount
export function formatSol(amount: number, decimals: number = 4): string {
  return amount.toFixed(decimals);
}

// Get explorer URL
export function getExplorerUrl(
  signature: string,
  network: 'mainnet-beta' | 'devnet' | 'testnet' = 'devnet'
): string {
  return `https://explorer.solana.com/tx/${signature}?cluster=${network}`;
}
