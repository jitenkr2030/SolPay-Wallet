'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { WalletConnect } from '@/components/wallet';
import { SwapPanel } from '@/components/features';

export default function SwapPage() {
  const { connected } = useWallet();

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-xl font-bold">Swap</h1>
          </div>
          <WalletConnect />
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {!connected ? (
          <div className="max-w-md mx-auto text-center py-20">
            <h2 className="text-2xl font-semibold mb-4">Connect Wallet</h2>
            <p className="text-gray-600 mb-8">
              Connect your wallet to start swapping tokens
            </p>
            <WalletConnect />
          </div>
        ) : (
          <div className="max-w-lg mx-auto">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold mb-2">Token Swap</h2>
              <p className="text-gray-600">
                Best rates via Jupiter aggregator
              </p>
            </div>
            <SwapPanel />
          </div>
        )}
      </div>
    </main>
  );
}
