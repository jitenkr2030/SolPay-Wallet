'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Copy, ExternalLink, Download, X } from 'lucide-react';
import QRCode from 'react-qr-code';
import { Button } from '../../../components/ui/Button';
import { Card, CardHeader } from '../../../components/ui/Card';
import { Badge, Spinner } from '../../../components/ui/Utilities';
import { useInvoice, useCancelInvoice } from '../../../hooks';
import { 
  formatCurrency, 
  formatDate, 
  formatAddress, 
  getInvoiceStatusColor,
  generateSolanaPayUrl,
  copyToClipboard,
  getExplorerUrl,
  isInvoiceExpired
} from '../../../lib/utils';
import toast from 'react-hot-toast';

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;
  
  const { data: invoice, isLoading } = useInvoice(invoiceId);
  const { mutate: cancelInvoice, isLoading: isCancelling } = useCancelInvoice();

  const handleCopy = async (text: string, label: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      toast.success(`${label} copied to clipboard`);
    }
  };

  const handleCancel = () => {
    if (confirm('Are you sure you want to cancel this invoice?')) {
      cancelInvoice(invoiceId, {
        onSuccess: () => {
          router.push('/invoices');
        },
      });
    }
  };

  const downloadQR = () => {
    const svg = document.getElementById('invoice-qr');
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
      downloadLink.download = `invoice-${invoiceId}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <Card>
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Invoice not found</h3>
          <p className="text-sm text-gray-500 mb-4">
            The invoice you're looking for doesn't exist or has been deleted.
          </p>
          <Button variant="primary" onClick={() => router.push('/invoices')}>
            Back to Invoices
          </Button>
        </div>
      </Card>
    );
  }

  const solanaPayUrl = generateSolanaPayUrl(
    invoice.paymentAddress,
    invoice.amount,
    'Payment Invoice',
    invoice.description,
    invoice.id
  );

  const expired = isInvoiceExpired(invoice.expiresAt);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft size={20} />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900">Invoice Details</h1>
        </div>
        {invoice.status === 'pending' && !expired && (
          <Button
            variant="danger"
            onClick={handleCancel}
            loading={isCancelling}
            className="flex items-center gap-2"
          >
            <X size={20} />
            Cancel Invoice
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* QR Code Card */}
        <Card className="lg:col-span-1">
          <CardHeader title="Payment QR Code" />
          <div className="flex flex-col items-center">
            <div className="bg-white p-4 rounded-lg">
              <QRCode
                id="invoice-qr"
                value={solanaPayUrl}
                size={200}
                level="H"
              />
            </div>
            <div className="mt-4 w-full space-y-2">
              <Button
                variant="outline"
                onClick={() => handleCopy(solanaPayUrl, 'Payment URL')}
                className="w-full flex items-center justify-center gap-2"
              >
                <Copy size={16} />
                Copy Payment URL
              </Button>
              <Button
                variant="outline"
                onClick={downloadQR}
                className="w-full flex items-center justify-center gap-2"
              >
                <Download size={16} />
                Download QR Code
              </Button>
            </div>
          </div>
        </Card>

        {/* Invoice Details Card */}
        <Card className="lg:col-span-2">
          <CardHeader 
            title="Invoice Information"
            action={
              <Badge variant={getInvoiceStatusColor(invoice.status) as any} size="md">
                {invoice.status}
              </Badge>
            }
          />
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-500">Amount</label>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(invoice.amount)}
              </p>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Description</label>
              <p className="text-base text-gray-900 mt-1">{invoice.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Created</label>
                <p className="text-sm text-gray-900 mt-1">
                  {formatDate(invoice.createdAt, 'PPp')}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Expires</label>
                <p className="text-sm text-gray-900 mt-1">
                  {formatDate(invoice.expiresAt, 'PPp')}
                </p>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Payment Address</label>
              <div className="flex items-center gap-2 mt-1">
                <code className="text-sm bg-gray-100 px-3 py-1 rounded flex-1 overflow-x-auto">
                  {invoice.paymentAddress}
                </code>
                <button
                  onClick={() => handleCopy(invoice.paymentAddress, 'Address')}
                  className="text-gray-600 hover:text-gray-800"
                >
                  <Copy size={16} />
                </button>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-500">Invoice ID</label>
              <div className="flex items-center gap-2 mt-1">
                <code className="text-sm bg-gray-100 px-3 py-1 rounded flex-1 overflow-x-auto">
                  {invoice.id}
                </code>
                <button
                  onClick={() => handleCopy(invoice.id, 'Invoice ID')}
                  className="text-gray-600 hover:text-gray-800"
                >
                  <Copy size={16} />
                </button>
              </div>
            </div>

            {invoice.transactionSignature && (
              <div>
                <label className="text-sm font-medium text-gray-500">Transaction</label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="text-sm bg-gray-100 px-3 py-1 rounded flex-1 overflow-x-auto">
                    {formatAddress(invoice.transactionSignature, 8)}
                  </code>
                  <a
                    href={getExplorerUrl(invoice.transactionSignature)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-600 hover:text-purple-700"
                  >
                    <ExternalLink size={16} />
                  </a>
                  <button
                    onClick={() => handleCopy(invoice.transactionSignature!, 'Transaction')}
                    className="text-gray-600 hover:text-gray-800"
                  >
                    <Copy size={16} />
                  </button>
                </div>
              </div>
            )}

            {invoice.paidAt && (
              <div>
                <label className="text-sm font-medium text-gray-500">Paid At</label>
                <p className="text-sm text-gray-900 mt-1">
                  {formatDate(invoice.paidAt, 'PPp')}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
