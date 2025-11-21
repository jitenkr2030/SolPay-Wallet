'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Copy, X } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card';
import { Badge, Spinner, EmptyState } from '../ui/Utilities';
import { Button } from '../ui/Button';
import { useInvoices, useCancelInvoice } from '../../hooks';
import { formatCurrency, formatRelativeTime, getInvoiceStatusColor, copyToClipboard, formatAddress } from '../../lib/utils';
import { Invoice } from '../../lib/types';
import toast from 'react-hot-toast';

export const InvoicesList: React.FC = () => {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useInvoices({ page, limit: 10 });
  const { mutate: cancelInvoice, isLoading: isCancelling } = useCancelInvoice();

  const handleCopy = async (text: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      toast.success('Copied to clipboard');
    }
  };

  const handleCancel = (id: string) => {
    if (confirm('Are you sure you want to cancel this invoice?')) {
      cancelInvoice(id);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader title="Recent Invoices" />
        <div className="flex items-center justify-center h-64">
          <Spinner size="lg" />
        </div>
      </Card>
    );
  }

  if (!data || data.data.length === 0) {
    return (
      <Card>
        <CardHeader title="Recent Invoices" />
        <EmptyState
          title="No invoices yet"
          description="Create your first invoice to start accepting payments"
        />
      </Card>
    );
  }

  return (
    <Card padding={false}>
      <div className="p-6 border-b">
        <CardHeader
          title="Recent Invoices"
          subtitle={`${data.pagination.total} total invoices`}
          action={
            <Link href="/invoices">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          }
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Invoice ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Description
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Created
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.data.map((invoice) => (
              <tr key={invoice.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono text-gray-900">
                      {formatAddress(invoice.id, 6)}
                    </span>
                    <button
                      onClick={() => handleCopy(invoice.id)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900 max-w-xs truncate">
                    {invoice.description}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {formatCurrency(invoice.amount)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Badge variant={getInvoiceStatusColor(invoice.status) as any}>
                    {invoice.status}
                  </Badge>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-500">
                    {formatRelativeTime(invoice.createdAt)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <Link href={`/invoices/${invoice.id}`}>
                      <button className="text-purple-600 hover:text-purple-700">
                        <ExternalLink size={16} />
                      </button>
                    </Link>
                    {invoice.status === 'pending' && (
                      <button
                        onClick={() => handleCancel(invoice.id)}
                        disabled={isCancelling}
                        className="text-red-600 hover:text-red-700 disabled:opacity-50"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.pagination.totalPages > 1 && (
        <div className="px-6 py-4 border-t flex items-center justify-between">
          <div className="text-sm text-gray-500">
            Page {data.pagination.page} of {data.pagination.totalPages}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page === data.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};
