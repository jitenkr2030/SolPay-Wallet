import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { useAuthStore } from '../lib/store';
import toast from 'react-hot-toast';
import type {
  DashboardStats,
  Invoice,
  Transaction,
  ApiKey,
  Webhook,
  CreateInvoiceRequest,
  CreateWebhookRequest,
  PaginationParams,
} from '../lib/types';

// Auth hook
export function useAuth() {
  const { merchant, isAuthenticated, isLoading, setMerchant, logout: storeLogout } = useAuthStore();

  const { refetch } = useQuery({
    queryKey: ['merchant'],
    queryFn: apiClient.getCurrentMerchant,
    enabled: !merchant && !!apiClient.getToken(),
    onSuccess: (data) => setMerchant(data),
    onError: () => setMerchant(null),
    retry: false,
  });

  const logout = async () => {
    await apiClient.logout();
    storeLogout();
  };

  return {
    merchant,
    isAuthenticated,
    isLoading,
    refetch,
    logout,
  };
}

// Dashboard stats hook
export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: apiClient.getDashboardStats,
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

// Invoices hook
export function useInvoices(params?: PaginationParams) {
  return useQuery({
    queryKey: ['invoices', params],
    queryFn: () => apiClient.getInvoices(params),
    keepPreviousData: true,
  });
}

// Single invoice hook
export function useInvoice(id: string) {
  return useQuery({
    queryKey: ['invoice', id],
    queryFn: () => apiClient.getInvoice(id),
    enabled: !!id,
    refetchInterval: 5000, // Refetch every 5 seconds to check payment status
  });
}

// Create invoice mutation
export function useCreateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateInvoiceRequest) => apiClient.createInvoice(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['invoices']);
      queryClient.invalidateQueries(['dashboard-stats']);
      toast.success('Invoice created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create invoice');
    },
  });
}

// Cancel invoice mutation
export function useCancelInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.cancelInvoice(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['invoices']);
      queryClient.invalidateQueries(['dashboard-stats']);
      toast.success('Invoice cancelled');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to cancel invoice');
    },
  });
}

// Transactions hook
export function useTransactions(params?: PaginationParams) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: () => apiClient.getTransactions(params),
    keepPreviousData: true,
  });
}

// API Keys hook
export function useApiKeys() {
  return useQuery({
    queryKey: ['api-keys'],
    queryFn: apiClient.getApiKeys,
  });
}

// Create API key mutation
export function useCreateApiKey() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ name, permissions }: { name: string; permissions: string[] }) =>
      apiClient.createApiKey(name, permissions),
    onSuccess: () => {
      queryClient.invalidateQueries(['api-keys']);
      toast.success('API key created successfully. Please save it securely.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create API key');
    },
  });
}

// Revoke API key mutation
export function useRevokeApiKey() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.revokeApiKey(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['api-keys']);
      toast.success('API key revoked');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to revoke API key');
    },
  });
}

// Webhooks hook
export function useWebhooks() {
  return useQuery({
    queryKey: ['webhooks'],
    queryFn: apiClient.getWebhooks,
  });
}

// Create webhook mutation
export function useCreateWebhook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateWebhookRequest) => apiClient.createWebhook(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['webhooks']);
      toast.success('Webhook created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create webhook');
    },
  });
}

// Update webhook mutation
export function useUpdateWebhook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateWebhookRequest> }) =>
      apiClient.updateWebhook(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['webhooks']);
      toast.success('Webhook updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update webhook');
    },
  });
}

// Delete webhook mutation
export function useDeleteWebhook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.deleteWebhook(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['webhooks']);
      toast.success('Webhook deleted');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete webhook');
    },
  });
}

// Toggle webhook mutation
export function useToggleWebhook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.toggleWebhook(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['webhooks']);
      toast.success('Webhook status updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to toggle webhook');
    },
  });
}
