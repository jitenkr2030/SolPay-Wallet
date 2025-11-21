import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import toast from 'react-hot-toast';
import apiClient from '@/lib/api';
import { useAuthStore, useWalletStore } from '@/lib/store';
import {
  TransferDto,
  CreateInvoiceDto,
  SwapParams,
  TransactionFilters,
} from '@/lib/types';

// Auth hooks
export function useAuth() {
  const { publicKey, signMessage, disconnect } = useWallet();
  const { setUser, setAuthenticated, setLoading, logout: storeLogout } = useAuthStore();
  const queryClient = useQueryClient();

  const login = async () => {
    if (!publicKey || !signMessage) {
      throw new Error('Wallet not connected');
    }

    setLoading(true);
    try {
      // Get nonce from server
      const { nonce, message } = await apiClient.getNonce(publicKey.toBase58());
      
      // Sign the message
      const encodedMessage = new TextEncoder().encode(message);
      const signature = await signMessage(encodedMessage);
      const signatureBase58 = bs58.encode(signature);

      // Login with signature
      const response = await apiClient.login({
        publicKey: publicKey.toBase58(),
        signature: signatureBase58,
        message,
      });

      setUser(response.user);
      setAuthenticated(true);
      
      // Invalidate queries to refetch with new auth
      queryClient.invalidateQueries();
      
      toast.success('Successfully signed in!');
      return response;
    } catch (error: any) {
      toast.error(error.message || 'Failed to sign in');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    apiClient.logout();
    storeLogout();
    disconnect();
    queryClient.clear();
    toast.success('Signed out');
  };

  return { login, logout };
}

// Balance hook
export function useBalance() {
  const { publicKey, connected } = useWallet();
  const { connection } = useConnection();
  const { setBalance, setLoadingBalance } = useWalletStore();

  return useQuery({
    queryKey: ['balance', publicKey?.toBase58()],
    queryFn: async () => {
      if (!publicKey) return null;
      
      setLoadingBalance(true);
      try {
        // Get SOL balance
        const lamports = await connection.getBalance(publicKey);
        const solBalance = lamports / LAMPORTS_PER_SOL;

        // Get token accounts
        const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
          publicKey,
          { programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') }
        );

        const tokens = tokenAccounts.value.map((account) => {
          const data = account.account.data.parsed.info;
          return {
            mint: data.mint,
            balance: data.tokenAmount.amount,
            decimals: data.tokenAmount.decimals,
            uiAmount: data.tokenAmount.uiAmount,
            symbol: '',
            name: '',
          };
        });

        const balance = {
          solBalance,
          tokens,
          totalUsdValue: 0, // Would need price API
        };

        setBalance(balance);
        return balance;
      } finally {
        setLoadingBalance(false);
      }
    },
    enabled: connected && !!publicKey,
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}

// Transaction history hook
export function useTransactions(filters?: TransactionFilters) {
  const { publicKey } = useWallet();
  const { connection } = useConnection();

  return useQuery({
    queryKey: ['transactions', publicKey?.toBase58(), filters],
    queryFn: async () => {
      if (!publicKey) return [];

      const signatures = await connection.getSignaturesForAddress(
        publicKey,
        { limit: filters?.limit || 20 }
      );

      return signatures.map((sig) => ({
        signature: sig.signature,
        slot: sig.slot,
        blockTime: sig.blockTime,
        err: sig.err,
        memo: sig.memo,
      }));
    },
    enabled: !!publicKey,
  });
}

// Transfer mutation
export function useTransfer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      walletId,
      dto,
    }: {
      walletId: string;
      dto: TransferDto;
    }) => {
      return apiClient.transfer(walletId, dto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balance'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Transfer successful!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Transfer failed');
    },
  });
}

// Swap quote hook
export function useSwapQuote(params: SwapParams | null) {
  return useQuery({
    queryKey: ['swapQuote', params],
    queryFn: async () => {
      if (!params) return null;
      return apiClient.getSwapQuote(params);
    },
    enabled: !!params && !!params.inputMint && !!params.outputMint && !!params.amount,
    refetchInterval: 10000, // Refresh quote every 10 seconds
  });
}

// Token list hook
export function useTokenList() {
  return useQuery({
    queryKey: ['tokens'],
    queryFn: () => apiClient.getSwapTokens(),
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
}

// Token search hook
export function useTokenSearch(query: string) {
  return useQuery({
    queryKey: ['tokenSearch', query],
    queryFn: () => apiClient.searchTokens(query),
    enabled: query.length >= 2,
  });
}

// Invoice creation mutation
export function useCreateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateInvoiceDto) => apiClient.createInvoice(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Invoice created!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create invoice');
    },
  });
}

// Invoices list hook
export function useInvoices(filters?: { status?: string; page?: number }) {
  return useQuery({
    queryKey: ['invoices', filters],
    queryFn: () => apiClient.getInvoices(filters),
  });
}

// User profile hook
export function useUser() {
  const { isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['user'],
    queryFn: () => apiClient.getCurrentUser(),
    enabled: isAuthenticated,
  });
}

// Dashboard stats hook
export function useDashboardStats() {
  const { isAuthenticated } = useAuthStore();

  return useQuery({
    queryKey: ['dashboardStats'],
    queryFn: () => apiClient.getDashboardStats(),
    enabled: isAuthenticated,
  });
}
