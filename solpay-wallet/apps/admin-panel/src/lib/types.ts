// User types
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'MERCHANT' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
  walletAddress?: string;
  createdAt: string;
  lastLoginAt?: string;
  kycStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  totalTransactions: number;
  totalVolume: number;
}

// Merchant types
export interface Merchant {
  id: string;
  userId: string;
  businessName: string;
  businessEmail: string;
  website?: string;
  walletAddress: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  kycDocuments: string[];
  totalRevenue: number;
  totalInvoices: number;
  createdAt: string;
  approvedAt?: string;
  user: User;
}

// Transaction types
export interface Transaction {
  id: string;
  signature: string;
  fromAddress: string;
  toAddress: string;
  amount: number;
  fee: number;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED';
  type: 'SEND' | 'RECEIVE' | 'INVOICE_PAYMENT';
  createdAt: string;
  confirmedAt?: string;
  userId?: string;
  invoiceId?: string;
}

// Platform statistics
export interface PlatformStats {
  totalUsers: number;
  totalMerchants: number;
  totalTransactions: number;
  totalVolume: number;
  activeUsers24h: number;
  newUsersToday: number;
  pendingKyc: number;
  pendingMerchants: number;
}

// Revenue analytics
export interface RevenueAnalytics {
  daily: { date: string; amount: number; count: number }[];
  weekly: { week: string; amount: number; count: number }[];
  monthly: { month: string; amount: number; count: number }[];
}

// Audit log
export interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  targetType: 'USER' | 'MERCHANT' | 'TRANSACTION' | 'SYSTEM';
  targetId: string;
  details: Record<string, any>;
  ipAddress: string;
  createdAt: string;
}

// System settings
export interface SystemSettings {
  maintenanceMode: boolean;
  maxTransactionAmount: number;
  minTransactionAmount: number;
  transactionFeePercent: number;
  kycRequired: boolean;
  webhookRetries: number;
  sessionTimeout: number;
}

// API response types
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}
