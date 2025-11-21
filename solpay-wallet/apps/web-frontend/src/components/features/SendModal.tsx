'use client';

import { useState } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { 
  PublicKey, 
  Transaction, 
  SystemProgram, 
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction 
} from '@solana/web3.js';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Send, AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { isValidSolanaAddress, shortenAddress, getExplorerUrl } from '@/lib/utils';

const sendSchema = z.object({
  recipient: z.string().refine(isValidSolanaAddress, 'Invalid Solana address'),
  amount: z.string().refine(
    (val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0,
    'Amount must be greater than 0'
  ),
  memo: z.string().optional(),
});

type SendFormData = z.infer<typeof sendSchema>;

interface SendModalProps {
  isOpen: boolean;
  onClose: () => void;
  balance: number;
}

export function SendModal({ isOpen, onClose, balance }: SendModalProps) {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<SendFormData>({
    resolver: zodResolver(sendSchema),
  });

  const amount = watch('amount');
  const estimatedFee = 0.000005; // Approximate SOL transaction fee

  const onSubmit = async (data: SendFormData) => {
    if (!publicKey) {
      toast.error('Wallet not connected');
      return;
    }

    setIsLoading(true);
    try {
      const recipientPubkey = new PublicKey(data.recipient);
      const lamports = Math.floor(parseFloat(data.amount) * LAMPORTS_PER_SOL);

      // Create transaction
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: recipientPubkey,
          lamports,
        })
      );

      // Get recent blockhash
      const { blockhash } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;

      // Send transaction
      const signature = await sendTransaction(transaction, connection);
      
      // Confirm transaction
      await connection.confirmTransaction(signature, 'confirmed');

      toast.success(
        <div>
          <p>Transaction sent!</p>
          <a
            href={getExplorerUrl(signature, 'tx')}
            target="_blank"
            rel="noopener noreferrer"
            className="text-solana-purple underline text-sm"
          >
            View on Explorer
          </a>
        </div>,
        { duration: 5000 }
      );

      reset();
      onClose();
    } catch (error: any) {
      console.error('Transfer error:', error);
      toast.error(error.message || 'Transaction failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Send SOL" size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Recipient Address"
          placeholder="Enter Solana wallet address"
          error={errors.recipient?.message}
          {...register('recipient')}
        />

        <div>
          <Input
            label="Amount (SOL)"
            type="number"
            step="0.000000001"
            placeholder="0.00"
            error={errors.amount?.message}
            {...register('amount')}
          />
          <div className="flex justify-between text-sm text-gray-500 mt-1">
            <span>Available: {balance.toFixed(4)} SOL</span>
            <button
              type="button"
              className="text-solana-purple hover:underline"
              onClick={() => {
                const maxAmount = Math.max(0, balance - estimatedFee);
                reset({ ...watch(), amount: maxAmount.toFixed(9) });
              }}
            >
              Max
            </button>
          </div>
        </div>

        <Input
          label="Memo (optional)"
          placeholder="Add a note"
          {...register('memo')}
        />

        {amount && parseFloat(amount) > 0 && (
          <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Amount</span>
              <span className="font-medium">{amount} SOL</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Network Fee</span>
              <span className="font-medium">~{estimatedFee} SOL</span>
            </div>
            <div className="border-t pt-2 flex justify-between">
              <span className="text-gray-900 font-medium">Total</span>
              <span className="font-semibold">
                {(parseFloat(amount) + estimatedFee).toFixed(9)} SOL
              </span>
            </div>
          </div>
        )}

        {parseFloat(amount || '0') > balance && (
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>Insufficient balance</span>
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            variant="ghost"
            className="flex-1"
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="flex-1"
            isLoading={isLoading}
            disabled={parseFloat(amount || '0') > balance}
          >
            <Send className="w-4 h-4 mr-2" />
            Send
          </Button>
        </div>
      </form>
    </Modal>
  );
}
