// User types
export interface User {
  id: string;
  walletType: 'custodial' | 'non-custodial';
  pubkey: string;
  email?: string;
  phone?: string;
  kycStatus: KycStatus;
  createdAt: Date;
}

export type KycStatus = 'none' | 'pending' | 'basic' | 'premium' | 'rejected';

// Wallet types
export interface Wallet {
  id: string;
  userId: string;
  metadata?: Record<string, unknown>;
}

// Token Account types
export interface TokenAccount {
  id: string;
  userId: string;
  mint: string;
  ataAddress: string;
  balanceCache: string;
  lastUpdated: Date;
}

// Transaction types
export type TransactionType = 'send' | 'receive' | 'swap' | 'pay';
export type TransactionStatus = 'pending' | 'confirmed' | 'failed';

export interface Transaction {
  id: string;
  userId: string;
  txSignature: string;
  type: TransactionType;
  amount: string;
  mint: string;
  status: TransactionStatus;
  createdAt: Date;
}

// Merchant types
export interface Merchant {
  id: string;
  name: string;
  pubkey: string;
  webhookUrl?: string;
  feeRate: number;
  kycLevel: KycStatus;
  createdAt: Date;
}

// Invoice types
export type InvoiceStatus = 'pending' | 'paid' | 'expired' | 'refunded';

export interface Invoice {
  id: string;
  merchantId: string;
  invoiceId: string;
  amount: string;
  mint: string;
  status: InvoiceStatus;
  reference: string;
  memo?: string;
  label?: string;
  createdAt: Date;
  paidAt?: Date;
  txSignature?: string;
  expiresAt?: Date;
}

// Swap types
export type SwapStatus = 'pending' | 'completed' | 'failed';

export interface Swap {
  id: string;
  userId: string;
  routeJson: string;
  inputMint: string;
  outputMint: string;
  inputAmount: string;
  outputAmount: string;
  txSignature?: string;
  status: SwapStatus;
  createdAt: Date;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Solana Pay types
export interface SolanaPayRequest {
  recipient: string;
  amount?: string;
  splToken?: string;
  reference?: string[];
  label?: string;
  message?: string;
  memo?: string;
}

// Jupiter Quote types
export interface JupiterQuoteRequest {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
}

export interface JupiterQuoteResponse {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  priceImpactPct: string;
  routePlan: unknown[];
}

// Token info
export interface TokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
}

// Balance info
export interface BalanceInfo {
  mint: string;
  balance: string;
  uiAmount: number;
  tokenInfo?: TokenInfo;
}

// Fee configuration
export interface FeeConfig {
  swapFeeBps: number;
  paymentFeeBps: number;
  minFee: string;
  maxFee: string;
}
