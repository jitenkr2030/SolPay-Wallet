import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  User,
  Wallet,
  WalletBalance,
  Transaction,
  TransactionFilters,
  Invoice,
  CreateInvoiceDto,
  SwapQuote,
  SwapParams,
  Token,
  AuthResponse,
  LoginDto,
  PaginatedResponse,
  TransferDto,
  DashboardStats,
} from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

class ApiClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor for auth
    this.client.interceptors.request.use((config) => {
      if (this.accessToken) {
        config.headers.Authorization = `Bearer ${this.accessToken}`;
      }
      return config;
    });

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Try to refresh token
          const refreshToken = localStorage.getItem('refreshToken');
          if (refreshToken) {
            try {
              const response = await this.refreshToken(refreshToken);
              this.setAccessToken(response.accessToken);
              localStorage.setItem('refreshToken', response.refreshToken);
              
              // Retry the original request
              if (error.config) {
                error.config.headers.Authorization = `Bearer ${response.accessToken}`;
                return this.client.request(error.config);
              }
            } catch {
              this.logout();
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  setAccessToken(token: string | null) {
    this.accessToken = token;
    if (token) {
      localStorage.setItem('accessToken', token);
    } else {
      localStorage.removeItem('accessToken');
    }
  }

  getAccessToken(): string | null {
    if (!this.accessToken) {
      this.accessToken = localStorage.getItem('accessToken');
    }
    return this.accessToken;
  }

  logout() {
    this.accessToken = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  // Auth endpoints
  async getNonce(publicKey: string): Promise<{ nonce: string; message: string }> {
    const { data } = await this.client.get(`/auth/nonce/${publicKey}`);
    return data;
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const { data } = await this.client.post<AuthResponse>('/auth/login', dto);
    this.setAccessToken(data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    return data;
  }

  async refreshToken(token: string): Promise<AuthResponse> {
    const { data } = await this.client.post<AuthResponse>('/auth/refresh', {
      refreshToken: token,
    });
    return data;
  }

  // User endpoints
  async getCurrentUser(): Promise<User> {
    const { data } = await this.client.get<User>('/users/me');
    return data;
  }

  async updateUser(updates: Partial<User>): Promise<User> {
    const { data } = await this.client.patch<User>('/users/me', updates);
    return data;
  }

  // Wallet endpoints
  async getWallets(): Promise<Wallet[]> {
    const { data } = await this.client.get<Wallet[]>('/wallets');
    return data;
  }

  async getWallet(walletId: string): Promise<Wallet> {
    const { data } = await this.client.get<Wallet>(`/wallets/${walletId}`);
    return data;
  }

  async getWalletBalance(walletId: string): Promise<WalletBalance> {
    const { data } = await this.client.get<WalletBalance>(`/wallets/${walletId}/balance`);
    return data;
  }

  async syncWalletBalance(walletId: string): Promise<WalletBalance> {
    const { data } = await this.client.post<WalletBalance>(`/wallets/${walletId}/sync`);
    return data;
  }

  async transfer(walletId: string, dto: TransferDto): Promise<{ signature: string }> {
    const { data } = await this.client.post<{ signature: string }>(
      `/wallets/${walletId}/transfer`,
      dto
    );
    return data;
  }

  async getTransactionHistory(
    walletId: string,
    filters?: TransactionFilters
  ): Promise<PaginatedResponse<Transaction>> {
    const { data } = await this.client.get<PaginatedResponse<Transaction>>(
      `/wallets/${walletId}/transactions`,
      { params: filters }
    );
    return data;
  }

  // Transaction endpoints
  async getTransaction(transactionId: string): Promise<Transaction> {
    const { data } = await this.client.get<Transaction>(`/transactions/${transactionId}`);
    return data;
  }

  async getTransactionBySignature(signature: string): Promise<Transaction> {
    const { data } = await this.client.get<Transaction>(`/transactions/signature/${signature}`);
    return data;
  }

  // Invoice endpoints
  async createInvoice(dto: CreateInvoiceDto): Promise<Invoice> {
    const { data } = await this.client.post<Invoice>('/invoices', dto);
    return data;
  }

  async getInvoice(invoiceId: string): Promise<Invoice> {
    const { data } = await this.client.get<Invoice>(`/invoices/${invoiceId}`);
    return data;
  }

  async getInvoices(filters?: { status?: string; page?: number; limit?: number }): Promise<PaginatedResponse<Invoice>> {
    const { data } = await this.client.get<PaginatedResponse<Invoice>>('/invoices', {
      params: filters,
    });
    return data;
  }

  async cancelInvoice(invoiceId: string): Promise<Invoice> {
    const { data } = await this.client.post<Invoice>(`/invoices/${invoiceId}/cancel`);
    return data;
  }

  // Swap endpoints
  async getSwapQuote(params: SwapParams): Promise<SwapQuote> {
    const { data } = await this.client.get<SwapQuote>('/swaps/quote', { params });
    return data;
  }

  async executeSwap(quoteResponse: SwapQuote, userPublicKey: string): Promise<{ signature: string }> {
    const { data } = await this.client.post<{ signature: string }>('/swaps/execute', {
      quoteResponse,
      userPublicKey,
    });
    return data;
  }

  async getSwapTokens(): Promise<Token[]> {
    const { data } = await this.client.get<Token[]>('/swaps/tokens');
    return data;
  }

  async searchTokens(query: string): Promise<Token[]> {
    const { data } = await this.client.get<Token[]>('/swaps/tokens/search', {
      params: { query },
    });
    return data;
  }

  // Dashboard endpoints
  async getDashboardStats(): Promise<DashboardStats> {
    const { data } = await this.client.get<DashboardStats>('/dashboard/stats');
    return data;
  }
}

export const apiClient = new ApiClient();
export default apiClient;
