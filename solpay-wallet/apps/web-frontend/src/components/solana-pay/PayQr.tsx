'use client';

import { FC } from 'react';
import QRCode from 'react-qr-code';

interface PayQrProps {
  url: string;
  size?: number;
  label?: string;
  amount?: string;
}

export const PayQr: FC<PayQrProps> = ({ url, size = 256, label, amount }) => {
  return (
    <div className="flex flex-col items-center gap-4 p-6 bg-white rounded-xl shadow-lg">
      {label && (
        <h3 className="text-lg font-semibold text-gray-800">{label}</h3>
      )}
      
      <div className="p-4 bg-white rounded-lg">
        <QRCode
          value={url}
          size={size}
          level="H"
          style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
        />
      </div>
      
      {amount && (
        <div className="text-center">
          <span className="text-2xl font-bold text-solana-purple">{amount}</span>
          <span className="ml-2 text-gray-500">SOL</span>
        </div>
      )}
      
      <p className="text-sm text-gray-500 text-center">
        Scan with a Solana Pay compatible wallet
      </p>
    </div>
  );
};
