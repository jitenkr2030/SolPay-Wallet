import axios from 'axios';
import type {
  User,
  Merchant,
  Transaction,
  PlatformStats,
  RevenueAnalytics,
  AuditLog,
  SystemSettings,
  PaginatedResponse,
} from './types';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('admin_token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const adminAuth = {
  login: (email: string, password: string) =>
    api.post('/api/admin/auth/login', { email, password }),
  logout: () => api.post('/api/admin/auth/logout'),
  me: () => api.get('/api/admin/auth/me'),
};

// Users
export const usersApi = {
  list: (params?: { page?: number; limit?: number; status?: string; role?: string }) =>
    api.get<PaginatedResponse<User>>('/api/admin/users', { params }),
  get: (id: string) => api.get<User>(`/api/admin/users/${id}`),
  update: (id: string, data: Partial<User>) =>
    api.patch<User>(`/api/admin/users/${id}`, data),
  suspend: (id: string, reason: string) =>
    api.post(`/api/admin/users/${id}/suspend`, { reason }),
  activate: (id: string) => api.post(`/api/admin/users/${id}/activate`),
  delete: (id: string) => api.delete(`/api/admin/users/${id}`),
  verifyKyc: (id: string) => api.post(`/api/admin/users/${id}/verify-kyc`),
  rejectKyc: (id: string, reason: string) =>
    api.post(`/api/admin/users/${id}/reject-kyc`, { reason }),
};

// Merchants
export const merchantsApi = {
  list: (params?: { page?: number; limit?: number; status?: string }) =>
    api.get<PaginatedResponse<Merchant>>('/api/admin/merchants', { params }),
  get: (id: string) => api.get<Merchant>(`/api/admin/merchants/${id}`),
  approve: (id: string) => api.post(`/api/admin/merchants/${id}/approve`),
  reject: (id: string, reason: string) =>
    api.post(`/api/admin/merchants/${id}/reject`, { reason }),
  suspend: (id: string, reason: string) =>
    api.post(`/api/admin/merchants/${id}/suspend`, { reason }),
};

// Transactions
export const transactionsApi = {
  list: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    startDate?: string;
    endDate?: string;
  }) => api.get<PaginatedResponse<Transaction>>('/api/admin/transactions', { params }),
  get: (id: string) => api.get<Transaction>(`/api/admin/transactions/${id}`),
  flag: (id: string, reason: string) =>
    api.post(`/api/admin/transactions/${id}/flag`, { reason }),
};

// Analytics
export const analyticsApi = {
  stats: () => api.get<PlatformStats>('/api/admin/analytics/stats'),
  revenue: (period: 'daily' | 'weekly' | 'monthly') =>
    api.get<RevenueAnalytics>('/api/admin/analytics/revenue', { params: { period } }),
  userGrowth: () => api.get('/api/admin/analytics/user-growth'),
  transactionVolume: () => api.get('/api/admin/analytics/transaction-volume'),
};

// Audit Logs
export const auditApi = {
  list: (params?: { page?: number; limit?: number; adminId?: string; action?: string }) =>
    api.get<PaginatedResponse<AuditLog>>('/api/admin/audit-logs', { params }),
};

// System Settings
export const settingsApi = {
  get: () => api.get<SystemSettings>('/api/admin/settings'),
  update: (data: Partial<SystemSettings>) =>
    api.patch<SystemSettings>('/api/admin/settings', data),
  toggleMaintenance: (enabled: boolean) =>
    api.post('/api/admin/settings/maintenance', { enabled }),
};

export default api;
