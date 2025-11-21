'use client';

import { useState } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { useQuery } from '@tanstack/react-query';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { 
  Send, 
  Download, 
  ArrowLeftRight, 
  QrCode,
  Wallet,
  TrendingUp,
  RefreshCw,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import { WalletConnect } from '@/components/wallet';
import { SendModal, ReceiveModal, TransactionList } from '@/components/features';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, Spinner, Skeleton } from '@/components/ui/Utilities';
import { copyToClipboard, shortenAddress, formatUsd, getExplorerUrl } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function Home() {
  const { publicKey, connected } = useWallet();
  const { connection } = useConnection();
  
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Fetch SOL balance
  const { data: balance, isLoading: balanceLoading, refetch: refetchBalance } = useQuery({
    queryKey: ['solBalance', publicKey?.toBase58()],
    queryFn: async () => {
      if (!publicKey) return 0;
      const lamports = await connection.getBalance(publicKey);
      return lamports / LAMPORTS_PER_SOL;
    },
    enabled: connected && !!publicKey,
    refetchInterval: 30000,
  });

  // Fetch SOL price (mock - in production use CoinGecko or similar)
  const { data: solPrice } = useQuery({
    queryKey: ['solPrice'],
    queryFn: async () => {
      // In production, fetch from price API
      return 100; // Mock price
    },
    staleTime: 60000,
  });

  const handleCopyAddress = async () => {
    if (!publicKey) return;
    const success = await copyToClipboard(publicKey.toBase58());
    if (success) {
      setCopied(true);
      toast.success('Address copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const usdValue = balance && solPrice ? balance * solPrice : 0;

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-solana-purple to-solana-green rounded-lg"></div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-solana-purple to-solana-green bg-clip-text text-transparent">
              SolPay Wallet
            </h1>
          </div>
          <WalletConnect />
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {!connected ? (
          // Landing page for non-connected users
          <div className="max-w-4xl mx-auto text-center py-20">
            <div className="mb-8">
              <div className="w-20 h-20 bg-gradient-to-r from-solana-purple to-solana-green rounded-2xl mx-auto mb-6 flex items-center justify-center">
                <Wallet className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-4xl font-bold mb-4">
                Welcome to SolPay
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                The easiest way to send, receive, and swap tokens on Solana. 
                Connect your wallet to get started.
              </p>
            </div>
            
            <div className="flex justify-center mb-16">
              <WalletConnect />
            </div>

            {/* Features */}
            <div className="grid md:grid-cols-3 gap-8 text-left">
              <Card className="text-center" hover>
                <div className="w-12 h-12 bg-solana-purple/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Send className="w-6 h-6 text-solana-purple" />
                </div>
                <h3 className="font-semibold mb-2">Send & Receive</h3>
                <p className="text-sm text-gray-600">
                  Transfer SOL and SPL tokens instantly with minimal fees
                </p>
              </Card>

              <Card className="text-center" hover>
                <div className="w-12 h-12 bg-solana-green/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <ArrowLeftRight className="w-6 h-6 text-solana-green" />
                </div>
                <h3 className="font-semibold mb-2">Jupiter Swaps</h3>
                <p className="text-sm text-gray-600">
                  Best rates across all DEXs via Jupiter aggregator
                </p>
              </Card>

              <Card className="text-center" hover>
                <div className="w-12 h-12 bg-solana-blue/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <QrCode className="w-6 h-6 text-solana-blue" />
                </div>
                <h3 className="font-semibold mb-2">Solana Pay</h3>
                <p className="text-sm text-gray-600">
                  Generate QR codes for seamless merchant payments
                </p>
              </Card>
            </div>
          </div>
        ) : (
          // Dashboard for connected users
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Wallet Overview */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Balance Card */}
              <Card className="lg:col-span-2">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Total Balance</p>
                    {balanceLoading ? (
                      <Skeleton className="h-10 w-48" />
                    ) : (
                      <>
                        <h2 className="text-4xl font-bold text-gray-900">
                          {balance?.toFixed(4)} <span className="text-2xl">SOL</span>
                        </h2>
                        <p className="text-lg text-gray-500 mt-1">
                          ≈ {formatUsd(usdValue)}
                        </p>
                      </>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => refetchBalance()}
                  >
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>

                {/* Wallet Address */}
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-mono text-gray-600 flex-1 truncate">
                    {publicKey?.toBase58()}
                  </span>
                  <button
                    onClick={handleCopyAddress}
                    className="p-1.5 hover:bg-gray-200 rounded transition-colors"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-gray-500" />
                    )}
                  </button>
                  <a
                    href={getExplorerUrl(publicKey?.toBase58() || '', 'address')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 hover:bg-gray-200 rounded transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 text-gray-500" />
                  </a>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-3 gap-3 mt-4">
                  <Button
                    onClick={() => setIsSendModalOpen(true)}
                    className="flex-col h-auto py-4"
                  >
                    <Send className="w-5 h-5 mb-1" />
                    <span className="text-sm">Send</span>
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setIsReceiveModalOpen(true)}
                    className="flex-col h-auto py-4"
                  >
                    <Download className="w-5 h-5 mb-1" />
                    <span className="text-sm">Receive</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => window.location.href = '/swap'}
                    className="flex-col h-auto py-4"
                  >
                    <ArrowLeftRight className="w-5 h-5 mb-1" />
                    <span className="text-sm">Swap</span>
                  </Button>
                </div>
              </Card>

              {/* Stats Card */}
              <Card>
                <CardHeader title="Activity" subtitle="Last 30 days" />
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <TrendingUp className="w-4 h-4 text-green-600" />
                      </div>
                      <span className="text-sm text-gray-600">Received</span>
                    </div>
                    <span className="font-semibold text-green-600">+0.00 SOL</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-red-100 rounded-lg">
                        <Send className="w-4 h-4 text-red-600" />
                      </div>
                      <span className="text-sm text-gray-600">Sent</span>
                    </div>
                    <span className="font-semibold text-red-600">-0.00 SOL</span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Transaction History */}
            <TransactionList limit={10} />
          </div>
        )}
      </div>

      {/* Modals */}
      <SendModal
        isOpen={isSendModalOpen}
        onClose={() => setIsSendModalOpen(false)}
        balance={balance || 0}
      />
      <ReceiveModal
        isOpen={isReceiveModalOpen}
        onClose={() => setIsReceiveModalOpen(false)}
      />
    </main>
  );
}
