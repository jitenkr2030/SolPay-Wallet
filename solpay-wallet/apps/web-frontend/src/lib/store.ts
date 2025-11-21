import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Wallet, WalletBalance, Token, Transaction } from './types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setAuthenticated: (value: boolean) => void;
  setLoading: (value: boolean) => void;
  logout: () => void;
}

interface WalletState {
  wallets: Wallet[];
  activeWallet: Wallet | null;
  balance: WalletBalance | null;
  tokens: Token[];
  isLoadingBalance: boolean;
  setWallets: (wallets: Wallet[]) => void;
  setActiveWallet: (wallet: Wallet | null) => void;
  setBalance: (balance: WalletBalance | null) => void;
  setTokens: (tokens: Token[]) => void;
  setLoadingBalance: (value: boolean) => void;
}

interface TransactionState {
  transactions: Transaction[];
  pendingTransactions: Transaction[];
  isLoading: boolean;
  setTransactions: (transactions: Transaction[]) => void;
  addTransaction: (transaction: Transaction) => void;
  updateTransaction: (id: string, updates: Partial<Transaction>) => void;
  setPendingTransactions: (transactions: Transaction[]) => void;
  setLoading: (value: boolean) => void;
}

interface UIState {
  isSendModalOpen: boolean;
  isReceiveModalOpen: boolean;
  isSwapModalOpen: boolean;
  isSettingsModalOpen: boolean;
  theme: 'light' | 'dark';
  setSendModalOpen: (value: boolean) => void;
  setReceiveModalOpen: (value: boolean) => void;
  setSwapModalOpen: (value: boolean) => void;
  setSettingsModalOpen: (value: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

// Auth store
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      setUser: (user) => set({ user }),
      setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
      setLoading: (isLoading) => set({ isLoading }),
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ isAuthenticated: state.isAuthenticated }),
    }
  )
);

// Wallet store
export const useWalletStore = create<WalletState>()((set) => ({
  wallets: [],
  activeWallet: null,
  balance: null,
  tokens: [],
  isLoadingBalance: false,
  setWallets: (wallets) => set({ wallets }),
  setActiveWallet: (activeWallet) => set({ activeWallet }),
  setBalance: (balance) => set({ balance }),
  setTokens: (tokens) => set({ tokens }),
  setLoadingBalance: (isLoadingBalance) => set({ isLoadingBalance }),
}));

// Transaction store
export const useTransactionStore = create<TransactionState>()((set) => ({
  transactions: [],
  pendingTransactions: [],
  isLoading: false,
  setTransactions: (transactions) => set({ transactions }),
  addTransaction: (transaction) =>
    set((state) => ({ transactions: [transaction, ...state.transactions] })),
  updateTransaction: (id, updates) =>
    set((state) => ({
      transactions: state.transactions.map((tx) =>
        tx.id === id ? { ...tx, ...updates } : tx
      ),
    })),
  setPendingTransactions: (pendingTransactions) => set({ pendingTransactions }),
  setLoading: (isLoading) => set({ isLoading }),
}));

// UI store
export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      isSendModalOpen: false,
      isReceiveModalOpen: false,
      isSwapModalOpen: false,
      isSettingsModalOpen: false,
      theme: 'light',
      setSendModalOpen: (isSendModalOpen) => set({ isSendModalOpen }),
      setReceiveModalOpen: (isReceiveModalOpen) => set({ isReceiveModalOpen }),
      setSwapModalOpen: (isSwapModalOpen) => set({ isSwapModalOpen }),
      setSettingsModalOpen: (isSettingsModalOpen) => set({ isSettingsModalOpen }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'ui-storage',
      partialize: (state) => ({ theme: state.theme }),
    }
  )
);
