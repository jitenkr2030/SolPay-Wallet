// Core Types for Merchant Dashboard

export interface Merchant {
  id: string;
  businessName: string;
  email: string;
  walletAddress: string;
  createdAt: string;
  updatedAt: string;
  status: 'active' | 'suspended' | 'pending';
  kycStatus: 'verified' | 'pending' | 'rejected';
  apiKeyId?: string;
}

export interface Invoice {
  id: string;
  merchantId: string;
  amount: number;
  currency: string;
  description: string;
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  paymentAddress: string;
  qrCode?: string;
  expiresAt: string;
  paidAt?: string;
  transactionSignature?: string;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, any>;
}

export interface Transaction {
  id: string;
  merchantId: string;
  invoiceId?: string;
  signature: string;
  amount: number;
  currency: string;
  type: 'payment' | 'refund' | 'withdrawal';
  status: 'pending' | 'confirmed' | 'failed';
  fromAddress: string;
  toAddress: string;
  blockTime?: number;
  fee?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKey {
  id: string;
  merchantId: string;
  name: string;
  key: string;
  permissions: string[];
  lastUsedAt?: string;
  expiresAt?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Webhook {
  id: string;
  merchantId: string;
  url: string;
  events: string[];
  secret: string;
  isActive: boolean;
  lastTriggeredAt?: string;
  failureCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalRevenue: number;
  totalTransactions: number;
  pendingInvoices: number;
  todayRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  averageTransactionValue: number;
  successRate: number;
  revenueChart: ChartDataPoint[];
  transactionChart: ChartDataPoint[];
}

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateInvoiceRequest {
  amount: number;
  currency?: string;
  description: string;
  expiresIn?: number; // minutes
  metadata?: Record<string, any>;
}

export interface CreateWebhookRequest {
  url: string;
  events: string[];
}

export interface UpdateMerchantRequest {
  businessName?: string;
  email?: string;
}

export interface AuthResponse {
  token: string;
  merchant: Merchant;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  businessName: string;
  email: string;
  password: string;
  walletAddress: string;
}

export type InvoiceStatus = Invoice['status'];
export type TransactionStatus = Transaction['status'];
export type MerchantStatus = Merchant['status'];
