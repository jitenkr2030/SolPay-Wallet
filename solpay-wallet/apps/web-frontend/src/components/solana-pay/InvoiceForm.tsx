'use client';

import { FC, useState } from 'react';

interface InvoiceFormProps {
  onSubmit: (data: InvoiceData) => void;
  merchantPubkey: string;
}

interface InvoiceData {
  amount: string;
  label: string;
  message: string;
  memo: string;
}

export const InvoiceForm: FC<InvoiceFormProps> = ({ onSubmit, merchantPubkey }) => {
  const [formData, setFormData] = useState<InvoiceData>({
    amount: '',
    label: '',
    message: '',
    memo: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Amount (SOL)
        </label>
        <input
          type="number"
          step="0.000000001"
          required
          value={formData.amount}
          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-solana-purple focus:ring-solana-purple"
          placeholder="0.00"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Label (Store Name)
        </label>
        <input
          type="text"
          value={formData.label}
          onChange={(e) => setFormData({ ...formData, label: e.target.value })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-solana-purple focus:ring-solana-purple"
          placeholder="My Store"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Message (Order Description)
        </label>
        <input
          type="text"
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-solana-purple focus:ring-solana-purple"
          placeholder="Order #123"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Memo (On-chain)
        </label>
        <input
          type="text"
          value={formData.memo}
          onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-solana-purple focus:ring-solana-purple"
          placeholder="Optional memo"
        />
      </div>

      <button
        type="submit"
        className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gradient-to-r from-solana-purple to-solana-green hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-solana-purple"
      >
        Generate Invoice QR
      </button>
    </form>
  );
};
