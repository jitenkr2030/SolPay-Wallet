import { create } from 'zustand';
import { Merchant } from './types';

// Auth Store
interface AuthState {
  merchant: Merchant | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setMerchant: (merchant: Merchant | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  merchant: null,
  isAuthenticated: false,
  isLoading: true,
  setMerchant: (merchant) =>
    set({
      merchant,
      isAuthenticated: !!merchant,
      isLoading: false,
    }),
  setLoading: (loading) => set({ isLoading: loading }),
  logout: () =>
    set({
      merchant: null,
      isAuthenticated: false,
      isLoading: false,
    }),
}));

// UI Store
interface UIState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  theme: 'light',
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setTheme: (theme) => set({ theme }),
}));

// Modal Store
interface ModalState {
  createInvoiceOpen: boolean;
  createWebhookOpen: boolean;
  createApiKeyOpen: boolean;
  setCreateInvoiceOpen: (open: boolean) => void;
  setCreateWebhookOpen: (open: boolean) => void;
  setCreateApiKeyOpen: (open: boolean) => void;
}

export const useModalStore = create<ModalState>((set) => ({
  createInvoiceOpen: false,
  createWebhookOpen: false,
  createApiKeyOpen: false,
  setCreateInvoiceOpen: (open) => set({ createInvoiceOpen: open }),
  setCreateWebhookOpen: (open) => set({ createWebhookOpen: open }),
  setCreateApiKeyOpen: (open) => set({ createApiKeyOpen: open }),
}));
