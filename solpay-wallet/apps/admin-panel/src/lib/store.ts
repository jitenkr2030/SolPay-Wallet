import { create } from 'zustand';
import { User } from './types';

interface AdminState {
  admin: User | null;
  isAuthenticated: boolean;
  setAdmin: (admin: User | null) => void;
  logout: () => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  admin: null,
  isAuthenticated: false,
  setAdmin: (admin) => set({ admin, isAuthenticated: !!admin }),
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('admin_token');
    }
    set({ admin: null, isAuthenticated: false });
  },
}));

interface FilterState {
  users: {
    status: string;
    role: string;
    search: string;
  };
  merchants: {
    status: string;
    search: string;
  };
  transactions: {
    status: string;
    dateRange: [string, string] | null;
  };
  setUserFilters: (filters: Partial<FilterState['users']>) => void;
  setMerchantFilters: (filters: Partial<FilterState['merchants']>) => void;
  setTransactionFilters: (filters: Partial<FilterState['transactions']>) => void;
  resetFilters: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  users: { status: 'all', role: 'all', search: '' },
  merchants: { status: 'all', search: '' },
  transactions: { status: 'all', dateRange: null },
  setUserFilters: (filters) =>
    set((state) => ({ users: { ...state.users, ...filters } })),
  setMerchantFilters: (filters) =>
    set((state) => ({ merchants: { ...state.merchants, ...filters } })),
  setTransactionFilters: (filters) =>
    set((state) => ({ transactions: { ...state.transactions, ...filters } })),
  resetFilters: () =>
    set({
      users: { status: 'all', role: 'all', search: '' },
      merchants: { status: 'all', search: '' },
      transactions: { status: 'all', dateRange: null },
    }),
}));
