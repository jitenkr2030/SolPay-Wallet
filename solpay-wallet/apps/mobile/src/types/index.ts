// Types for the SolPay Mobile App

export interface Wallet {
  publicKey: string;
  label: string;
  balance: number;
  isDefault: boolean;
}

export interface TokenAccount {
  mint: string;
  symbol: string;
  name: string;
  balance: number;
  decimals: number;
  logoUri?: string;
  usdValue?: number;
}

export interface Transaction {
  signature: string;
  type: 'send' | 'receive' | 'swap' | 'other';
  status: 'confirmed' | 'pending' | 'failed';
  amount: number;
  fee?: number;
  from: string;
  to: string;
  tokenSymbol?: string;
  timestamp: number;
  memo?: string;
}

export interface SolanaPayRequest {
  recipient: string;
  amount?: number;
  splToken?: string;
  reference?: string[];
  label?: string;
  message?: string;
  memo?: string;
}

export type RootStackParamList = {
  MainTabs: undefined;
  Send: { recipient?: string; amount?: string };
  Receive: undefined;
  ScanPay: undefined;
  TransactionDetail: { signature: string };
  Settings: undefined;
  ImportWallet: undefined;
  CreateWallet: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Transactions: undefined;
  Scan: undefined;
  Profile: undefined;
};
