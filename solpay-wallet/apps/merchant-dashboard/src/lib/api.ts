import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  Merchant,
  Invoice,
  Transaction,
  ApiKey,
  Webhook,
  DashboardStats,
  PaginatedResponse,
  PaginationParams,
  CreateInvoiceRequest,
  CreateWebhookRequest,
  UpdateMerchantRequest,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          this.clearToken();
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Token management
  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('merchant_token');
  }

  setToken(token: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('merchant_token', token);
  }

  clearToken(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('merchant_token');
  }

  // Auth endpoints
  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await this.client.post<AuthResponse>('/auth/merchant/login', data);
    this.setToken(response.data.token);
    return response.data;
  }

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await this.client.post<AuthResponse>('/auth/merchant/register', data);
    this.setToken(response.data.token);
    return response.data;
  }

  async logout(): Promise<void> {
    this.clearToken();
  }

  async getCurrentMerchant(): Promise<Merchant> {
    const response = await this.client.get<Merchant>('/merchants/me');
    return response.data;
  }

  // Dashboard endpoints
  async getDashboardStats(): Promise<DashboardStats> {
    const response = await this.client.get<DashboardStats>('/merchants/dashboard/stats');
    return response.data;
  }

  // Invoice endpoints
  async getInvoices(params?: PaginationParams): Promise<PaginatedResponse<Invoice>> {
    const response = await this.client.get<PaginatedResponse<Invoice>>('/invoices', { params });
    return response.data;
  }

  async getInvoice(id: string): Promise<Invoice> {
    const response = await this.client.get<Invoice>(`/invoices/${id}`);
    return response.data;
  }

  async createInvoice(data: CreateInvoiceRequest): Promise<Invoice> {
    const response = await this.client.post<Invoice>('/invoices', data);
    return response.data;
  }

  async cancelInvoice(id: string): Promise<Invoice> {
    const response = await this.client.post<Invoice>(`/invoices/${id}/cancel`);
    return response.data;
  }

  // Transaction endpoints
  async getTransactions(params?: PaginationParams): Promise<PaginatedResponse<Transaction>> {
    const response = await this.client.get<PaginatedResponse<Transaction>>('/transactions', { params });
    return response.data;
  }

  async getTransaction(id: string): Promise<Transaction> {
    const response = await this.client.get<Transaction>(`/transactions/${id}`);
    return response.data;
  }

  // API Key endpoints
  async getApiKeys(): Promise<ApiKey[]> {
    const response = await this.client.get<ApiKey[]>('/merchants/api-keys');
    return response.data;
  }

  async createApiKey(name: string, permissions: string[]): Promise<ApiKey> {
    const response = await this.client.post<ApiKey>('/merchants/api-keys', {
      name,
      permissions,
    });
    return response.data;
  }

  async revokeApiKey(id: string): Promise<void> {
    await this.client.delete(`/merchants/api-keys/${id}`);
  }

  // Webhook endpoints
  async getWebhooks(): Promise<Webhook[]> {
    const response = await this.client.get<Webhook[]>('/merchants/webhooks');
    return response.data;
  }

  async createWebhook(data: CreateWebhookRequest): Promise<Webhook> {
    const response = await this.client.post<Webhook>('/merchants/webhooks', data);
    return response.data;
  }

  async updateWebhook(id: string, data: Partial<CreateWebhookRequest>): Promise<Webhook> {
    const response = await this.client.patch<Webhook>(`/merchants/webhooks/${id}`, data);
    return response.data;
  }

  async deleteWebhook(id: string): Promise<void> {
    await this.client.delete(`/merchants/webhooks/${id}`);
  }

  async toggleWebhook(id: string): Promise<Webhook> {
    const response = await this.client.post<Webhook>(`/merchants/webhooks/${id}/toggle`);
    return response.data;
  }

  // Merchant profile endpoints
  async updateMerchant(data: UpdateMerchantRequest): Promise<Merchant> {
    const response = await this.client.patch<Merchant>('/merchants/me', data);
    return response.data;
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
export default apiClient;
