import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Wallet, TokenAccount, Transaction } from '../types';

interface WalletState {
  // Wallet data
  wallets: Wallet[];
  activeWallet: Wallet | null;
  tokens: TokenAccount[];
  transactions: Transaction[];
  
  // Loading states
  isLoading: boolean;
  isRefreshing: boolean;
  
  // Network
  network: 'mainnet-beta' | 'devnet' | 'testnet';
  
  // Actions
  setWallets: (wallets: Wallet[]) => void;
  setActiveWallet: (wallet: Wallet | null) => void;
  setTokens: (tokens: TokenAccount[]) => void;
  setTransactions: (transactions: Transaction[]) => void;
  addTransaction: (transaction: Transaction) => void;
  setLoading: (loading: boolean) => void;
  setRefreshing: (refreshing: boolean) => void;
  setNetwork: (network: 'mainnet-beta' | 'devnet' | 'testnet') => void;
  updateBalance: (publicKey: string, balance: number) => void;
  
  // Persistence
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;
}

export const useWalletStore = create<WalletState>((set, get) => ({
  wallets: [],
  activeWallet: null,
  tokens: [],
  transactions: [],
  isLoading: false,
  isRefreshing: false,
  network: 'devnet',
  
  setWallets: (wallets) => {
    set({ wallets });
    get().saveToStorage();
  },
  
  setActiveWallet: (activeWallet) => {
    set({ activeWallet });
    get().saveToStorage();
  },
  
  setTokens: (tokens) => set({ tokens }),
  
  setTransactions: (transactions) => set({ transactions }),
  
  addTransaction: (transaction) => 
    set((state) => ({ 
      transactions: [transaction, ...state.transactions] 
    })),
  
  setLoading: (isLoading) => set({ isLoading }),
  
  setRefreshing: (isRefreshing) => set({ isRefreshing }),
  
  setNetwork: (network) => {
    set({ network });
    get().saveToStorage();
  },
  
  updateBalance: (publicKey, balance) => 
    set((state) => ({
      wallets: state.wallets.map((w) =>
        w.publicKey === publicKey ? { ...w, balance } : w
      ),
      activeWallet: state.activeWallet?.publicKey === publicKey
        ? { ...state.activeWallet, balance }
        : state.activeWallet,
    })),
  
  loadFromStorage: async () => {
    try {
      const [walletsJson, activeWalletKey, network] = await Promise.all([
        AsyncStorage.getItem('wallets'),
        AsyncStorage.getItem('activeWalletKey'),
        AsyncStorage.getItem('network'),
      ]);
      
      const wallets: Wallet[] = walletsJson ? JSON.parse(walletsJson) : [];
      const activeWallet = wallets.find((w) => w.publicKey === activeWalletKey) || null;
      
      set({
        wallets,
        activeWallet,
        network: (network as any) || 'devnet',
      });
    } catch (error) {
      console.error('Failed to load from storage:', error);
    }
  },
  
  saveToStorage: async () => {
    try {
      const { wallets, activeWallet, network } = get();
      await Promise.all([
        AsyncStorage.setItem('wallets', JSON.stringify(wallets)),
        AsyncStorage.setItem('activeWalletKey', activeWallet?.publicKey || ''),
        AsyncStorage.setItem('network', network),
      ]);
    } catch (error) {
      console.error('Failed to save to storage:', error);
    }
  },
}));

// Secure storage for private keys
export const secureStorage = {
  async savePrivateKey(publicKey: string, privateKey: string): Promise<void> {
    await SecureStore.setItemAsync(`pk_${publicKey}`, privateKey);
  },
  
  async getPrivateKey(publicKey: string): Promise<string | null> {
    return SecureStore.getItemAsync(`pk_${publicKey}`);
  },
  
  async deletePrivateKey(publicKey: string): Promise<void> {
    await SecureStore.deleteItemAsync(`pk_${publicKey}`);
  },
};
