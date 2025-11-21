'use client';

import React, { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge, Spinner, EmptyState } from '../../components/ui/Utilities';
import { CreateInvoiceModal } from '../../components/features';
import { useInvoices } from '../../hooks';
import { useModalStore } from '../../lib/store';
import { formatCurrency, formatDate, getInvoiceStatusColor } from '../../lib/utils';
import Link from 'next/link';

export default function InvoicesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const { data, isLoading } = useInvoices({ page, limit: 20 });
  const { setCreateInvoiceOpen } = useModalStore();

  const filteredInvoices = data?.data.filter((invoice) =>
    invoice.description.toLowerCase().includes(search.toLowerCase()) ||
    invoice.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Invoices</h1>
          <p className="text-gray-500 mt-1">Manage and track all your payment invoices</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setCreateInvoiceOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus size={20} />
          Create Invoice
        </Button>
      </div>

      {/* Search */}
      <Card>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search by description or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </Card>

      {/* Invoices List */}
      {isLoading ? (
        <Card>
          <div className="flex items-center justify-center h-64">
            <Spinner size="lg" />
          </div>
        </Card>
      ) : !filteredInvoices || filteredInvoices.length === 0 ? (
        <Card>
          <EmptyState
            title="No invoices found"
            description="Create your first invoice to start accepting payments"
            action={
              <Button variant="primary" onClick={() => setCreateInvoiceOpen(true)}>
                Create Invoice
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredInvoices.map((invoice) => (
              <Link key={invoice.id} href={`/invoices/${invoice.id}`}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-2xl font-bold text-gray-900">
                        {formatCurrency(invoice.amount)}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatDate(invoice.createdAt, 'PPp')}
                      </p>
                    </div>
                    <Badge variant={getInvoiceStatusColor(invoice.status) as any}>
                      {invoice.status}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm text-gray-700 line-clamp-2">
                      {invoice.description}
                    </p>
                    <p className="text-xs font-mono text-gray-500">
                      ID: {invoice.id.slice(0, 8)}...
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {data && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4">
              <Button
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-gray-600">
                Page {page} of {data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page === data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      <CreateInvoiceModal />
    </div>
  );
}
