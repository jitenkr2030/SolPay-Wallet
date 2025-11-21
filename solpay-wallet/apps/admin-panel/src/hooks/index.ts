import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  adminAuth,
  usersApi,
  merchantsApi,
  transactionsApi,
  analyticsApi,
  auditApi,
  settingsApi,
} from '@/lib/api';
import { useAdminStore } from '@/lib/store';
import toast from 'react-hot-toast';

// Auth hooks
export function useAdmin() {
  const { setAdmin } = useAdminStore();
  
  return useQuery({
    queryKey: ['admin'],
    queryFn: async () => {
      const { data } = await adminAuth.me();
      setAdmin(data);
      return data;
    },
    retry: false,
  });
}

export function useLogin() {
  const { setAdmin } = useAdminStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const { data } = await adminAuth.login(email, password);
      localStorage.setItem('admin_token', data.token);
      return data.admin;
    },
    onSuccess: (admin) => {
      setAdmin(admin);
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Logged in successfully');
    },
    onError: () => {
      toast.error('Invalid credentials');
    },
  });
}

// Users hooks
export function useUsers(params?: { page?: number; limit?: number; status?: string; role?: string }) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: async () => {
      const { data } = await usersApi.list(params);
      return data;
    },
  });
}

export function useUser(id: string) {
  return useQuery({
    queryKey: ['user', id],
    queryFn: async () => {
      const { data } = await usersApi.get(id);
      return data;
    },
    enabled: !!id,
  });
}

export function useSuspendUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      await usersApi.suspend(id, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User suspended');
    },
    onError: () => {
      toast.error('Failed to suspend user');
    },
  });
}

export function useActivateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await usersApi.activate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User activated');
    },
  });
}

export function useVerifyKyc() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await usersApi.verifyKyc(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('KYC verified');
    },
  });
}

// Merchants hooks
export function useMerchants(params?: { page?: number; limit?: number; status?: string }) {
  return useQuery({
    queryKey: ['merchants', params],
    queryFn: async () => {
      const { data } = await merchantsApi.list(params);
      return data;
    },
  });
}

export function useMerchant(id: string) {
  return useQuery({
    queryKey: ['merchant', id],
    queryFn: async () => {
      const { data } = await merchantsApi.get(id);
      return data;
    },
    enabled: !!id,
  });
}

export function useApproveMerchant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await merchantsApi.approve(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchants'] });
      toast.success('Merchant approved');
    },
  });
}

export function useRejectMerchant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      await merchantsApi.reject(id, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['merchants'] });
      toast.success('Merchant rejected');
    },
  });
}

// Transactions hooks
export function useTransactions(params?: {
  page?: number;
  limit?: number;
  status?: string;
  startDate?: string;
  endDate?: string;
}) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: async () => {
      const { data } = await transactionsApi.list(params);
      return data;
    },
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: async () => {
      const { data } = await transactionsApi.get(id);
      return data;
    },
    enabled: !!id,
  });
}

// Analytics hooks
export function usePlatformStats() {
  return useQuery({
    queryKey: ['platform-stats'],
    queryFn: async () => {
      const { data } = await analyticsApi.stats();
      return data;
    },
    refetchInterval: 60000, // Refresh every minute
  });
}

export function useRevenueAnalytics(period: 'daily' | 'weekly' | 'monthly' = 'daily') {
  return useQuery({
    queryKey: ['revenue-analytics', period],
    queryFn: async () => {
      const { data } = await analyticsApi.revenue(period);
      return data;
    },
  });
}

// Audit logs hooks
export function useAuditLogs(params?: { page?: number; limit?: number; adminId?: string }) {
  return useQuery({
    queryKey: ['audit-logs', params],
    queryFn: async () => {
      const { data } = await auditApi.list(params);
      return data;
    },
  });
}

// Settings hooks
export function useSystemSettings() {
  return useQuery({
    queryKey: ['system-settings'],
    queryFn: async () => {
      const { data } = await settingsApi.get();
      return data;
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Record<string, any>) => {
      const { data } = await settingsApi.update(settings);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['system-settings'] });
      toast.success('Settings updated');
    },
    onError: () => {
      toast.error('Failed to update settings');
    },
  });
}

export function useToggleMaintenance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      await settingsApi.toggleMaintenance(enabled);
    },
    onSuccess: (_, enabled) => {
      queryClient.invalidateQueries({ queryKey: ['system-settings'] });
      toast.success(enabled ? 'Maintenance mode enabled' : 'Maintenance mode disabled');
    },
  });
}
