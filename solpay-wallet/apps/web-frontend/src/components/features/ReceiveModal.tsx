'use client';

import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import QRCode from 'react-qr-code';
import { Copy, Check, Download } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { copyToClipboard } from '@/lib/utils';
import toast from 'react-hot-toast';

interface ReceiveModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ReceiveModal({ isOpen, onClose }: ReceiveModalProps) {
  const { publicKey } = useWallet();
  const [copied, setCopied] = useState(false);
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [message, setMessage] = useState('');

  const walletAddress = publicKey?.toBase58() || '';

  // Generate Solana Pay URL
  const generateSolanaPayUrl = () => {
    let url = `solana:${walletAddress}`;
    const params = new URLSearchParams();

    if (amount) {
      params.append('amount', amount);
    }
    if (label) {
      params.append('label', label);
    }
    if (message) {
      params.append('message', message);
    }

    const paramString = params.toString();
    if (paramString) {
      url += `?${paramString}`;
    }

    return url;
  };

  const handleCopy = async () => {
    const success = await copyToClipboard(walletAddress);
    if (success) {
      setCopied(true);
      toast.success('Address copied!');
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Failed to copy');
    }
  };

  const handleDownloadQR = () => {
    const svg = document.getElementById('qr-code');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');

      const downloadLink = document.createElement('a');
      downloadLink.download = `solpay-${walletAddress.slice(0, 8)}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Receive SOL" size="md">
      <div className="space-y-6">
        {/* QR Code */}
        <div className="flex justify-center">
          <div className="bg-white p-4 rounded-xl shadow-inner">
            <QRCode
              id="qr-code"
              value={generateSolanaPayUrl()}
              size={200}
              level="H"
              fgColor="#9945FF"
            />
          </div>
        </div>

        {/* Wallet Address */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Your Wallet Address
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={walletAddress}
              readOnly
              className="flex-1 px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm font-mono truncate"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="shrink-0"
            >
              {copied ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Optional Parameters */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-gray-700">
            Optional: Request specific amount
          </p>
          
          <Input
            label="Amount (SOL)"
            type="number"
            step="0.000000001"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <Input
            label="Label"
            placeholder="Payment for..."
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />

          <Input
            label="Message"
            placeholder="Thank you!"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleDownloadQR}
          >
            <Download className="w-4 h-4 mr-2" />
            Download QR
          </Button>
          <Button
            className="flex-1"
            onClick={handleCopy}
          >
            <Copy className="w-4 h-4 mr-2" />
            Copy Address
          </Button>
        </div>
      </div>
    </Modal>
  );
}
