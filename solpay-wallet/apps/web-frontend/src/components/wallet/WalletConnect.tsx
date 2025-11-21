'use client';

import { FC } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

export const WalletConnect: FC = () => {
  const { connected, publicKey, disconnect } = useWallet();

  return (
    <div className="flex items-center gap-4">
      <WalletMultiButton />
      
      {connected && publicKey && (
        <div className="text-sm">
          <span className="text-gray-500">Connected: </span>
          <span className="font-mono">
            {publicKey.toBase58().slice(0, 4)}...{publicKey.toBase58().slice(-4)}
          </span>
        </div>
      )}
    </div>
  );
};
