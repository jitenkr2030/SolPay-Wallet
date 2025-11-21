'use client';

import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import QRCode from 'react-qr-code';
import { ArrowLeft, Copy, Check, Download } from 'lucide-react';
import Link from 'next/link';
import { WalletConnect } from '@/components/wallet';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { copyToClipboard } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function SolanaPayPage() {
  const { publicKey, connected } = useWallet();
  
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [message, setMessage] = useState('');
  const [memo, setMemo] = useState('');
  const [copied, setCopied] = useState(false);

  const walletAddress = publicKey?.toBase58() || '';

  // Generate Solana Pay URL
  const generateSolanaPayUrl = () => {
    if (!walletAddress) return '';
    
    let url = `solana:${walletAddress}`;
    const params = new URLSearchParams();

    if (amount) params.append('amount', amount);
    if (label) params.append('label', label);
    if (message) params.append('message', message);
    if (memo) params.append('memo', memo);

    const paramString = params.toString();
    if (paramString) url += `?${paramString}`;

    return url;
  };

  const solanaPayUrl = generateSolanaPayUrl();

  const handleCopyUrl = async () => {
    if (!solanaPayUrl) return;
    const success = await copyToClipboard(solanaPayUrl);
    if (success) {
      setCopied(true);
      toast.success('URL copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadQR = () => {
    const svg = document.getElementById('solana-pay-qr');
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
      downloadLink.download = `solana-pay-${amount || 'request'}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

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
            <h1 className="text-xl font-bold">Solana Pay</h1>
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
              Connect your wallet to generate payment QR codes
            </p>
            <WalletConnect />
          </div>
        ) : (
          <div className="max-w-2xl mx-auto">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold mb-2">Payment Request</h2>
              <p className="text-gray-600">
                Generate a QR code for customers to scan and pay
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* QR Code */}
              <Card className="flex flex-col items-center">
                <div className="bg-white p-6 rounded-xl shadow-inner mb-4">
                  {solanaPayUrl ? (
                    <QRCode
                      id="solana-pay-qr"
                      value={solanaPayUrl}
                      size={200}
                      level="H"
                      fgColor="#9945FF"
                    />
                  ) : (
                    <div className="w-[200px] h-[200px] bg-gray-100 rounded-lg flex items-center justify-center">
                      <span className="text-gray-400 text-sm">No address</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 w-full">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={handleDownloadQR}
                    disabled={!solanaPayUrl}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleCopyUrl}
                    disabled={!solanaPayUrl}
                  >
                    {copied ? (
                      <Check className="w-4 h-4 mr-2" />
                    ) : (
                      <Copy className="w-4 h-4 mr-2" />
                    )}
                    Copy URL
                  </Button>
                </div>
              </Card>

              {/* Form */}
              <Card>
                <h3 className="font-semibold mb-4">Payment Details</h3>
                <div className="space-y-4">
                  <Input
                    label="Amount (SOL)"
                    type="number"
                    step="0.000000001"
                    placeholder="0.00 (optional)"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    helperText="Leave empty for any amount"
                  />

                  <Input
                    label="Label"
                    placeholder="Store name"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    helperText="Displayed to the payer"
                  />

                  <Input
                    label="Message"
                    placeholder="Thanks for your purchase!"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    helperText="Message shown to payer"
                  />

                  <Input
                    label="Memo"
                    placeholder="Order #12345"
                    value={memo}
                    onChange={(e) => setMemo(e.target.value)}
                    helperText="On-chain memo (optional)"
                  />
                </div>
              </Card>
            </div>

            {/* Preview URL */}
            {solanaPayUrl && (
              <Card className="mt-6">
                <h3 className="font-semibold mb-2">Solana Pay URL</h3>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <code className="text-sm text-gray-600 break-all">
                    {solanaPayUrl}
                  </code>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
