// API Types for the SolPay Wallet Frontend

// User types
export interface User {
  id: string;
  publicKey: string;
  email?: string;
  phone?: string;
  displayName?: string;
  avatar?: string;
  kycStatus: 'none' | 'pending' | 'approved' | 'rejected';
  twoFactorEnabled: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

// Wallet types
export interface Wallet {
  id: string;
  userId: string;
  publicKey: string;
  label?: string;
  type: 'custodial' | 'non-custodial';
  isDefault: boolean;
  balance: string;
  createdAt: string;
}

export interface TokenAccount {
  mint: string;
  symbol: string;
  name: string;
  balance: string;
  decimals: number;
  uiAmount: number;
  logoURI?: string;
  usdValue?: number;
}

export interface WalletBalance {
  solBalance: number;
  tokens: TokenAccount[];
  totalUsdValue: number;
}

// Transaction types
export interface Transaction {
  id: string;
  walletId: string;
  signature: string;
  type: 'send' | 'receive' | 'swap' | 'invoice' | 'other';
  status: 'pending' | 'confirmed' | 'failed';
  amount: string;
  fee: string;
  fromAddress: string;
  toAddress: string;
  mint?: string;
  tokenSymbol?: string;
  memo?: string;
  blockTime?: number;
  slot?: number;
  createdAt: string;
  confirmedAt?: string;
}

export interface TransactionFilters {
  type?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

// Invoice types
export interface Invoice {
  id: string;
  merchantId: string;
  reference: string;
  amount: string;
  currency: string;
  mint?: string;
  label?: string;
  message?: string;
  memo?: string;
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  payerAddress?: string;
  transactionSignature?: string;
  expiresAt?: string;
  paidAt?: string;
  createdAt: string;
  solanaPayUrl?: string;
  qrCode?: string;
}

export interface CreateInvoiceDto {
  amount: string;
  currency?: string;
  mint?: string;
  label?: string;
  message?: string;
  memo?: string;
  expirationMinutes?: number;
}

// Swap types
export interface SwapQuote {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  priceImpactPct: number;
  routePlan: RoutePlan[];
}

export interface RoutePlan {
  swapInfo: {
    ammKey: string;
    label: string;
    inputMint: string;
    outputMint: string;
    inAmount: string;
    outAmount: string;
    feeAmount: string;
    feeMint: string;
  };
  percent: number;
}

export interface Token {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  tags?: string[];
}

export interface SwapParams {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
  swapMode?: 'ExactIn' | 'ExactOut';
}

// Auth types
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface LoginDto {
  publicKey: string;
  signature: string;
  message: string;
}

// API Response types
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
}

// Dashboard types
export interface DashboardStats {
  totalBalance: number;
  totalTransactions: number;
  pendingTransactions: number;
  recentActivity: Transaction[];
}

// Transfer types
export interface TransferDto {
  toAddress: string;
  amount: string;
  mint?: string;
  memo?: string;
}

// Notification types
export interface Notification {
  id: string;
  type: 'transaction' | 'security' | 'info';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}
