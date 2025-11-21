import type { Metadata } from 'next';
import { WalletContextProvider } from '@/components/wallet';
import { Providers } from './providers';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'SolPay Wallet',
  description: 'Solana Wallet with Solana Pay Integration',
  keywords: ['Solana', 'Wallet', 'Crypto', 'DeFi', 'Solana Pay', 'Jupiter'],
  authors: [{ name: 'SolPay Team' }],
  viewport: 'width=device-width, initial-scale=1',
  themeColor: '#9945FF',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>
          <WalletContextProvider>
            <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
              {children}
            </div>
          </WalletContextProvider>
        </Providers>
      </body>
    </html>
  );
}
