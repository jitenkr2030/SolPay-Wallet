import { PublicKey, Connection } from '@solana/web3.js';

// Network configurations
export const NETWORKS = {
  mainnet: {
    name: 'mainnet-beta',
    rpcUrl: 'https://api.mainnet-beta.solana.com',
    wsUrl: 'wss://api.mainnet-beta.solana.com',
  },
  devnet: {
    name: 'devnet',
    rpcUrl: 'https://api.devnet.solana.com',
    wsUrl: 'wss://api.devnet.solana.com',
  },
  testnet: {
    name: 'testnet',
    rpcUrl: 'https://api.testnet.solana.com',
    wsUrl: 'wss://api.testnet.solana.com',
  },
} as const;

// Common token mints
export const TOKEN_MINTS = {
  SOL: 'So11111111111111111111111111111111111111112',
  USDC: {
    mainnet: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    devnet: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  },
  USDT: {
    mainnet: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    devnet: 'EJwZgeZrdC8TXTQbQBoL6bfuAnFUUy1PVCMB4DYPzVaS',
  },
} as const;

// Program IDs
export const PROGRAM_IDS = {
  TOKEN_PROGRAM: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
  ASSOCIATED_TOKEN_PROGRAM: new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'),
  SYSTEM_PROGRAM: new PublicKey('11111111111111111111111111111111'),
  MEMO_PROGRAM: new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr'),
} as const;

// Jupiter API
export const JUPITER_API = {
  BASE_URL: 'https://quote-api.jup.ag/v6',
  ENDPOINTS: {
    QUOTE: '/quote',
    SWAP: '/swap',
    TOKENS: '/tokens',
  },
} as const;

// Solana Pay
export const SOLANA_PAY = {
  PROTOCOL: 'solana:',
  URL_FIELDS: ['amount', 'spl-token', 'reference', 'label', 'message', 'memo'],
} as const;

// Transaction defaults
export const TX_DEFAULTS = {
  COMMITMENT: 'confirmed' as const,
  MAX_RETRIES: 3,
  CONFIRMATION_TIMEOUT: 60000, // 60 seconds
  PREFLIGHT_COMMITMENT: 'processed' as const,
} as const;

// Fee defaults (in basis points)
export const FEE_DEFAULTS = {
  SWAP_FEE_BPS: 50, // 0.5%
  PAYMENT_FEE_BPS: 100, // 1%
  MIN_FEE_LAMPORTS: 5000,
  MAX_FEE_LAMPORTS: 1000000000,
} as const;

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

// KYC levels
export const KYC_LEVELS = {
  NONE: 'none',
  BASIC: 'basic',
  PREMIUM: 'premium',
} as const;

// Invoice expiration (in seconds)
export const INVOICE_EXPIRATION = {
  DEFAULT: 3600, // 1 hour
  MIN: 300, // 5 minutes
  MAX: 86400, // 24 hours
} as const;
