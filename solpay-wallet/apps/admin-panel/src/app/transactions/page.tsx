'use client';

import { useState } from 'react';
import { useTransactions } from '@/hooks';
import { useFilterStore } from '@/lib/store';
import { Search, ExternalLink, Download } from 'lucide-react';

function TransactionStatusBadge({ status }: { status: string }) {
  const styles = {
    CONFIRMED: 'badge-success',
    FAILED: 'badge-danger',
    PENDING: 'badge-warning',
  };

  return (
    <span className={`badge ${styles[status as keyof typeof styles] || 'badge-gray'}`}>
      {status}
    </span>
  );
}

function TransactionTypeBadge({ type }: { type: string }) {
  const styles = {
    SEND: 'badge-info',
    RECEIVE: 'badge-success',
    INVOICE_PAYMENT: 'badge-gray',
  };

  return (
    <span className={`badge ${styles[type as keyof typeof styles] || 'badge-gray'}`}>
      {type.replace('_', ' ')}
    </span>
  );
}

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const { transactions: filters, setTransactionFilters } = useFilterStore();
  
  const { data, isLoading } = useTransactions({
    page,
    limit: 20,
    status: filters.status !== 'all' ? filters.status : undefined,
  });

  const handleExport = () => {
    // Export transactions as CSV
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/api/admin/transactions/export?format=csv`,
      '_blank'
    );
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
          <p className="text-gray-500">Monitor all platform transactions</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Download className="h-4 w-4" />
          Export
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-6">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by signature..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <select
            value={filters.status}
            onChange={(e) => setTransactionFilters({ status: e.target.value })}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="FAILED">Failed</option>
          </select>

          <input
            type="date"
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead className="bg-gray-50">
                <tr>
                  <th>Signature</th>
                  <th>Type</th>
                  <th>Amount (SOL)</th>
                  <th>Fee (SOL)</th>
                  <th>Status</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data?.data.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50">
                    <td>
                      <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                        {tx.signature.slice(0, 8)}...{tx.signature.slice(-8)}
                      </code>
                    </td>
                    <td>
                      <TransactionTypeBadge type={tx.type} />
                    </td>
                    <td className="font-medium text-gray-900">{tx.amount.toFixed(4)}</td>
                    <td className="text-gray-500">{tx.fee.toFixed(6)}</td>
                    <td>
                      <TransactionStatusBadge status={tx.status} />
                    </td>
                    <td>
                      <code className="text-xs text-gray-500">
                        {tx.fromAddress.slice(0, 4)}...{tx.fromAddress.slice(-4)}
                      </code>
                    </td>
                    <td>
                      <code className="text-xs text-gray-500">
                        {tx.toAddress.slice(0, 4)}...{tx.toAddress.slice(-4)}
                      </code>
                    </td>
                    <td className="text-gray-500">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <a
                        href={`https://explorer.solana.com/tx/${tx.signature}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 text-gray-400 hover:text-primary-600"
                        title="View on Explorer"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && data.pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {(page - 1) * 20 + 1} to {Math.min(page * 20, data.pagination.total)} of{' '}
              {data.pagination.total} transactions
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="px-3 py-1 text-sm border border-gray-200 rounded disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === data.pagination.totalPages}
                className="px-3 py-1 text-sm border border-gray-200 rounded disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
